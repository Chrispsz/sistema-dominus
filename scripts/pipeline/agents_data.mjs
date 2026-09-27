// ============================================================
// DOMINUS AGENTS — parte 1: ALIMENTAÇÃO DE DADOS
//  - sync-official : fontes oficiais (calendário admin, lista zlk, pets)
//  - sync-news     : 9 canais oficiais de notícias → inbox
//  - sync-codes    : caça a CDKeys/口令 nos títulos do feed
// Todos: idempotentes, aditivos, com evidência salva em research/pipeline/
// ============================================================
import fs from 'fs';
import { get, getJsonp, readJson, writeJson, exists, diffById, brief, brtNow, cnNow, PIPE, DATA, RESEARCH } from './lib.mjs';

// ---------------- utilidades locais ----------------
const FEED_URL = (ch, pg = 1, ps = 30) =>
  `https://apps.game.qq.com/wmp/v3.1/?p0=102&p1=searchNewsKeywordsList&page=${pg}&pagesize=${ps}&order=sIdxTime&type=iTag&id=${ch}`;

export const NEWS_CHANNELS = [
  { id: '5684', pt: 'Anúncios oficiais' },
  { id: '5685', pt: 'Notícias / eventos' },
  { id: '5686', pt: 'Atualizações / balanceamento' },
  { id: '18704', pt: 'Atividades / campanhas' },
  { id: '5683', pt: 'Canal extra A' },
  { id: '5687', pt: 'Canal extra B' },
  { id: '5688', pt: 'Canal extra C' },
  { id: '18703', pt: 'Atividades extra A' },
  { id: '18705', pt: 'Atividades extra B' },
];

/** Tradução rápida de palavras-chave de títulos (rótulo, não tradução literal) */
const TITLE_HINTS = [
  [/(更新公告|版本更新)/, 'Nota de atualização'], [/(兑换码|礼包码|口令)/, 'Código de resgate'],
  [/(新忍者|全新忍者)/, 'Novo ninja'], [/(限定招募|限时招募)/, 'Banner limitado'], [/(招募)/, 'Recrutamento'],
  [/(忍界远征|远征)/, 'Expedição Ninja'], [/(斗祭战场)/, 'Campo de Batalha'], [/(双生试炼)/, 'Provação Gêmea'],
  [/(时空间|时空)/, 'Espaço-Tempo'], [/(忍者考试|忍考)/, 'Exame Ninja'], [/(组织)/, 'Organização'],
  [/(赛季)/, 'Temporada'], [/(活动)/, 'Evento'], [/(福利)/, 'Benefício/brinde'], [/(维护)/, 'Manutenção'],
  [/(平衡性调整|调整)/, 'Ajuste de balanceamento'], [/(签到)/, 'Check-in diário'], [/(返利|充值)/, 'Recarga'],
  [/(新服|开服)/, 'Novo servidor'], [/(返场)/, 'Retorno de banner'], [/(周年)/, 'Aniversário'],
];
export function titleHint(title) {
  for (const [re, pt] of TITLE_HINTS) if (re.test(title)) return pt;
  return '';
}

