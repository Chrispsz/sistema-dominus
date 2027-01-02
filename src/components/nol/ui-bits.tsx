'use client'
import Image from 'next/image'
import { ChevronRight } from 'lucide-react'
import { Ninja, Leader, stateShort, statePt, stateKind, GRADE_COLOR, ELEMENT_PT } from '@/lib/nol'
import { Badge } from '@/components/ui/badge'
import { ptSkillName, ptSkillDes } from '@/lib/skillTranslate'

/** v8.1 — CHIP: o único sistema de badge do site (tons no globals.css). */
export function Chip({ tone, className = '', title, children }: {
  tone?: 'base' | 'hot' | 'gold' | 'cool' | 'mind' | 'warn'
  className?: string
  title?: string
  children: React.ReactNode
}) {
  const t = tone && tone !== 'base' ? ` chip-${tone}` : ''
  return <span title={title} className={`chip${t} ${className}`}>{children}</span>
}

/** v8.1 — SUMMARY padrão de <details>: seta que gira + título + rótulo de estado. */
export function SumHead({ label, note, open = 'abrir', className = '' }: {
  label: React.ReactNode
  note?: React.ReactNode
  open?: string
  className?: string
}) {
  return (
    <summary className={`sum ${className}`}>
      <ChevronRight className="chev h-3.5 w-3.5 shrink-0" />
      <span className="text-[13px] font-semibold text-zinc-100 min-w-0">{label}</span>
      {note && <span className="chip min-w-0 truncate">{note}</span>}
      <span className="ml-auto text-[10px] text-zinc-500 whitespace-nowrap group-open:hidden">{open}</span>
    </summary>
  )
}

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

export function ElementChip({ element, className = '' }: { element: string; className?: string }) {
  const el = ELEMENT_PT[element]
  const colors: Record<string, string> = {
    'Água': 'bg-sky-500/10 text-sky-300 border-sky-400/20',
    'Fogo': 'bg-red-500/10 text-red-300 border-red-400/20',
    'Vento': 'bg-emerald-500/10 text-emerald-300 border-emerald-400/20',
    'Raio': 'bg-violet-500/10 text-violet-300 border-violet-400/25',
    'Terra': 'bg-amber-600/10 text-amber-300 border-amber-500/20',
  }
  return (
    <Badge variant="outline" className={`shrink-0 whitespace-nowrap text-[10px] px-1.5 py-0 font-medium ${colors[element] || 'bg-white/[0.04] text-zinc-300 border-white/10'} ${className}`}>
      {el?.name || element}
    </Badge>
  )
}

const KIND_STYLE: Record<string, string> = {
  move: 'bg-orange-500/10 text-orange-300 border-orange-400/25',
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
      <span className="text-orange-400 text-xs">→</span>
      {to ? <StateChip id={to} /> : <span className="text-[10px] text-zinc-600">fim</span>}
    </span>
  )
}

/** `fill` = o tamanho vem do layout (grade/cartão) em vez do número fixo —
 *  no mobile a mesma carta fica menor sem duplicar o <Image>. */
