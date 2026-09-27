'use client'
// ============================================================
// SISTEMA DOMINUS — GUIA RÁPIDO
// Ferramenta-first: só o essencial, 1 tela, zero ensaio.
// ============================================================
import { Card, CardContent } from '@/components/ui/card'
import { STATES, MOVE_STATES } from '@/lib/nol'
import { SectionTitle, StateChip } from './ui-bits'

const GOLDEN_RULES = [
  ['Banner do dia 1º', 'gaste 招募券 só nele — decida ANTES, o resto do mês é farm.'],
  ['口令码 toda queda', 'WeChat 公众号 pós-manutenção (~01:00 BR) — renda grátis, prazo curto.'],
  ['Expedição Ninja', 'todo passe de temporada entrega um SS — sua renda de SS sem pagar.'],
  ['Servidor novo', 'comece com até 1 semana de abertura — bônus pagam seu primeiro S.'],
  ['Cadeia > raridade', 'time A/B com combo de 6 vence time S aleatório sem sinergia.'],
]

const GLOSSARIO: [string, string][] = [
  ['奥义', 'ÓTIMA (místico)'], ['普攻', 'ataque normal'], ['追打', 'perseguição'],
  ['倒地', 'Derrubado'], ['小浮空', 'Flut. Baixa'], ['大浮空', 'Flut. Alta'],
  ['击退', 'Repulsão'], ['点燃', 'Ignição'], ['中毒', 'Veneno'],
  ['定身', 'Imobilizado'], ['混乱', 'Confusão'], ['封穴', 'Selo de Chakra'],
  ['打断', 'Interrupção'], ['免疫', 'Imunidade'], ['复活', 'Ressurreição'],
  ['阵容', 'formação'], ['竞技场', 'Arena'], ['忍考', 'Exame Ninja'],
]

export default function Guide() {
  return (
    <div className="space-y-4">
      <Card className="bg-stone-900/70 border-stone-700/60">
        <CardContent className="p-4">
          <SectionTitle icon="🎓" title="Guia Rápido — só o essencial" sub="2 minutos de leitura · o resto é com o Dominus" />

          {/* 1. Batalha em 30 segundos */}
          <div className="rounded-lg border border-stone-700 bg-stone-800/40 p-3">
            <p className="text-xs font-black text-emerald-300 mb-2">⚔️ BATALHA EM 30 SEGUNDOS</p>
            <ul className="space-y-1.5 text-xs text-slate-300">
              <li>▸ <b>Ordem:</b> célula 1-3 (frente) age primeiro · 4-6 (meio) · 7-9 (fundo). Tanque no Nº2, abridor de 打断 no Nº1, cura no Nº9.</li>
              <li>▸ <b>Chakra:</b> 20 inicial + 20/rodada (teto 100). ÓTIMAs custam 20–60 — time bom roda místico TODO round.</li>
              <li>▸ <b>3 tipos:</b> 奥义 ÓTIMA (manual, custo/recarga) · 普攻 normal (automática, dispara cadeias) · 追打 chase (automática, reage a estados).</li>
            </ul>
          </div>

          {/* 2. Estados & cadeias */}
          <div className="rounded-lg border border-stone-700 bg-stone-800/40 p-3 mt-2">
            <p className="text-xs font-black text-cyan-300 mb-2">🌀 CADEIA = ESTADO → PERSEGUIÇÃO → ESTADO</p>
            <div className="flex gap-1.5 flex-wrap mb-2">
              {MOVE_STATES.map(s => (
                <span key={s} className="flex items-center gap-1 text-xs rounded border border-stone-700 bg-stone-900/60 px-2 py-1">
                  <StateChip id={s} /> {STATES[s].pt}
                </span>
              ))}
            </div>
            <div className="flex gap-1.5 flex-wrap mb-2">
              {['40000205', '40000206', '40000203', '40000202', '40000201'].map(s => (
                <span key={s} className="flex items-center gap-1 text-xs rounded border border-stone-700 bg-stone-900/60 px-2 py-1">
                  <StateChip id={s} /> {STATES[s].pt}
                </span>
              ))}
            </div>
            <p className="text-xs text-slate-300">
              A chase só continua se <b className="text-emerald-300">causar</b> um novo estado de movimento. Chase que causa Ignição/Veneno encerra o combo (mas aplica dano contínuo). &quot;每回合至多N次&quot; = limite por rodada — chases ×2 formam loops.
            </p>
          </div>

          {/* 3. Regras de ouro F2P */}
          <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/5 p-3 mt-2">
            <p className="text-xs font-black text-emerald-300 mb-2">🏆 5 REGRAS DE OURO</p>
            <ul className="space-y-1.5 text-xs text-slate-300">
              {GOLDEN_RULES.map(([name, detail]) => (
                <li key={name}>▸ <b className="text-slate-100">{name}:</b> {detail}</li>
              ))}
            </ul>
          </div>

          {/* 4. Glossário */}
          <div className="rounded-lg border border-stone-700 bg-stone-800/40 p-3 mt-2">
            <p className="text-xs font-black text-slate-200 mb-2">🈶 GLOSSÁRIO CN → PT (para ler guias chineses)</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-xs">
              {GLOSSARIO.map(([cn, pt]) => (
                <div key={cn} className="flex justify-between gap-1 rounded border border-stone-800 bg-stone-900/50 px-2 py-1.5">
                  <span className="text-slate-300">{cn}</span>
                  <span className="text-emerald-300 font-medium text-right">{pt}</span>
                </div>
              ))}
            </div>
          </div>

          <p className="text-[11px] text-slate-500 mt-3 font-mono">
            &gt; Eventos, CDKeys e calendário: aba 🛰️ INTEL · decidir o time: aba ⚡ DOMINUS.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