// ==================================================================
// AGENTE 1 — sync-official
// ==================================================================
export async function syncOfficial(state) {
  const changes = [];
  const releases = readJson(`${DATA}/releases.json`);
  const ninjas = readJson(`${DATA}/ninjas.json`);
  const pets = readJson(`${DATA}/pets.json`);

  // ---- calendário admin (fonte "à frente") ----
  const calRaw = await get('https://hyrzol.qq.com/act/a20241212hyol_admin_json/ninja-data/ninja_list.json');
  const cal = getJsonp !== undefined ? parseNinjaList(calRaw) : [];
  fs.mkdirSync(PIPE, { recursive: true });
  fs.writeFileSync(`${PIPE}/admin_ninja_list_latest.jsonp`, calRaw);

  const incoming = cal.map((e) => ({
    id: String(e.rzwyID), name: e.rzmc, release: (e.rzsxsj || '').slice(0, 10), grade: e.rzpj || '',
    how: e.hqfs || '', desc: e.rzxz || '', gender: e.rzxb || '',
  }));
  const { added, changed } = diffById(releases, incoming, 'id', ['release', 'grade', 'how', 'name']);

  // ---- adição aditiva de novos lançamentos ----
  for (const a of added) {
    releases.push({
      id: a.id, name: a.name, namePt: '', grade: a.grade, release: a.release,
      how: a.how, howPt: '', desc: a.desc, f2p: isF2p(a.how), pending: true,
    });
    state.inbox.newNinjas = [{ id: a.id, name: a.name, grade: a.grade, release: a.release, how: a.how, detectedAt: brtNow() },
      ...(state.inbox.newNinjas || [])].slice(0, 25);
    // evidência bruta para parse posterior
    try {
      const det = await get(`https://hyrzol.qq.com/act/a20241212hyol_admin_json/ninja-data/${a.id}.json`);
      fs.mkdirSync(`${RESEARCH}/ninja_data_new`, { recursive: true });
      fs.writeFileSync(`${RESEARCH}/ninja_data_new/${a.id}.json`, det);
      changes.push(`+ninja ${a.id} ${a.name} (${a.grade}, ${a.release}) kit bruto salvo`);
    } catch { changes.push(`+ninja ${a.id} ${a.name} — kit ainda indisponível`); }
  }
  if (added.length === 0) changes.push('calendário admin: nenhum ninja novo');
  if (changed.length > 0) {
    for (const c of changed) {
      const r = releases.find((x) => String(x.id) === String(c.id));
      const inc = incoming.find((x) => String(x.id) === String(c.id));
      if (r && inc) { r[c.field] = inc[c.field]; }
    }
    changes.push(`${changed.length} campo(s) atualizado(s) do calendário: ${changed.slice(0, 5).map((c) => `${c.id}.${c.field}`).join(', ')}${changed.length > 5 ? '…' : ''}`);
  }
  writeJson(`${DATA}/releases.json`, releases);

  // ---- vigília da API antiga (simulador) e pets ----
  let zlkCount = -1, petCount = -1;
  try {
    const zlk = await getJsonp('https://hyrzol.qq.com/zlkdatasys/ninja_form_list_jp/list.json');
    const zlkList = Array.isArray(zlk) ? zlk : (zlk.list || zlk.form_list || []);
    zlkCount = Array.isArray(zlkList) ? zlkList.length : [...String(JSON.stringify(zlk)).matchAll(/"\w*id\w*":\s*"?(\d{8})"?/gi)].length;
    if (zlkCount !== 255 && zlkCount > 0) {
      changes.push(`ATENÇÃO: API antiga do simulador mudou (${zlkCount} ninjas, era 255) — revisar merge`);
    }
  } catch (e) { changes.push(`API antiga indisponível (${brief(e.message, 60)})`); }
  try {
    const tls = await getJsonp('https://hyrzol.qq.com/zlkdatasys/tls_list/list.json');
    const list = tls.list || tls;
    petCount = Array.isArray(list) ? list.length : 0;
    if (petCount > pets.length) changes.push(`+${petCount - pets.length} invocação(ões) nova(s) na API oficial — revisar pets.json`);
  } catch (e) { changes.push(`API de invocações indisponível (${brief(e.message, 60)})`); }

  state.coverage = {
    ...(state.coverage || {}),
    releases: releases.length, ninjas: ninjas.length, pets: petCount >= 0 ? petCount : pets.length,
    zlkFrozenAt: zlkCount, calendarAdmin: incoming.length,
  };

  return { ok: true, changes, summary: `calendário admin ${incoming.length} · releases ${releases.length} · zlk ${zlkCount} · pets ${petCount}` };
}

function parseNinjaList(raw) {
  const s = raw.indexOf('{'), e = raw.lastIndexOf('}');
  return JSON.parse(raw.slice(s, e + 1)).list || [];
}

/** Heurística oficial de F2P pelo método de obtenção (hqfs) */
export function isF2p(how = '') {
  return /忍界远征|远征|活动|签到|商城|组织|免费|试炼|碎片|商店|演武|讨伐/.test(how);
}

