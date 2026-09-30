// ============================================================
// DOMINUS AGENTS — parte 5: CAMPANHA DE POLIMENTO (v7.34)
// 3 tasks do ciclo de 15 min (20 rodadas) — minimalista, clean,
// direto ao ponto, CAÇANDO ERROS:
//   1. selftask-detox    — caça à poluição visual: tamanhos ilegíveis
//                          (<10px), cores fora da paleta, textos-parede.
//   2. selftask-redesign — redesign minimalista: efeitos cyberpunk fora
//                          (glow/scanlines/pulso), paleta restrita.
//   3. selftask-polish   — caça a erros: tsc 0 erros, chaves de
//                          localStorage vs allowlist, âncoras órfãs,
//                          falhas consecutivas, rodapé sincronizado.
// Autofix = codemods de string EXATA (scripts/pipeline/ui_codemods.json)
// com GATE tsc + REVERT: se o TypeScript quebrar, NADA entra.
// Todos IDEMPOTENTES: codemod já aplicado vira no-op.
// ============================================================
import fs from 'fs';
import { spawnSync } from 'child_process';
import { brtNow, brief, PIPE, ROOT, loadLive, writeJson, readJson } from './lib.mjs';

const UI_PATTERNS = ['src/components/nol/*', 'src/app/page.tsx'];

const readDef = (p, d) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return d; } };

function expandFiles(patterns) {
  const out = new Set();
  for (const p of patterns) {
    if (p.endsWith('*')) {
      const dir = `${ROOT}/${p.slice(0, -1)}`;
      let list = [];
      try { list = fs.readdirSync(dir); } catch { continue; }
      for (const f of list) if (f.endsWith('.tsx')) out.add(`${dir}${f}`);
    } else {
      const f = p.startsWith('/') ? p : `${ROOT}/${p}`;
      if (fs.existsSync(f)) out.add(f);
    }
  }
  return [...out];
}

function runTsc() {
  // Gate escopado em src/ (padrão da casa): examples/, skills/ e probes têm
  // erros pré-existentes fora do app e NÃO fazem parte do portão de qualidade.
  const bin = `${ROOT}/node_modules/.bin/tsc`;
  const r = spawnSync(fs.existsSync(bin) ? bin : 'tsc', ['--noEmit', '-p', 'tsconfig.pipeline.json'], { encoding: 'utf8', timeout: 180_000, cwd: ROOT });
  const out = `${r.stdout || ''}\n${r.stderr || ''}`.trim();
  return { rc: r.status === null ? 1 : r.status, out };
}

// ---- codemods: troca de string EXATA + gate tsc + revert ----
function applyCodemods(task) {
  const cods = readDef(`${ROOT}/scripts/pipeline/ui_codemods.json`, []).filter((c) => c.task === task);
  const applied = [];
  const originals = new Map();
  for (const c of cods) {
    for (const f of expandFiles(c.files || UI_PATTERNS)) {
      const src = fs.readFileSync(f, 'utf8');
      const n = src.split(c.find).length - 1;
      if (!n) continue;
      if (!originals.has(f)) originals.set(f, src);
      fs.writeFileSync(f, src.split(c.find).join(c.replace));
      applied.push(`${f.replace(`${ROOT}/`, '')} · "${brief(c.find, 36)}" ×${n} — ${c.why}`);
    }
  }
  if (!applied.length) return { applied, reverted: false };
  const t = runTsc();
  if (t.rc !== 0) {
    for (const [f, src] of originals) fs.writeFileSync(f, src); // REVERT total
    return { applied, reverted: true, tsc: brief(t.out, 400) };
  }
  return { applied, reverted: false };
}

// ---- métricas de poluição ----
function uiMetrics() {
  let smallSizes = 0, emojis = 0, longTexts = 0;
  const fams = new Set();
  for (const f of expandFiles(UI_PATTERNS)) {
    const s = fs.readFileSync(f, 'utf8');
    smallSizes += (s.match(/text-\[(?:7|8|9)px\]/g) || []).length;
    emojis += (s.match(/[\u{1F000}-\u{1FAFF}\u{2190}-\u{27BF}\u{FE0F}\u{2B00}-\u{2BFF}]/gu) || []).length;
    for (const m of s.matchAll(/(?:text|bg|border|ring|from|to)-(emerald|amber|cyan|red|purple|slate|yellow|sky|lime|green|teal|rose|violet|fuchsia|indigo|blue|orange|pink)-/g)) fams.add(m[1]);
    longTexts += (s.match(/>[^<>{}\n]{260,}</g) || []).length;
  }
  return { smallSizes, emojis, longTexts, colorFamilies: fams.size, families: [...fams].sort() };
}

function trendProblems(prev, m) {
  const problems = [];
  if (m.smallSizes > 0) problems.push(`${m.smallSizes} fontes <10px (orçamento: 0)`);
  if (m.colorFamilies > 8) problems.push(`${m.colorFamilies} famílias de cor (orçamento: 8)`);
  if (prev && m.longTexts > prev.longTexts) problems.push(`textos-parede cresceu ${prev.longTexts} → ${m.longTexts}`);
  return problems;
}

