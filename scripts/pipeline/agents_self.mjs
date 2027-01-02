// ============================================================
// DOMINUS AGENTS — parte 3: CICLO DE AUTO-APRIMORAMENTO (v7.15)
// 3 tasks inteligentes que rodam EM SEQUÊNCIA a cada 30 min:
//   1. selftask-uiux  — perfeição de UI/UX: fotos×elemento dos mains,
//                       aliases órfãos, lacunas de nomes nas comps da
//                       comunidade (AUTORRESOLVE), imagens mortas do CDN,
//                       versionamento e bloat de texto.
//   2. selftask-audit — auditoria de verdade: SEM CLONE, integridade do
//                       banco, determinismo do engine, turnos 5/10.
//   3. selftask-train — AUTO-TREINO: matriz quântica (pools × níveis ×
//                       modos × 12 cenários) medindo campeões reais →
//                       src/data/selftrain.json (o site lê e exibe).
// Todos IDEMPOTENTES e ADITIVOS (nunca apagam dados).
// ============================================================
import fs from 'fs';
import { spawnSync } from 'child_process';
import { brtNow, brief, PIPE, DATA, ROOT } from './lib.mjs';

const readJson = (p, d) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return d; } };

// v7.37 — CAPACIDADE, NÃO DEFEITO: audit e train spawnam scripts .mts que
// exigem o runtime bun. Em hosts sem bun (ex.: runner do GitHub Actions sem
// setup-bun) o spawnSync devolvia ENOENT e o agente "falhava" com 0 checagens
// — 291 falhas consecutivas no ledger só por ausência de capacidade. Agora:
// detecta a capacidade e PULA com motivo nomeado (status 'pulado', 0 falhas).
// Instalar bun no host (ou setup-bun no workflow) restaura a execução real.
function hasBun() {
  try {
    const r = spawnSync('bun', ['--version'], { encoding: 'utf8', timeout: 15_000 });
    return r.status === 0 && !r.error;
  } catch { return false; }
}
const skipNoBun = (what) => ({
  ok: true,
  skipped: `bun ausente no PATH — ${what} exige o runtime bun (capacidade, não defeito)`,
  changes: ['⏭️ PULADO por capacidade: bun não instalado neste host — instalar bun restaura a execução real'],
  summary: 'pulado (motivo): bun ausente no PATH',
});

// ---------- 1. UI/UX ----------
export async function selftaskUiux(state) {
  const changes = [];
  let ok = true;
  try {
    // 1a. fotos × elemento dos mains (a correção v7.15 confirmada por inspeção visual:
    //     f=Feng/Vento · l=Lei/Raio · s=Shui/Água · h=Huo/Fogo · t=Tǔ/Terra)
    const nolSrc = fs.readFileSync(`${ROOT}/src/lib/nol.ts`, 'utf8');
    const expect = { 62: 'person-img-f.png', 63: 'person-img-l.png', 64: 'person-img-s.png', 65: 'person-img-h.png', 66: 'person-img-t.png' };
    let avatarOk = true;
    for (const [id, file] of Object.entries(expect)) {
      const re = new RegExp(`'${id}':\\s*'[^']*${file.replace('.', '\\.')}'`);
      if (!re.test(nolSrc)) { avatarOk = false; changes.push(`❌ foto do main ${id} deveria apontar para ${file} (pinyin f/l/s/h/t) — AVANÇADO: corrigir manualmente`); }
    }
    if (avatarOk) changes.push('✅ fotos dos 5 mains batem com o elemento (mapa pinyin f/l/s/h/t verificado)');

    // 1b. aliases órfãos (apontando para ninja inexistente)
    const ninjas = readJson(`${DATA}/ninjas.json`, []);
    const ids = new Set(ninjas.map((n) => n.id));
    const aliases = readJson(`${DATA}/ninja_aliases.json`, {});
    const orphan = Object.keys(aliases).filter((id) => !ids.has(id));
    if (orphan.length) { ok = false; changes.push(`❌ aliases órfãos (id fora do banco): ${orphan.join(', ')}`); }
    else changes.push(`✅ ${Object.keys(aliases).length} apelidos da comunidade, nenhum órfão`);

    // 1c. comps da comunidade: vaga sem id → AUTORRESOLVE pelo nome/apelido
    const ccPath = `${DATA}/community_comps.json`;
    const cc = readJson(ccPath, null);
    if (cc) {
      const nameIndex = new Map();
      for (const n of ninjas) {
        nameIndex.set(n.name, n.id);
        nameIndex.set(n.namePt, n.id);
        const short = (n.namePt || '').split(' (')[0];
        if (short) nameIndex.set(short, n.id);
      }
      for (const [id, a] of Object.entries(aliases)) [a.alias, ...(a.also || [])].forEach((x) => nameIndex.set(x, id));
      let unresolved = 0;
      for (const d of cc.dungeons || []) {
        for (const t of d.tiers || []) {
          for (const m of t.members || []) {
            if (m.id == null) {
              const hit = nameIndex.get((m.pt || '').trim());
              if (hit) { m.id = hit; m.note = `resolvido automaticamente pelo ciclo de treino (${brtNow()}): "${m.pt}" = ${hit}`; changes.push(`🔧 AUTOFIX: "${m.pt}" em ${d.id}/${t.label} → ${hit}`); }
              else { unresolved++; changes.push(`⚠️ vaga sem dados não resolvida: "${m.pt}" em ${d.id}/${t.label} (aguarda o ninja entrar no banco CN)`); }
            }
          }
        }
      }
      if (unresolved > 0) ok = false;
      if (changes.some((c) => c.startsWith('🔧'))) fs.writeFileSync(ccPath, JSON.stringify(cc, null, 1));
    }

    // 1d. imagens do CDN vivas (amostra de 8 avatares)
    let dead = 0;
    const sample = ninjas.filter((_, i) => i % 43 === 0).slice(0, 8);
    for (const n of sample) {
      try {
        const r = await fetch(`https://game.gtimg.cn/images/hyrzol/act/a2018ninjaresource/${n.id}/avatar.png`, { method: 'HEAD', signal: AbortSignal.timeout(5000) });
        if (!r.ok) dead++;
      } catch { dead++; }
    }
    if (dead > 2) { ok = false; changes.push(`❌ ${dead}/8 avatares amostrados mortos no CDN — checar fonte oficial`); }
    else changes.push(`✅ CDN de imagens saudável (amostra de 8, ${dead} mortas)`);

    // 1e. versionamento coerente
    const page = fs.readFileSync(`${ROOT}/src/app/page.tsx`, 'utf8');
    const ver = (page.match(/v7\.\d+-[A-Z-]+/) || ['?'])[0];
    changes.push(`ℹ️ versão na página: ${ver}`);

    // 1f. bloat de texto (o que ninguém lê): maiores strings de exibição
    const intel = readJson(`${DATA}/intel.json`, {});
    const longs = [];
    const walk = (o, path) => {
      if (typeof o === 'string' && o.length > 420) longs.push(`${path} (${o.length} chars)`);
      else if (Array.isArray(o)) o.forEach((v, i) => walk(v, `${path}[${i}]`));
      else if (o && typeof o === 'object') Object.entries(o).forEach(([k, v]) => walk(v, `${path}.${k}`));
    };
    walk(intel, 'intel');
    if (longs.length) changes.push(`📝 textos longos candidatos a resumo/collapse: ${longs.slice(0, 4).join(' · ')}`);
    else changes.push('✅ sem textos-parede acima de 420 chars nos dados da Intel');
  } catch (e) { return { ok: false, error: e.message, changes, summary: 'uiux: exceção' }; }
  return { ok, changes, summary: `uiux: ${changes.length} verificações` };
}

