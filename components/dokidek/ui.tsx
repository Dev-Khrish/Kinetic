'use client'

import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type PointerEvent } from 'react'
import { cn } from '@/lib/utils'

export function LogoMark({ className, size = 22 }: { className?: string; size?: number }) {
  return (
    <svg
      viewBox="0 0 36 22"
      height={size}
      width={(size * 36) / 22}
      className={className}
      aria-hidden="true"
    >
      <path d="M3 3h4.5v16H3V3Z" fill="#fff" />
      <path d="M9.5 11 18.5 3h5.5l-9.5 8 9.5 8h-5.5l-9-8Z" fill="#46d4bb" />
      <circle cx="30" cy="11" r="4" fill="#fff" />
    </svg>
  )
}

export function Logo({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center gap-[9px] text-white', className)}>
      <LogoMark size={20} />
      <span className="text-[22px] font-extrabold tracking-[0.08em]">KINETIC</span>
    </div>
  )
}

export function useTick(ms: number) {
  const [tick, setTick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), ms)
    return () => clearInterval(id)
  }, [ms])
  return tick
}

export function Widget({
  children,
  className,
  style,
}: {
  children: ReactNode
  className?: string
  style?: CSSProperties
}) {
  return (
    <section
      style={style}
      className={cn(
        '@container relative h-full min-w-0 overflow-hidden rounded-[24px] border border-white/[0.085] bg-[linear-gradient(145deg,rgba(25,29,36,0.98),rgba(14,17,22,0.99))] text-white shadow-[0_18px_52px_rgba(0,0,0,0.24)] ring-1 ring-inset ring-white/[0.025]',
        className,
      )}
    >
      {children}
    </section>
  )
}

export function WidgetHeader({
  icon,
  label,
  title,
  right,
  dot,
}: {
  icon: ReactNode
  label: string
  title: ReactNode
  right?: ReactNode
  dot?: boolean
}) {
  return (
    <header className="flex items-center gap-[14px]">
      <div className="flex size-[46px] shrink-0 items-center justify-center rounded-[15px] border border-white/[0.07] bg-white/[0.045] text-white/65 [&_svg]:size-[21px]">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-[7px] text-[10px] font-semibold uppercase leading-none tracking-[0.16em] text-white/45">
          {dot && <span className="size-[7px] rounded-full bg-[#58d9c2]" />}
          {label}
        </div>
        <div className="mt-[7px] truncate text-[22px] font-semibold leading-none tracking-[-0.02em]">{title}</div>
      </div>
      {right}
    </header>
  )
}

export function RoundButton({
  children,
  onClick,
  className,
  label,
}: {
  children: ReactNode
  onClick?: () => void
  className?: string
  label: string
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cn(
        'flex size-[52px] shrink-0 items-center justify-center rounded-full bg-white/[0.05] text-white/55 transition-colors active:bg-white/15 [&_svg]:size-[24px]',
        className,
      )}
    >
      {children}
    </button>
  )
}

type Ripple = { id: number; x: number; y: number }

export function Pressable({
  children,
  className,
  style,
  onPress,
  label,
  ...rest
}: {
  children: ReactNode
  className?: string
  style?: CSSProperties
  onPress?: () => void
  label?: string
  'aria-pressed'?: boolean
}) {
  const [ripples, setRipples] = useState<Ripple[]>([])
  const idRef = useRef(0)

  const onDown = (e: PointerEvent<HTMLButtonElement>) => {
    const el = e.currentTarget
    const rect = el.getBoundingClientRect()
    const scale = rect.width / el.offsetWidth || 1
    const id = ++idRef.current
    const x = (e.clientX - rect.left) / scale
    const y = (e.clientY - rect.top) / scale
    setRipples((r) => [...r, { id, x, y }])
    setTimeout(() => setRipples((r) => r.filter((i) => i.id !== id)), 650)
  }

  return (
    <button
      type="button"
      aria-label={label}
      {...rest}
      onPointerDown={onDown}
      onClick={onPress}
      style={style}
      className={cn('relative overflow-hidden text-left transition-transform duration-150 active:scale-[0.97]', className)}
    >
      {children}
      {ripples.map((r) => (
        <span
          key={r.id}
          className="pointer-events-none absolute size-[220px] rounded-full bg-white/30"
          style={{
            left: r.x,
            top: r.y,
            animation: 'dk-ripple 650ms ease-out forwards',
          }}
        />
      ))}
    </button>
  )
}

export function Bars({
  count,
  color,
  height,
  seed = 1,
  active = true,
  interval = 140,
  className,
}: {
  count: number
  color: string
  height: number
  seed?: number
  active?: boolean
  interval?: number
  className?: string
}) {
  const tick = useTick(interval)
  return (
    <div
      className={cn('grid items-end', className)}
      style={{ height, gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
    >
      {Array.from({ length: count }).map((_, i) => {
        const wave = Math.abs(Math.sin(i * 0.7 + tick * 0.55 * seed) * Math.cos(i * 0.31 + tick * 0.21))
        const h = active ? 0.18 + wave * 0.82 : 0.12
        return (
          <span
            key={i}
            className="w-full max-w-[5px] justify-self-center rounded-[2px] transition-[height] duration-150"
            style={{ height: `${Math.round(h * 1000) / 10}%`, background: color }}
          />
        )
      })}
    </div>
  )
}

export function formatTime(total: number) {
  const m = Math.floor(total / 60)
  const s = Math.floor(total % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}
