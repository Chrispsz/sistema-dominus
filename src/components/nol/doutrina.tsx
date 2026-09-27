'use client'
// ============================================================
// SISTEMA DOMINUS — DOUTRINA: a matemática e a filosofia dos metas
// Renderiza src/data/meta_doctrine.json (eras, win-conditions
// formais, corrida armamentista de keywords, doutrina 福禄丸).
// ============================================================
import { CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import doctrineJson from '@/data/meta_doctrine.json'

interface WinCon { id: string; nome: string; formula: string; requer: string[]; sinais: string[]; era: string }
interface Era { id: string; periodo: string; nome: string; reis: string[]; porque_caiu: string; licao: string }
interface Race { mecanica: string; era: string; resposta: string }
interface Doctrine {
  version: string; atualizado: string; principio: string
  condicoesDeVitoria: WinCon[]
  corridaArmamentista: Race[]
  eras: Era[]
  fukurukumaro: { quem: string; regra: string; doutrina: string; composicao_padrao: string; adaptacao: string }
  porqueNinjasCaem: string[]
}
const D = doctrineJson as unknown as Doctrine

const WINCON_COLORS: Record<string, string> = {
  burst: 'border-red-500/40 bg-red-500/5 text-red-300',
  lock: 'border-purple-500/40 bg-purple-500/5 text-purple-300',
  overflow: 'border-orange-500/40 bg-orange-500/5 text-orange-300',
  sustain: 'border-emerald-500/40 bg-emerald-500/5 text-emerald-300',
  punish: 'border-sky-500/40 bg-sky-500/5 text-sky-300',
}

export default function Doutrina() {
  return (
    <details className="group rounded-xl border border-amber-500/25 bg-stone-900/70">
      <summary className="cursor-pointer list-none px-4 py-3 flex items-center gap-2 flex-wrap">
        <span className="font-black text-amber-300 tracking-widest text-sm">📜 DOUTRINA DOS METAS — teoria</span>
        <Badge variant="outline" className="text-[10px] border-amber-500/30 text-amber-300/80 font-mono">v{D.version}</Badge>
        <span className="ml-auto text-[10px] font-mono text-amber-300/70 group-open:hidden">abrir ▸ win-cons · eras · keywords</span>
      </summary>
      <CardContent className="p-4 pt-0">
        <p className="text-[11px] text-slate-300 bg-stone-800/60 border border-stone-700 rounded-lg p-2.5 mb-3">
          <b className="text-amber-300">Princípio:</b> {D.principio}
        </p>

        {/* 5 condições de vitória */}
        <p className="text-[10px] uppercase tracking-wider text-slate-500 font-bold mb-1.5">As 5 condições de vitória (taxonomia formal)</p>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2 mb-4">
          {D.condicoesDeVitoria.map(wc => (
            <div key={wc.id} className={`rounded-lg border p-2.5 ${WINCON_COLORS[wc.id] || 'border-stone-700'}`}>
              <p className="text-xs font-black">{wc.nome}</p>
              <p className="text-[11px] text-slate-300 mt-0.5 font-mono">{wc.formula}</p>
              <ul className="mt-1.5 space-y-0.5">
                {wc.requer.map((rq, i) => (
                  <li key={i} className="text-[10px] text-slate-400 flex gap-1"><span>▸</span>{rq}</li>
                ))}
              </ul>
              <p className="text-[9px] text-slate-500 mt-1.5 italic">{wc.era}</p>
            </div>
          ))}
        </div>

        {/* Corrida armamentista */}
        <p className="text-[10px] uppercase tracking-wider text-slate-500 font-bold mb-1.5">Corrida armamentista das KEYWORDS (por que ninguém reina para sempre)</p>
        <div className="space-y-1 mb-4">
          {D.corridaArmamentista.map((m, i) => (
            <div key={i} className="flex gap-2 items-baseline text-[11px] flex-wrap">
              <Badge variant="outline" className="text-[9px] border-stone-600 text-slate-400 font-mono shrink-0">{m.era}</Badge>
              <span className="text-slate-200 font-bold">{m.mecanica}</span>
              <span className="text-slate-500">→ resposta: {m.resposta}</span>
            </div>
          ))}
        </div>

        {/* Eras históricas */}
        <p className="text-[10px] uppercase tracking-wider text-slate-500 font-bold mb-1.5">As eras e suas coroas — cada rei caiu por uma razão mecânica</p>
        <div className="space-y-2 mb-4">
          {D.eras.map(e => (
            <div key={e.id} className="rounded-lg border border-stone-700 bg-stone-800/40 p-3">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <Badge className="bg-amber-500/15 text-amber-300 border-amber-500/40 font-mono text-[9px]">{e.periodo}</Badge>
                <p className="text-xs font-black text-slate-100">{e.nome}</p>
              </div>
              <p className="text-[11px] text-emerald-300/90"><b>Reis:</b> {e.reis.join(' · ')}</p>
              {e.porque_caiu !== '—' && <p className="text-[11px] text-red-300/80 mt-0.5"><b>Queda:</b> {e.porque_caiu}</p>}
              <p className="text-[10px] text-slate-400 mt-1 italic">🧠 {e.licao}</p>
            </div>
          ))}
        </div>

        {/* Fukurukumaro */}
        <div className="rounded-lg border border-orange-500/40 bg-orange-500/5 p-3">
          <p className="text-xs font-black text-orange-300 mb-1">🐱 DOUTRINA FUKURUKUMARO (combo infinito)</p>
          <p className="text-[11px] text-slate-300"><b>Quem é:</b> {D.fukurukumaro.quem}</p>
          <p className="text-[11px] text-slate-300 mt-0.5"><b>Regra:</b> {D.fukurukumaro.regra}</p>
          <p className="text-[11px] text-orange-200/90 mt-1">{D.fukurukumaro.doutrina}</p>
          <p className="text-[11px] text-slate-300 mt-1"><b>Composição padrão:</b> {D.fukurukumaro.composicao_padrao}</p>
          <p className="text-[10px] text-slate-400 mt-1 italic">⚙️ {D.fukurukumaro.adaptacao}</p>
        </div>

        {/* Por que ninjas caem */}
        <p className="text-[10px] uppercase tracking-wider text-slate-500 font-bold mt-4 mb-1.5">Anatomia da queda de um ninja</p>
        <ul className="space-y-1">
          {D.porqueNinjasCaem.map((p, i) => (
            <li key={i} className="text-[11px] text-slate-300 flex gap-1.5"><span className="text-red-400">✖</span>{p}</li>
          ))}
        </ul>
      </CardContent>
    </details>
  )
}
