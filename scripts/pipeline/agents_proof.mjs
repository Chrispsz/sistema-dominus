// ============================================================
// DOMINUS AGENTS — parte 4: PROVA MECÂNICA NO CICLO (v7.32)
//  - proof-engine : re-executa a prova mecânica v7.31 (motor ≡ referência
//    independente R1-R10b) a CADA ciclo de 30 min. Se UMA asserção falhar,
//    o pipeline fica vermelho e o watchdog resgata — "0 falhas" deixa de
//    ser promessa e passa a ser verificação contínua.
// Fonte da verdade: scripts/proof_v732.mts (11.115.457 asserções · 0 falhas · banco 346/346).
// ============================================================
import fs from 'fs';
import { spawnSync } from 'child_process';
import { PIPE } from './lib.mjs';

const PROOF_SCRIPT = 'scripts/proof_v732.mts';
// Piso de sanidade: abaixo disso o espaço enumerado encolheu = regressão silenciosa.
const FLOOR_ASSERTIONS = 11_000_000;

export async function proofEngine(state) {
  const t0 = Date.now();
  const runner = fs.existsSync('/usr/local/bin/bun') ? 'bun' : 'npx';
  const args = runner === 'bun' ? [PROOF_SCRIPT] : ['tsx', PROOF_SCRIPT];

  const g = spawnSync(runner, args, { encoding: 'utf8', timeout: 150_000, maxBuffer: 32 * 1024 * 1024 });
  const out = `${g.stdout || ''}\n${g.stderr || ''}`;
  // Log completo para auditoria (sempre sobrescreve — última execução é a que vale)
  try {
    fs.mkdirSync(PIPE, { recursive: true });
    fs.writeFileSync(`${PIPE}/proof_engine_last.log`, out.slice(-200_000));
  } catch { /* log é best-effort */ }

  const tail = out.trim().split('\n').filter(Boolean).slice(-4);
  if (g.error && g.error.code === 'ETIMEDOUT') {
    return { ok: false, error: 'prova excedeu 150s (timeout)', changes: [], summary: '', ms: Date.now() - t0 };
  }

  // ---- parse do veredito ----
  const mTotal = out.match(/total de asserções:\s*([\d.]+)\s*·\s*falhas:\s*(\d+)/);
  const mBuilds = out.match(/FASES A\/B\/C:\s*([\d.]+)\s*builds enumeradas/);
  const mCombo = out.match(/FASE F:\s*([\d.]+)\s*builds com ninjas de combo\s*·\s*(\d+)\s*ninjas/);
  const mH = out.match(/FASE H:\s*([\d.]+)\s*builds\s*·\s*(\d+)\s*ninjas do banco\s*·\s*chases ativos (\d+)\s*·\s*dispararam (\d+)/);
  const mTop1 = out.match(/D:\s*top1=(.+?)\s*·\s*globalMax=(\d+)/);
  const complete = out.includes('PROVA MECÂNICA v7.32 COMPLETA');

  if (!mTotal) {
    return {
      ok: false,
      error: `veredito não encontrado na saída da prova · rc=${g.status} · último: ${tail.join(' | ').slice(0, 180)}`,
      changes: [], summary: '', ms: Date.now() - t0,
    };
  }
  const assertions = parseInt(mTotal[1].replace(/\./g, ''), 10);
  const fails = parseInt(mTotal[2], 10);
  const builds = mBuilds ? mBuilds[1] : '?';
  const comboBuilds = mCombo ? mCombo[1] : '?';
  const comboNinjas = mCombo ? mCombo[2] : '?';
  const top1 = mTop1 ? mTop1[1].trim() : '?';
  const globalMax = mTop1 ? mTop1[2] : '?';

  const problems = [];
  if (g.status !== 0) problems.push(`rc=${g.status}`);
  if (fails !== 0) problems.push(`${fails} falha(s) na prova`);
  if (!complete) problems.push('linha de conclusão ausente');
  if (assertions < FLOOR_ASSERTIONS) problems.push(`asserções ${assertions} < piso ${FLOOR_ASSERTIONS}`);
  if (mTop1 && top1.split('+').length >= 3) {
    // soundness barata: top1 declarado deve bater com o globalMax da própria prova
    const chainTop1 = parseInt(out.match(/top1=.+?cadeia (\d+)/)?.[1] || '0', 10);
    if (chainTop1 !== parseInt(globalMax, 10)) problems.push(`top1 (cadeia ${chainTop1}) ≠ máximo global (${globalMax})`);
  }

  const changes = [
    `motor ≡ referência independente (R1-R10b): ${assertions.toLocaleString('pt-BR')} asserções · ${fails} falhas`,
    `${builds} builds enumeradas + ${comboBuilds} do pool de combo (${comboNinjas} ninjas)`,
    mH ? `BANCO ${mH[2]}/346 kits: ${mH[4]}/${mH[3]} chases ativos disparam em ${mH[1]} builds de cobertura` : 'cobertura do banco indisponível',
    `top1 = ${top1} · cadeia ${globalMax} = máximo do espaço ✓`,
  ];

  if (problems.length) {
    return { ok: false, error: `PROVA REPROVADA: ${problems.join(' · ')}`, changes, summary: '', ms: Date.now() - t0 };
  }
  return {
    ok: true,
    summary: `prova mecânica 0 falhas — ${assertions.toLocaleString('pt-BR')} asserções`,
    changes,
    ms: Date.now() - t0,
  };
}