function codemodFail(res, t0) {
  return { ok: false, error: `codemods REVERTIDOS pelo gate tsc: ${res.tsc}`, changes: res.applied, summary: '', ms: Date.now() - t0 };
}

// ---------- 1. DETOX (caça à poluição) ----------
export async function selftaskDetox(state) {
  const t0 = Date.now();
  try {
    const res = applyCodemods('detox');
    if (res.reverted) return codemodFail(res, t0);
    const m = uiMetrics();
    const prev = readDef(`${PIPE}/ui_health.json`, null);
    writeJson(`${PIPE}/ui_health.json`, { atBrt: brtNow(), ...m });
    const problems = trendProblems(prev && prev.atBrt ? prev : null, m);
    const changes = [
      res.applied.length ? res.applied.slice(0, 5) : 'sem codemods pendentes (idempotente — já aplicados)',
      `📊 poluição: ${m.smallSizes} fontes <10px · ${m.colorFamilies} famílias de cor [${m.families.join(',')}] · ${m.emojis} emojis · ${m.longTexts} textos-parede`,
    ].flat();
    if (problems.length) {
      return { ok: false, error: `POLUIÇÃO ACIMA DO ORÇAMENTO: ${problems.join(' · ')}`, changes, summary: '', ms: Date.now() - t0 };
    }
    return { ok: true, summary: `detox: ${m.colorFamilies} famílias de cor · ${m.smallSizes} fontes ilegíveis · ${res.applied.length} autofix`, changes, ms: Date.now() - t0 };
  } catch (e) { return { ok: false, error: e.message, changes: [], summary: '', ms: Date.now() - t0 }; }
}

// ---------- 2. REDESIGN (minimalista moderno) ----------
export async function selftaskRedesign(state) {
  const t0 = Date.now();
  try {
    const res = applyCodemods('redesign');
    if (res.reverted) return codemodFail(res, t0);
    const css = fs.readFileSync(`${ROOT}/src/app/globals.css`, 'utf8');
    const refs = expandFiles(UI_PATTERNS).map((f) => fs.readFileSync(f, 'utf8')).join('\n');
    const leftovers = [];
    if (css.includes('dominus-pulse')) leftovers.push('animação dominus-pulse ainda no CSS');
    if (css.includes('repeating-linear-gradient')) leftovers.push('scanlines ainda no CSS');
    if (/dominus-glow|dominus-sigil/.test(refs)) leftovers.push('classes de glow/sigil ainda referenciadas');
    const m = uiMetrics();
    const changes = [
      res.applied.length ? res.applied.slice(0, 5) : 'sem codemods pendentes (idempotente)',
      leftovers.length ? `⚠️ ${leftovers.join(' · ')}` : '✅ efeitos cyberpunk fora — base minimalista (1 acento, fundo limpo)',
      `🎨 paleta: ${m.colorFamilies} famílias [${m.families.join(',')}]`,
    ].flat();
    if (leftovers.length || m.colorFamilies > 8) {
      return { ok: false, error: `REDESIGN incompleto: ${[...leftovers, ...(m.colorFamilies > 8 ? [`${m.colorFamilies} famílias > 8`] : [])].join(' · ')}`, changes, summary: '', ms: Date.now() - t0 };
    }
    return { ok: true, summary: `redesign: paleta ${m.colorFamilies} famílias · ${res.applied.length} trocas`, changes, ms: Date.now() - t0 };
  } catch (e) { return { ok: false, error: e.message, changes: [], summary: '', ms: Date.now() - t0 }; }
}

// ---------- 3. POLISH (caça a erros) ----------
const LS_ALLOWED = new Set(['nol-owned-v1', 'nol-account-v1', 'nol-ui-v1']);

function srcFiles() {
  const out = [];
  const walk = (dir) => {
    let list = [];
    try { list = fs.readdirSync(dir); } catch { return; }
    for (const f of list) {
      const p = `${dir}/${f}`;
      let st; try { st = fs.statSync(p); } catch { continue; }
      if (st.isDirectory()) walk(p);
      else if (/\.(ts|tsx)$/.test(f)) out.push(p);
    }
  };
  for (const d of ['src/app', 'src/components', 'src/lib']) walk(`${ROOT}/${d}`);
  return out;
}