export function NinjaFace({
  ninja, size = 56, onClick, owned, className = '', fill,
}: { ninja: Ninja; size?: number; onClick?: () => void; owned?: boolean; className?: string; fill?: boolean }) {
  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      className={`relative shrink-0 rounded-lg overflow-hidden border border-white/10 transition-transform duration-150 hover:scale-[1.04] focus:outline-none ${onClick ? 'cursor-pointer' : 'cursor-default'} ${fill ? 'w-full aspect-square' : ''} ${className}`}
      style={fill ? undefined : { width: size, height: size }}
      title={ninja.namePt}
    >
      <Image
        src={ninja.img.avatar}
        alt={ninja.namePt}
        width={size}
        height={size}
        className="w-full h-full object-cover"
        style={{ background: '#181830' }}
        loading="lazy"
        onError={e => { (e.currentTarget as HTMLImageElement).src = '/img/avatar-fallback.png' }}
      />
      <span className="absolute top-0 left-0"><GradeBadge grade={ninja.grade} /></span>
      {owned !== undefined && (
        <span
          className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border border-black/60 transition-colors ${owned ? 'bg-orange-500' : 'bg-zinc-700'}`}
        />
      )}
    </div>
  )
}

export function LeaderFace({ leader, size = 56, onClick, selected, fill }: { leader: Leader; size?: number; onClick?: () => void; selected?: boolean; fill?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`relative shrink-0 rounded-lg overflow-hidden border transition-all duration-150 hover:scale-[1.04] focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400/60 ${fill ? 'w-full aspect-square' : ''} ${selected
        ? 'border-orange-400 shadow-[0_0_14px_rgba(224,127,63,0.30)]'
        : 'border-white/10 hover:border-white/25'}`}
      style={fill ? undefined : { width: size, height: size }}
      title={leader.namePt}
    >
      <Image src={leader.img.avatar} alt={leader.namePt} width={size} height={size} className="w-full h-full object-cover" style={{ background: '#181830' }} loading="lazy"
        onError={e => { (e.currentTarget as HTMLImageElement).src = '/img/avatar-fallback.png' }} />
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
        {sub && <p className="t-dim mt-0.5 line-clamp-2">{sub}</p>}
      </div>
    </div>
  )
}

export interface TalentRow {
  key: string
  label: string
  options: { name: string; des?: string }[]
  chosen: number
}

/** v8.3 — TALENTOS DO MAIN na forma do jogo: 5 linhas × 3 ícones (tela 天赋),
 *  o slot escolhido com moldura laranja. `selectable` troca o slot ao tocar.
 *  Ícones oficiais da estação (普攻/追打/被动) + 奥义 recortada do print —
 *  public/img/talents/<leaderId>/<linha><n>.png. Sem emoji: rótulo + ícone. */
export function TalentRows({ leaderId, rows, selectable = false, onPick, compact = false, size = 40 }: {
  leaderId: string
  rows: TalentRow[]
  selectable?: boolean
  onPick?: (key: string, idx: number) => void
  compact?: boolean
  size?: number
}) {
  return (
    <div className="space-y-2">
      {rows.map(row => {
        const chosen = row.options[row.chosen]
        return (
          <div key={row.key} className="grid grid-cols-[72px_auto] sm:grid-cols-[80px_auto_minmax(0,1fr)] items-center gap-x-2.5 gap-y-1 min-w-0">
            <span className="h-overline !text-[10px] leading-tight">{row.label}</span>
            <div className="flex gap-1.5 shrink-0" role={selectable ? 'radiogroup' : undefined} aria-label={row.label}>
              {row.options.map((o, i) => {
                const on = i === row.chosen
                const src = `/img/talents/${leaderId}/${row.key}${i + 1}.png`
                const inner = (
                  <>
                    <span className="absolute inset-0 flex items-center justify-center font-mono text-[10px] text-zinc-500 bg-white/[0.04]">s{i + 1}</span>
                    <Image
                      src={src} alt="" width={size} height={size}
                      className="relative w-full h-full object-cover"
                      onError={e => { (e.currentTarget as HTMLImageElement).style.visibility = 'hidden' }}
                    />
                  </>
                )
                const frame = `relative overflow-hidden rounded-md border-2 transition-all duration-150 ${on
                  ? 'border-orange-400 shadow-[0_0_10px_rgba(224,127,63,0.35)]'
                  : 'border-white/[0.12] opacity-75'} ${selectable ? (on ? '' : 'hover:opacity-100 hover:border-white/30') : ''}`
                const style = { width: size, height: size }
                const title = `${ptSkillName(o.name)}${o.des ? ` — ${ptSkillDes(o.des)}` : ''}`
                return selectable ? (
                  <button key={i} type="button" role="radio" aria-checked={on} title={title}
                    className={`${frame} cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400/60`} style={style}
                    onClick={() => onPick?.(row.key, i)}>
                    {inner}
                  </button>
                ) : (
                  <span key={i} title={title} className={`${frame} inline-block`} style={style}>{inner}</span>
                )
              })}
            </div>
            <div className="col-span-2 sm:col-span-1 min-w-0 pl-[82px] sm:pl-0">
              <p className="text-[11px] text-orange-300 font-semibold truncate" title={ptSkillName(chosen?.name || '')}>
                {chosen?.name ? ptSkillName(chosen.name) : '—'}
              </p>
              {!compact && chosen?.des && (
                <p className="text-[10px] text-zinc-500 leading-snug line-clamp-2 mt-0.5" title={ptSkillDes(chosen.des)}>{ptSkillDes(chosen.des)}</p>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
