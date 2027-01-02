// ============================================================
// DOMINUS PIPELINE — biblioteca compartilhada dos agentes
// Requisitos: sem dependências externas (Node 18+ / Bun OK)
// Regra de ouro: agentes são IDEMPOTENTES e ADITIVOS — nunca
// apagam dados; alterações de dados passam por diff explícito.
// ============================================================
import fs from 'fs';
import path from 'path';

// ROOT portátil e SEGURO PARA O TURBOPACK (fix build Vercel, commit aef1b80):
// NÃO usar new URL('../../', import.meta.url) — o Turbopack do Next 16 tenta
// resolver a URL relativa em TEMPO DE BUILD ("Can't resolve '../../'") e a
// build morre. A resolução abaixo é 100% runtime:
//  1) DOMINUS_ROOT explícito (override em qualquer máquina);
//  2) sobe a partir do cwd até achar src/data/ninjas.json (marcador da raiz);
//  3) fallback: cwd (Next dev/prod e run.mjs sempre rodam da raiz do repo).
function findRoot() {
  if (process.env.DOMINUS_ROOT) return process.env.DOMINUS_ROOT;
  let dir = process.cwd();
  for (let i = 0; i < 6; i += 1) {
    if (fs.existsSync(`${dir}/src/data/ninjas.json`)) return dir;
    const up = path.dirname(dir);
    if (up === dir) break;
    dir = up;
  }
  return process.cwd();
}
export const ROOT = findRoot();
export const DATA = `${ROOT}/src/data`;
export const RESEARCH = `${ROOT}/research`;
export const PIPE = `${RESEARCH}/pipeline`;

export const UA = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36',
  Referer: 'https://hyrzol.qq.com/web201811/list-news.html',
};

// ---------- horários ----------
const UTC_OFFSET_BRT = -3; // Brasil (sem horário de verão desde 2019)
const CN_OFFSET = 8;

export function nowIn(tzOffset) {
  const d = new Date(Date.now() + tzOffset * 3600_000);
  return d.toISOString().slice(0, 16).replace('T', ' ');
}
export const brtNow = () => `${nowIn(UTC_OFFSET_BRT)} BRT`;
export const cnNow = () => `${nowIn(CN_OFFSET)} CN`;
export const brtDate = () => nowIn(UTC_OFFSET_BRT).slice(0, 10);

// ---------- fetch tolerante (GBK + JSONP) ----------
export async function get(url, timeout = 15000) {
  const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(timeout) });
  if (!res.ok) throw new Error(`HTTP ${res.status} em ${url.slice(0, 80)}`);
  const buf = Buffer.from(await res.arrayBuffer());
  let text = buf.toString('utf8');
  if (text.includes('\uFFFD')) {
    try { text = new TextDecoder('gbk').decode(buf); } catch { /* mantém utf8 */ }
  }
  return text;
}

/** Extrai o JSON de uma resposta JSONP — suporta callback({...}) e callback([...]) */
export function parseJsonp(text) {
  const open = text.indexOf('(');
  const close = text.lastIndexOf(')');
  if (open >= 0 && close > open) {
    const inner = text.slice(open + 1, close).trim();
    if (inner.startsWith('[') || inner.startsWith('{')) return JSON.parse(inner);
  }
  const s = text.indexOf('{');
  const e = text.lastIndexOf('}');
  const sA = text.indexOf('[');
  const eA = text.lastIndexOf(']');
  if (s >= 0 && e > s && (sA < 0 || s < sA)) return JSON.parse(text.slice(s, e + 1));
  if (sA >= 0 && eA > sA) return JSON.parse(text.slice(sA, eA + 1));
  throw new Error('JSONP sem JSON reconhecível');
}

export async function getJsonp(url, timeout) {
  return parseJsonp(await get(url, timeout));
}

// ---------- fs helpers ----------
export const readJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
export function writeJson(f, obj) {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, JSON.stringify(obj, null, 1));
  return f;
}
export const exists = (f) => fs.existsSync(f);

// ---------- ledger de execuções ----------
const STATE_FILE = `${DATA}/pipeline_state.json`;

export function loadState() {
  if (!exists(STATE_FILE)) {
    return { version: 2, updatedAt: '', runs: {}, inbox: { news: [], codes: [], newNinjas: [] }, coverage: {}, qa: {}, completeness: {} };
  }
  try { return readJson(STATE_FILE); } catch { return { version: 2, updatedAt: '', runs: {}, inbox: { news: [], codes: [], newNinjas: [] } }; }
}

export function saveState(state) {
  state.updatedAt = new Date().toISOString();
  state.updatedAtBrt = brtNow();
  writeJson(STATE_FILE, state);
}

/** Registra o resultado de um agente no ledger (histórico de 12 execuções) */
export function recordRun(state, agentId, result, attempts) {
  // v7.37 — status 'pulado': capacidade ausente (ex.: bun não instalado no
  // host) NÃO é defeito. O agente retorna { ok: true, skipped: 'motivo' } e o
  // ledger registra 'pulado' com o motivo nomeado — zero falha consecutiva.
  const run = {
    at: new Date().toISOString(),
    atBrt: brtNow(),
    status: result.skipped ? 'pulado' : (result.ok ? 'ok' : 'falha'),
    skipped: result.skipped || '',
    attempts,
    ms: result.ms || 0,
    changes: result.changes || [],
    summary: result.summary || '',
    error: result.ok ? '' : String(result.error || '').slice(0, 400),
  };
  const prev = state.runs[agentId] || { consecutiveFails: 0 };
  const history = [run, ...(prev.history || [])].slice(0, 12);
  state.runs[agentId] = {
    ...run,
    consecutiveFails: result.ok ? 0 : (prev.consecutiveFails || 0) + 1,
    history,
  };
  return run;
}

// ---------- agenda viva (v7.34) — lida DO DISCO a cada tick/fogo ----------
// Campanha de polimento muda cadência/agentes sem restart; ao terminar,
// o próprio run.mjs regrava o padrão (30 min · proof+uiux+audit+train).
export const LIVE_FILE = `${PIPE}/schedule_live.json`;
export function loadLive() {
  try { return JSON.parse(fs.readFileSync(LIVE_FILE, 'utf8')); } catch { return null; }
}
export function saveLive(live) {
  fs.mkdirSync(PIPE, { recursive: true });
  fs.writeFileSync(LIVE_FILE, JSON.stringify(live, null, 1));
}

// ---------- diff de listas (por id) ----------
export function diffById(currentList, incomingList, idKey, fields) {
  const cur = new Map(currentList.map((x) => [String(x[idKey]), x]));
  const added = [], changed = [];
  for (const inc of incomingList) {
    const id = String(inc[idKey]);
    const c = cur.get(id);
    if (!c) added.push(inc);
    else if (fields && fields.some((f) => String(c[f] ?? '') !== String(inc[f] ?? ''))) changed.push({ id, field: fields.find((f) => String(c[f] ?? '') !== String(inc[f] ?? '')) });
  }
  return { added, changed };
}

// ---------- nome curto p/ logs ----------
export const brief = (s, n = 110) => String(s).replace(/\s+/g, ' ').slice(0, n);