export async function selftaskPolish(state) {
  const t0 = Date.now();
  const changes = [];
  try {
    // (a) TypeScript: 0 erros — portão duro
    const t = runTsc();
    if (t.rc !== 0) {
      return { ok: false, error: `tsc --noEmit: ${brief(t.out, 300)}`, changes: ['❌ TypeScript quebrado'], summary: '', ms: Date.now() - t0 };
    }
    changes.push('✅ tsc --noEmit: 0 erros');

    // (b) rodapé sincronizado com a verdade (cadência + nº da prova do último fogo)
    const live = loadLive();
    const pagePath = `${ROOT}/src/app/page.tsx`;
    const page = fs.readFileSync(pagePath, 'utf8');
    const wantCadence = `re-verificada A CADA CICLO de ${live?.intervalMin ?? 30} min`;
    let page2 = page.replace(/re-verificada A CADA CICLO(?: de \d+ min)?/, wantCadence);
    try {
      const plog = fs.readFileSync(`${PIPE}/proof_engine_last.log`, 'utf8');
      const mt = plog.match(/total de asserções:\s*([\d.]+)/);
      if (mt) page2 = page2.replace(/prova [\d.]+ asserções\/0 falhas/, `prova ${mt[1]} asserções/0 falhas`);
    } catch { /* sem log ainda */ }
    if (page2 !== page) {
      fs.writeFileSync(pagePath, page2);
      const t2 = runTsc();
      if (t2.rc !== 0) {
        fs.writeFileSync(pagePath, page);
        return { ok: false, error: `rodapé revertido (tsc): ${brief(t2.out, 200)}`, changes, summary: '', ms: Date.now() - t0 };
      }
      changes.push('🔧 rodapé sincronizado (cadência + nº da prova = verdade do último fogo)');
    }

    // (c) localStorage: só chaves da allowlist (caça a chaves-typo)
    const unknown = new Set();
    const reKey = /(?:get|set|remove)Item\(\s*[`'"]([^`'"$]+)[`'"]/g;
    for (const f of srcFiles()) {
      const s = fs.readFileSync(f, 'utf8');
      for (const m of s.matchAll(reKey)) {
        if (!LS_ALLOWED.has(m[1])) unknown.add(`${m[1]} (${f.replace(`${ROOT}/`, '')})`);
      }
    }
    if (unknown.size) {
      return { ok: false, error: `chaves localStorage fora da allowlist: ${[...unknown].join(', ')}`, changes, summary: '', ms: Date.now() - t0 };
    }
    changes.push(`✅ localStorage: só chaves da allowlist (${[...LS_ALLOWED].join(', ')})`);

    // (d) âncoras órfãs (href="#x" sem id="x")
    const ids = new Set(); const hrefs = new Set();
    for (const f of srcFiles()) {
      const s = fs.readFileSync(f, 'utf8');
      for (const m of s.matchAll(/\bid="([^"]+)"/g)) ids.add(m[1]);
      for (const m of s.matchAll(/href="#([^"]+)"/g)) hrefs.add(m[1]);
    }
    const orphans = [...hrefs].filter((h) => !ids.has(h));
    if (orphans.length) {
      return { ok: false, error: `âncoras órfãs: ${orphans.join(', ')}`, changes, summary: '', ms: Date.now() - t0 };
    }
    changes.push(`✅ âncoras: ${hrefs.size} href="#…" com destino válido`);

    // (e) ledger: nenhum agente em falha consecutiva (exceto ele próprio —
    // senão uma falha antiga do polish o trancaria para sempre)
    const failing = Object.entries(state?.runs || {}).filter(([k, r]) => k !== 'selftask-polish' && (r?.consecutiveFails || 0) > 0).map(([k]) => k);
    if (failing.length) {
      return { ok: false, error: `agentes com falha consecutiva: ${failing.join(', ')}`, changes, summary: '', ms: Date.now() - t0 };
    }
    changes.push('✅ ledger: nenhum agente em falha consecutiva');

    // (f) git_sync: carimbo de commit em BRT (bug UTC+3 caçado em 30/09)
    const gs = fs.readFileSync(`${ROOT}/scripts/git_sync.sh`, 'utf8');
    if (gs.includes("'+3 hours'")) {
      return { ok: false, error: 'git_sync.sh carimbando UTC+3 (bug regressado) — deve usar TZ=America/Sao_Paulo', changes, summary: '', ms: Date.now() - t0 };
    }
    changes.push('✅ git_sync: carimbo de commit em BRT (America/Sao_Paulo)');

    // (g) eslint (informativo — erros de estilo não vermelham o pipeline)
    const lint = spawnSync(`${ROOT}/node_modules/.bin/eslint`, ['.'], { encoding: 'utf8', timeout: 180_000, cwd: ROOT });
    const lm = `${lint.stdout || ''}`.match(/✖\s*(\d+)\s*problems?\s*\((\d+)\s*errors?,\s*(\d+)\s*warnings?\)/);
    changes.push(lm ? `ℹ️ eslint: ${lm[2]} erros / ${lm[3]} warnings (informativo)` : 'ℹ️ eslint: sem resumo (informativo)');

    return { ok: true, summary: 'polish: tsc 0 erros · chaves ok · âncoras ok · ledger ok · carimbo BRT ok', changes, ms: Date.now() - t0 };
  } catch (e) { return { ok: false, error: e.message, changes, summary: '', ms: Date.now() - t0 }; }
}