// ---------- 2. AUDITORIA ----------
export async function selftaskAudit(state) {
  const t0 = Date.now();
  if (!hasBun()) return { ...skipNoBun('a auditoria de verdade'), ms: Date.now() - t0 };
  const r = spawnSync('bun', [`${ROOT}/scripts/selftask_audit_checks.mts`], { encoding: 'utf8', timeout: 240_000 });
  const out = (r.stdout || '') + (r.stderr || '');
  let report = null;
  try { report = JSON.parse((r.stdout || '').trim().split('\n').filter((l) => l.startsWith('{')).pop() || 'null'); } catch { /* sem json */ }
  const changes = [];
  if (report) {
    for (const c of report.checks || []) changes.push(`${c.pass ? '✅' : '❌'} ${c.name}${c.details ? ' :: ' + brief(c.details, 120) : ''}`);
  } else {
    changes.push(brief(out, 400));
  }
  const ok = !!report && (report.failures === 0) && r.status === 0;
  return { ok, changes, ms: Date.now() - t0, summary: `auditoria: ${report ? report.checks.length : 0} checagens, ${report ? report.failures : '?'} falhas` };
}

// ---------- 3. AUTO-TREINO ----------
export async function selftaskTrain(state) {
  const t0 = Date.now();
  if (!hasBun()) return { ...skipNoBun('a matriz de auto-treino'), ms: Date.now() - t0 };
  const r = spawnSync('bun', [`${ROOT}/scripts/selftrain_matrix.mts`], { encoding: 'utf8', timeout: 900_000 });
  const out = (r.stdout || '') + (r.stderr || '');
  const st = readJson(`${DATA}/selftrain.json`, null);
  if (!st) return { ok: false, error: brief(out, 300), changes: ['matriz de treino não produziu selftrain.json'], summary: 'treino falhou' };
  const changes = [
    `⚔️ ${st.battles.toLocaleString('pt-BR')} batalhas simuladas na matriz (12 cenários × níveis × modos × pools)`,
    `🏆 ${st.buckets} campeões medidos e gravados (o site exibe em 🤖 TREINO AUTOMÁTICO)`,
    `📖 tradução das descrições: ${(100 - st.translation.desResidualPct).toFixed(1)}% em PT-BR`,
    `🧩 saturação de nota em ${st.saturation} buckets — acima dela o ganho é medido pela curva crua`,
  ];
  return { ok: r.status === 0, changes, ms: Date.now() - t0, summary: `treino: ${st.buckets} campeões · ${st.battles.toLocaleString('pt-BR')} batalhas` };
}
