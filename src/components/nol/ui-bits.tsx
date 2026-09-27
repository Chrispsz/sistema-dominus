'use client'
import { Ninja, Leader, stateShort, statePt, stateKind, GRADE_COLOR, ELEMENT_PT } from '@/lib/nol'
import { Badge } from '@/components/ui/badge'

export function GradeBadge({ grade, className = '' }: { grade: string; className?: string }) {
  return (
    <span
      className={`inline-flex items-center justify-center w-6 h-6 rounded-md text-[11px] font-black text-white shadow ${className}`}
      style={{ background: GRADE_COLOR[grade] || GRADE_COLOR.B }}
    >
      {grade}
    </span>
  )
}

export function ElementChip({ element }: { element: string }) {
  const el = ELEMENT_PT[element]
  const colors: Record<string, string> = {
    'Água': 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    'Fogo': 'bg-red-500/15 text-red-300 border-red-500/30',
    'Vento': 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    'Raio': 'bg-yellow-500/15 text-yellow-300 border-yellow-500/30',
    'Terra': 'bg-amber-600/15 text-amber-300 border-amber-600/30',
  }
  return (
    <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${colors[element] || 'bg-slate-500/15 text-slate-300 border-slate-500/30'}`}>
      {el?.name || element}
    </Badge>
  )
}

const KIND_STYLE: Record<string, string> = {
  move: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  control: 'bg-purple-500/15 text-purple-300 border-purple-500/40',
  dot: 'bg-red-500/15 text-red-300 border-red-500/40',
  debuff: 'bg-slate-500/15 text-slate-300 border-slate-500/40',
  combo: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40',
}

export function StateChip({ id, tooltip = true }: { id: string; tooltip?: boolean }) {
  const kind = stateKind(id)
  return (
    <span
      title={tooltip ? statePt(id) : undefined}
      className={`inline-flex items-center px-1.5 py-0.5 rounded border text-[10px] font-bold tracking-wide ${KIND_STYLE[kind] || KIND_STYLE.debuff}`}
    >
      {stateShort(id)}
    </span>
  )
}

export function StateFlow({ from, to }: { from: string; to: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <StateChip id={from} />
      <span className="text-emerald-400 text-xs">→</span>
      {to ? <StateChip id={to} /> : <span className="text-[10px] text-slate-500">fim</span>}
    </span>
  )
}

export function NinjaFace({
  ninja, size = 56, onClick, owned, className = '',
}: { ninja: Ninja; size?: number; onClick?: () => void; owned?: boolean; className?: string }) {
  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      className={`relative rounded-lg overflow-hidden border transition-transform hover:scale-105 focus:outline-none ${onClick ? 'cursor-pointer' : 'cursor-default'} ${className}`}
      style={{ width: size, height: size, borderColor: 'rgba(255,255,255,0.12)' }}
      title={ninja.namePt}
    >
      <img
        src={ninja.img.avatar}
        alt={ninja.namePt}
        width={size}
        height={size}
        className="w-full h-full object-cover"
        style={{ background: '#1c1917' }}
        loading="lazy"
      />
      <span className="absolute top-0 left-0"><GradeBadge grade={ninja.grade} /></span>
      {owned !== undefined && (
        <span
          className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border border-black/60 ${owned ? 'bg-emerald-500' : 'bg-slate-700'}`}
        />
      )}
    </div>
  )
}

export function LeaderFace({ leader, size = 56, onClick, selected }: { leader: Leader; size?: number; onClick?: () => void; selected?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={`relative rounded-lg overflow-hidden border-2 transition-all hover:scale-105 ${selected ? 'border-emerald-400 shadow-lg shadow-emerald-500/30' : 'border-white/10'}`}
      style={{ width: size, height: size }}
      title={leader.namePt}
    >
      <img src={leader.img.avatar} alt={leader.namePt} width={size} height={size} className="w-full h-full object-cover" style={{ background: '#1c1917' }} />
      <span className="absolute top-0 left-0"><GradeBadge grade="S" /></span>
    </button>
  )
}

export function SectionTitle({ icon, title, sub }: { icon: string; title: string; sub?: string }) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <span className="text-xl">{icon}</span>
      <div>
        <h3 className="font-bold text-slate-100 leading-tight">{title}</h3>
        {sub && <p className="text-xs text-slate-400">{sub}</p>}
      </div>
    </div>
  )
}
