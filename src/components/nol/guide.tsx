'use client'
// ============================================================
// SISTEMA DOMINUS — GUIA RÁPIDO
// Ferramenta-first: só o essencial, 1 tela, zero ensaio.
// ============================================================
import { Card, CardContent } from '@/components/ui/card'
import { STATES, MOVE_STATES } from '@/lib/nol'
import { SectionTitle, StateChip } from './ui-bits'

const GOLDEN_RULES = [
  ['Banner do dia 1º', 'gaste convocações só nele — decida ANTES, o resto do mês é farm.'],
  ['Código de brinde toda queda', 'canal oficial do WeChat pós-manutenção (~01:00 BR) — renda grátis, prazo curto.'],
  ['Expedição Ninja', 'todo passe de temporada entrega um SS — sua renda de SS sem pagar.'],
  ['Servidor novo', 'comece com até 1 semana de abertura — bônus pagam seu primeiro S.'],
  ['Cadeia > raridade', 'time A/B com combo de 6 vence time S aleatório sem sinergia.'],
]

const GLOSSARIO_TOOL: [string, string][] = [
  ['Chase', 'o golpe que "emenda" o combo quando um estado de movimento acontece (o jogo também chama de perseguição)'],
  ['Jutsu Místico', 'a habilidade FORTE do ninja — manual, custa chakra, tem recarga'],
  ['Ataque Normal', 'a ação automática de cada rodada — é ela que dispara a cadeia'],
  ['Cadeia / Combo', 'a sequência estado → Chase → estado → Chase — cada golpe engata o próximo'],
  ['Varredura', 'repetir instantaneamente uma masmorra já vencida com 3★ — sem batalhar de novo'],
  ['Interrupção', 'corta o jutsu místico inimigo no meio — anti-burst'],
  ['Queda · Ar · Recuo', 'estados de movimento que engatilham chases específicas'],
  ['Buff / Debuff', 'bônus / penalidade num time (ataque, defesa, taxa de combo…)'],
  ['3★ (3 estrelas)', 'vitória perfeita da masmorra (ex.: 4 ninjas vivos) — libera a varredura'],
  ['Banner', 'recrutamento limitado de um ninja específico'],
  ['Rate-up', 'janela com chance aumentada (invocações voltam em pares por dia)'],
  ['Farm', 'repetir conteúdo para acumular recursos'],
  ['ACC', 'sua conta (account)'],
  ['F2P / P2W', 'jogador gratuito / quem paga por vantagem'],
]

const GLOSSARIO_CN: [string, string][] = [
  ['奥义', 'Jutsu Místico'], ['普攻', 'ataque normal'], ['追打', 'chase'],
  ['倒地', 'Queda'], ['小浮空', 'Ar Leve'], ['大浮空', 'Ar Alto'],
  ['击退', 'Recuo'], ['点燃', 'Queimadura'], ['中毒', 'Veneno'],
  ['定身', 'Paralisia'], ['混乱', 'Confusão'], ['封穴', 'Bloqueio de Chakra'],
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
              <li>▸ <b>Ordem:</b> célula 1-3 (frente) age primeiro · 4-6 (meio) · 7-9 (fundo). Tanque no Nº2, abridor de Interrupção no Nº1, cura no Nº9.</li>
              <li>▸ <b>Chakra:</b> 20 inicial + 20/rodada (teto 100). Jutsus místicos custam 20–60 — time bom roda jutsu místico TODO round.</li>
              <li>▸ <b>3 tipos de ação:</b> Jutsu Místico (manual, custo/recarga) · Ataque Normal (automático, dispara cadeias) · Chase (automático, reage a estados).</li>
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
              A chase só continua se <b className="text-emerald-300">causar</b> um novo estado de movimento. Chase que causa Queimadura/Veneno encerra o combo (mas aplica dano contínuo). "Até N vezes por rodada" = limite por rodada — chases ×2 formam loops.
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

          {/* 4. Glossário da ferramenta */}
          <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/5 p-3 mt-2">
            <p className="text-xs font-black text-emerald-300 mb-2">📖 PALAVRAS DA FERRAMENTA (o que cada termo significa)</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
              {GLOSSARIO_TOOL.map(([term, def]) => (
                <div key={term} className="rounded border border-stone-800 bg-stone-900/50 px-2 py-1.5">
                  <span className="text-emerald-300 font-bold">{term}</span>
                  <span className="text-slate-300"> — {def}</span>
                </div>
              ))}
            </div>
          </div>

          {/* 5. Glossário CN (para ler guias chineses) */}
          <div className="rounded-lg border border-stone-700 bg-stone-800/40 p-3 mt-2">
            <p className="text-xs font-black text-slate-200 mb-1">🈶 GLOSSÁRIO CN → PT</p>
            <p className="text-[10px] text-slate-500 mb-2">Só para quem lê guias chineses (a maior fonte de guias do jogo). A ferramenta inteira já fala português.</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-xs">
              {GLOSSARIO_CN.map(([cn, pt]) => (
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
