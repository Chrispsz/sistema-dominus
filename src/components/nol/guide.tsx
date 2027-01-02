'use client'
// ============================================================
// SISTEMA DOMINUS — GUIA RÁPIDO
// Ferramenta-first: só o essencial, 1 tela, zero ensaio.
// ============================================================
import { Card, CardContent } from '@/components/ui/card'
import { STATES, MOVE_STATES } from '@/lib/nol'
import { SectionTitle, StateChip } from './ui-bits'
import { GraduationCap } from 'lucide-react'

const GOLDEN_RULES = [
  ['Banner do dia 1º', 'gaste convocações só nele — decida ANTES, o resto do mês é farm.'],
  ['Código de brinde toda queda', 'canal oficial do WeChat pós-manutenção (~01:00 BR) — renda grátis, prazo curto.'],
  ['Expedição Ninja', 'todo passe de temporada entrega um SS — sua renda de SS sem pagar.'],
  ['Servidor novo', 'comece com até 1 semana de abertura — bônus pagam seu primeiro S.'],
  ['Cadeia > raridade', 'time A/B com combo de 6 vence time S aleatório sem sinergia.'],
]

// v7.46 BLOCO 4 — progressão da conta em 3 fases, 100% números MEDIDOS pelo
// engine v7.46 (conta real: Main Raio nv19 sem invocação · Obito[沼之矛] · talentos
// 拔刀斩/一闪/雷光奈落剑 · passivas A2/B1). % = nota / teto do cenário.
const FASES: { titulo: string; quando: string; pool: string; linhas: [string, string, string][] }[] = [
  {
    titulo: 'FASE 1 — A/B fáceis + Obito (início, 56-81% do teto)',
    quando: 'Servidor recém-aberto: 30 tiros no baú NORMAL liberam o baú de SS — guarde os demais (60 no total planejado).',
    pool: 'Obito Lança do Pântano + Naruto B + Sakura B + Sasuke A + Shikamaru A',
    linhas: [
      ['Arena · Exame', 'Obito + Sasuke + Shikamaru', '166 · 84 (79% · 56%)'],
      ['Farm · Guilda', 'Obito + Naruto + Sasuke', '167 · 164 (81% · 73%)'],
    ],
  },
  {
    titulo: 'FASE 2 — os S do baú por cenário (83-90% do teto)',
    quando: 'Asuma[Kimono] (resgatado) + Konan sobe os 4 cenários · Deidara é ESPECIALISTA de Exame — os 2 S da caixa (160 frag).',
    pool: 'Fase 1 + Asuma + Asuma[Kimono] + Konan + Deidara',
    linhas: [
      ['Arena · Farm · Guilda', 'Obito + Asuma[Kimono] + Konan', '181 · 181 · 203 (86% · 88% · 90%)'],
      ['Exame', 'Obito + Konan + Deidara', '125 (83%)'],
    ],
  },
  {
    titulo: 'FASE 3 — SS do baú (100% do teto em 3 cenários)',
    quando: 'Madara[终焉之战] vem GRÁTIS com qualquer SS · 1ª escolha = Menma · 2ª escolha = Pain[Seis Caminhos] · na guilda o Pain senta e entra o Asuma[Kimono] (S no lugar do SS!).',
    pool: 'Fase 2 + Madara (grátis) + Menma + Pain[Seis Caminhos]',
    linhas: [
      ['Arena · Exame · Farm', 'Obito + Menma + Pain[Seis] — cadeia 13', '211 · 151 · 206 (100% ×3)'],
      ['Guilda', 'Obito + Asuma[Kimono] + Menma', '219 (97% — teto 226 é com Madara[Edo·Liberado])'],
    ],
  },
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
    <div className="space-y-5">
      <Card className="panel">
        <CardContent className="p-6">
          <SectionTitle icon={<GraduationCap />} title="Guia Rápido — só o essencial" sub="2 minutos de leitura · o resto é com o Dominus" />

          {/* 1. Batalha em 30 segundos */}
          <div className="tile p-4">
            <p className="h-card mb-2 text-emerald-300">Batalha em 30 segundos</p>
            <ul className="space-y-1.5 text-xs text-zinc-300">
              <li>▸ <b>Ordem:</b> célula 1-3 (frente) age primeiro · 4-6 (meio) · 7-9 (fundo). Tanque no Nº2, abridor de Interrupção no Nº1, cura no Nº9.</li>
              <li>▸ <b>Chakra:</b> 20 inicial + 20/rodada (teto 100). Jutsus místicos custam 20–60 — time bom roda jutsu místico TODO round.</li>
              <li>▸ <b>3 tipos de ação:</b> Jutsu Místico (manual, custo/recarga) · Ataque Normal (automático, dispara cadeias) · Chase (automático, reage a estados).</li>
            </ul>
          </div>

          {/* 2. Estados & cadeias */}
          <div className="tile p-4 mt-2">
            <p className="h-card mb-2 text-cyan-300">Cadeia = estado → perseguição → estado</p>
            <div className="flex gap-1.5 flex-wrap mb-2">
              {MOVE_STATES.map(s => (
                <span key={s} className="flex items-center gap-1 text-xs rounded border border-white/10 bg-white/[0.02] px-2 py-1">
                  <StateChip id={s} /> {STATES[s].pt}
                </span>
              ))}
            </div>
            <div className="flex gap-1.5 flex-wrap mb-2">
              {['40000205', '40000206', '40000203', '40000202', '40000201'].map(s => (
                <span key={s} className="flex items-center gap-1 text-xs rounded border border-white/10 bg-white/[0.02] px-2 py-1">
                  <StateChip id={s} /> {STATES[s].pt}
                </span>
              ))}
            </div>
            <p className="text-xs text-zinc-300">
              A chase só continua se <b className="text-emerald-300">causar</b> um novo estado de movimento. Chase que causa Queimadura/Veneno encerra o combo (mas aplica dano contínuo). "Até N vezes por rodada" = limite por rodada — chases ×2 formam loops.
            </p>
          </div>

          {/* 3. Regras de ouro F2P */}
          <div className="tile tile-active p-4 mt-2">
            <p className="h-card mb-2 text-emerald-300">5 regras de ouro</p>
            <ul className="space-y-1.5 text-xs text-zinc-300">
              {GOLDEN_RULES.map(([name, detail]) => (
                <li key={name}>▸ <b className="text-zinc-100">{name}:</b> {detail}</li>
              ))}
            </ul>
          </div>

          {/* v7.46 BLOCO 4 — progressão medida em 3 fases (Main Raio nv19 · Obito · sem invocação) */}
          <div className="tile tile-active p-4 mt-2">
            <p className="h-card mb-1">Progressão da conta — 3 fases (números medidos pelo engine)</p>
            <p className="text-[10px] text-zinc-500 mb-3">Conta real modelada: Main Raio nv19 sem invocação · Obito Lança do Pântano · talentos 拔刀斩 / 一闪 / 雷光奈落剑 (passivas A2/B1) · posições Nº1-9 medidas, não inferidas · nota / teto por cenário.</p>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-2">
              {FASES.map(f => (
                <div key={f.titulo} className="tile p-3">
                  <p className="text-[11px] font-bold text-emerald-300 leading-snug">{f.titulo}</p>
                  <p className="text-[10px] text-zinc-400 mt-1 leading-snug">{f.quando}</p>
                  <p className="text-[10px] text-zinc-600 mt-1 font-mono leading-snug">pool: {f.pool}</p>
                  <div className="mt-2 space-y-1.5">
                    {f.linhas.map(([cen, time, nota]) => (
                      <div key={cen + time} className="rounded border border-white/[0.07] bg-white/[0.02] px-2 py-1.5">
                        <p className="text-[10px] uppercase tracking-wider text-zinc-500">{cen}</p>
                        <p className="text-[11px] text-zinc-200 font-medium leading-snug">{time}</p>
                        <p className="text-[11px] text-amber-300 font-mono">{nota}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 4. Glossário da ferramenta */}
          <div className="tile tile-active p-4 mt-2">
            <p className="h-card mb-2 text-emerald-300">Palavras da ferramenta (o que cada termo significa)</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
              {GLOSSARIO_TOOL.map(([term, def]) => (
                <div key={term} className="tile px-2 py-1.5">
                  <span className="text-emerald-300 font-bold">{term}</span>
                  <span className="text-zinc-300"> — {def}</span>
                </div>
              ))}
            </div>
          </div>

          {/* 5. Glossário CN (para ler guias chineses) */}
          <div className="tile p-4 mt-2">
            <p className="h-card mb-1">Glossário CN → PT</p>
            <p className="text-[10px] text-zinc-500 mb-2">Só para quem lê guias chineses (a maior fonte de guias do jogo). A ferramenta inteira já fala português.</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-xs">
              {GLOSSARIO_CN.map(([cn, pt]) => (
                <div key={cn} className="flex justify-between gap-1 tile px-2 py-1.5">
                  <span className="text-zinc-300">{cn}</span>
                  <span className="text-emerald-300 font-medium text-right">{pt}</span>
                </div>
              ))}
            </div>
          </div>

          <p className="t-dim mt-4">
            Eventos, CDKeys e calendário: aba Intel · decidir o time: aba Dominus.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