// ==================================================================
// AGENTE 2 — sync-news
// ==================================================================
export async function syncNews(state) {
  const changes = [];
  const seenFile = `${PIPE}/news_seen.json`;
  const seen = new Set(exists(seenFile) ? readJson(seenFile) : []);
  const inbox = [];

  for (const ch of NEWS_CHANNELS) {
    try {
      const raw = await get(FEED_URL(ch.id, 1, 20));
      const j = JSON.parse(raw);
      if (j.status !== 0) { changes.push(`canal ${ch.id}: status ${j.status}`); continue; }
      const items = (j.msg?.result || []);
      for (const it of items) {
        const nid = String(it.iNewsId || it.iDocID || '');
        if (!nid || seen.has(nid)) continue;
        seen.add(nid);
        const item = {
          id: nid, channel: ch.id, channelPt: ch.pt,
          title: it.sTitle || '', hint: titleHint(it.sTitle || ''),
          date: it.sCreated || '', url: it.sRedirectURL || `https://hyrzol.qq.com/web201811/detail-news.html?news_id=${nid}`,
          detectedAt: brtNow(),
        };
        inbox.push(item);
      }
    } catch (e) { changes.push(`canal ${ch.id} falhou: ${brief(e.message, 60)}`); }
    await new Promise((r) => setTimeout(r, 150));
  }

  if (inbox.length > 0) {
    inbox.sort((a, b) => (a.date < b.date ? 1 : -1));
    state.inbox.news = [...inbox, ...(state.inbox.news || [])].slice(0, 30);
    changes.push(`+${inbox.length} notícia(s) nova(s): ${inbox.slice(0, 3).map((i) => brief(i.title, 30)).join(' | ')}${inbox.length > 3 ? '…' : ''}`);
  } else changes.push('nenhuma notícia nova');

  fs.mkdirSync(PIPE, { recursive: true });
  writeJson(seenFile, [...seen].slice(-3000));
  fs.writeFileSync(`${PIPE}/news_latest_raw.json`, JSON.stringify({ checkedAt: brtNow(), cnTime: cnNow() }));
  return { ok: true, changes, summary: `${inbox.length} nova(s) notícia(s) em 9 canais` };
}

// ==================================================================
// AGENTE 3 — sync-codes
// ==================================================================
const CODE_TITLE_RE = /(兑换码|礼包码|口令|cdkey|CDKEY)/;
const CODE_BODY_RE = /([A-Z0-9]{6,14})(?=[^a-zA-Z0-9]|$)/g;

export async function syncCodes(state) {
  const changes = [];
  // cdkeys no intel.json é um OBJETO ({model, activeWindows, howTo, ...})
  const cdkeysRaw = readJson(`${DATA}/intel.json`).cdkeys || {};
  const cdkeysBlob = JSON.stringify(cdkeysRaw);
  const knownCodes = new Set([...cdkeysBlob.matchAll(/[A-Z0-9]{6,14}/g)].map((m) => m[0].toUpperCase()));
  const windows = Array.isArray(cdkeysRaw.activeWindows) ? cdkeysRaw.activeWindows : [];
  const knownTitles = new Set(windows.map((c) => c.label || c.window || '').filter(Boolean));

  const candidates = [];
  for (const n of (state.inbox.news || [])) {
    if (!CODE_TITLE_RE.test(n.title)) continue;
    // tenta abrir o detalhe da notícia para extrair os códigos do corpo
    let found = [];
    try {
      const detailUrl = `https://apps.game.qq.com/wmp/v3.1/public/searchNews.php?id=${n.id}&p3=102`;
      const raw = await get(detailUrl, 10000);
      const codes = [...raw.matchAll(CODE_BODY_RE)].map((m) => m[1])
        .filter((c) => !/^(HTTP|HTTPS|QQ|WMPE?|SIMG|ITAG|NEWS)/.test(c))
        .filter((c) => !knownCodes.has(c));
      found = [...new Set(codes)].slice(0, 8);
    } catch { /* detalhe indisponível — registra só o aviso */ }
    candidates.push({ newsId: n.id, title: n.title, date: n.date, codes: found, confidence: found.length ? 'alta' : 'aviso', detectedAt: brtNow() });
  }
  const fresh = candidates.filter((c) => ![...knownTitles].some((t) => c.title.includes(t.slice(0, 10))) || c.codes.length > 0);
  if (fresh.length) {
    state.inbox.codes = [...fresh, ...(state.inbox.codes || [])].slice(0, 20);
    const withCodes = fresh.filter((f) => f.codes.length);
    changes.push(withCodes.length
      ? `${withCodes.length} post(s) de código detectado(s) — ${withCodes.map((c) => c.codes.join('/')).join(', ')} (validar no WeChat 公众号)`
      : `${fresh.length} aviso(s) de códigos (título bateu, corpo ainda sem códigos extraíveis)`);
  } else changes.push('nenhum sinal de código novo no feed');

  fs.mkdirSync(PIPE, { recursive: true });
  fs.writeFileSync(`${PIPE}/codes_scan_latest.json`, JSON.stringify({ scannedAt: brtNow(), candidates }, null, 1));
  return { ok: true, changes, summary: `${candidates.length} sinal(is), ${fresh.filter((f) => f.codes.length).length} com códigos` };
}
