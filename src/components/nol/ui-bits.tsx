'use client'
import { Ninja, Leader, stateShort, statePt, stateKind, GRADE_COLOR, ELEMENT_PT } from '@/lib/nol'
import { Badge } from '@/components/ui/badge'

export function GradeBadge({ grade, className = '' }: { grade: string; className?: string }) {
  return (
    <span
      className={`inline-flex items-center justify-center w-6 h-6 rounded-md text-[10px] font-semibold text-white ring-1 ring-white/10 ${className}`}
      style={{ background: GRADE_COLOR[grade] || GRADE_COLOR.B }}
    >
      {grade}
    </span>
  )
}

export function ElementChip({ element }: { element: string }) {
  const el = ELEMENT_PT[element]
  const colors: Record<string, string> = {
    'Água': 'bg-sky-500/10 text-sky-300 border-sky-400/20',
    'Fogo': 'bg-red-500/10 text-red-300 border-red-400/20',
    'Vento': 'bg-emerald-500/10 text-emerald-300 border-emerald-400/20',
    'Raio': 'bg-yellow-500/10 text-yellow-300 border-yellow-400/20',
    'Terra': 'bg-amber-600/10 text-amber-300 border-amber-500/20',
  }
  return (
    <Badge variant="outline" className={`text-[10px] px-1.5 py-0 font-medium ${colors[element] || 'bg-white/[0.04] text-zinc-300 border-white/10'}`}>
      {el?.name || element}
    </Badge>
  )
}

const KIND_STYLE: Record<string, string> = {
  move: 'bg-emerald-500/10 text-emerald-300 border-emerald-400/25',
  control: 'bg-purple-500/10 text-purple-300 border-purple-400/25',
  dot: 'bg-red-500/10 text-red-300 border-red-400/25',
  debuff: 'bg-white/[0.04] text-zinc-300 border-white/10',
  combo: 'bg-cyan-500/10 text-cyan-300 border-cyan-400/25',
}

export function StateChip({ id, tooltip = true }: { id: string; tooltip?: boolean }) {
  const kind = stateKind(id)
  return (
    <span
      title={tooltip ? statePt(id) : undefined}
      className={`inline-flex items-center px-1.5 py-0.5 rounded border text-[10px] font-medium tracking-wide ${KIND_STYLE[kind] || KIND_STYLE.debuff}`}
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
      {to ? <StateChip id={to} /> : <span className="text-[10px] text-zinc-600">fim</span>}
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
      className={`relative rounded-lg overflow-hidden border border-white/10 transition-transform duration-150 hover:scale-[1.04] focus:outline-none ${onClick ? 'cursor-pointer' : 'cursor-default'} ${className}`}
      style={{ width: size, height: size }}
      title={ninja.namePt}
    >
      <img
        src={ninja.img.avatar}
        alt={ninja.namePt}
        width={size}
        height={size}
        className="w-full h-full object-cover"
        style={{ background: '#18181b' }}
        loading="lazy"
      />
      <span className="absolute top-0 left-0"><GradeBadge grade={ninja.grade} /></span>
      {owned !== undefined && (
        <span
          className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border border-black/60 transition-colors ${owned ? 'bg-emerald-500' : 'bg-zinc-700'}`}
        />
      )}
    </div>
  )
}

export function LeaderFace({ leader, size = 56, onClick, selected }: { leader: Leader; size?: number; onClick?: () => void; selected?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={`relative rounded-lg overflow-hidden border transition-all duration-150 hover:scale-[1.04] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 ${selected
        ? 'border-emerald-400 shadow-[0_0_14px_rgba(16,185,129,0.25)]'
        : 'border-white/10 hover:border-white/25'}`}
      style={{ width: size, height: size }}
      title={leader.namePt}
    >
      <img src={leader.img.avatar} alt={leader.namePt} width={size} height={size} className="w-full h-full object-cover" style={{ background: '#18181b' }} />
      <span className="absolute top-0 left-0"><GradeBadge grade="S" /></span>
    </button>
  )
}

/** Título de seção — hierarquia Cal.com: ícone pequeno neutro, título nítido, sub em cinza. */
export function SectionTitle({ icon, title, sub }: { icon?: React.ReactNode; title: string; sub?: string }) {
  return (
    <div className="flex items-start gap-2.5 mb-4">
      {icon && <span className="mt-0.5 text-zinc-500 [&>svg]:h-4 [&>svg]:w-4">{icon}</span>}
      <div className="min-w-0">
        <h3 className="h-card">{title}</h3>
        {sub && <p className="t-dim mt-0.5">{sub}</p>}
      </div>
    </div>
  )
}
