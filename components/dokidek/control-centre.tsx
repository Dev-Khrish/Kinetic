'use client'

import { Fragment, useEffect, useRef, useState, type PointerEvent } from 'react'
import {
  Bluetooth,
  Gamepad2,
  GripVertical,
  Headphones,
  House,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Settings2,
  MonitorOff,
  Moon,
  Pause,
  Play,
  Plus,
  Radio,
  SkipBack,
  SkipForward,
  Timer,
  Volume2,
  Wifi,
  X,
} from 'lucide-react'
import { LAYOUTS, slotLabel, useDevice, useMusic, type WidgetId } from './store'
import { ALL_ORDER, CURRENT_ORDER, WIDGETS, type Category } from './registry'
import { Logo } from './ui'
import { cn } from '@/lib/utils'

const TEAL = '#46d4bb'
const FILTERS: ('All' | Category)[] = ['All', 'Time', 'Info', 'Media', 'Tools', 'System', 'Social']

function LayoutIcon({ cols, active }: { cols: readonly number[]; active: boolean }) {
  const total = cols.reduce((a, b) => a + b, 0)
  return (
    <span className="flex h-[16px] w-[44px] gap-[3px]">
      {cols.map((c, i) => (
        <span
          key={i}
          className="h-full rounded-[3px]"
          style={{ flex: c / total, background: active ? TEAL : 'rgba(255,255,255,0.8)' }}
        />
      ))}
    </span>
  )
}

export function ControlCentre() {
  const d = useDevice()
  const music = useMusic()
  const [filter, setFilter] = useState<'All' | Category>('All')
  const [draggingWidget, setDraggingWidget] = useState<WidgetId | null>(null)
  const [dropTarget, setDropTarget] = useState<number | null>(null)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const section = d.controlCentreSection
  const layout = LAYOUTS.find((l) => l.id === d.layout)!

  useEffect(() => {
    const sync = () => setIsFullscreen(Boolean(document.fullscreenElement))
    sync()
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [])

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
      } else {
        await document.documentElement.requestFullscreen()
      }
    } catch {
      // ignore fullscreen permission errors
    }
  }

  const matches = (id: (typeof ALL_ORDER)[number]) => filter === 'All' || WIDGETS[id].categories.includes(filter)
  const gallery = [...CURRENT_ORDER, ...ALL_ORDER].filter(matches)

  const volRef = useRef<HTMLDivElement>(null)
  const slotBarRef = useRef<HTMLDivElement>(null)
  const resizeRef = useRef<{ index: number; startX: number; width: number; weights: number[] } | null>(null)
  const dragging = useRef(false)
  const updateSlotWidth = (event: PointerEvent<HTMLElement>) => {
    const resize = resizeRef.current
    if (!resize) return
    const total = resize.weights.reduce((sum, weight) => sum + weight, 0)
    const pairTotal = resize.weights[resize.index] + resize.weights[resize.index + 1]
    const nextLeft = resize.weights[resize.index] + ((event.clientX - resize.startX) / resize.width) * total
    const fraction = nextLeft / pairTotal
    const snapPoints = [0.25, 1 / 3, 0.5, 2 / 3, 0.75]
    const snap = snapPoints.find((point) => Math.abs(point - fraction) < 0.045)
    const left = Math.max(pairTotal * 0.2, Math.min(pairTotal * 0.8, (snap ?? fraction) * pairTotal))
    const weights = [...resize.weights]
    weights[resize.index] = left
    weights[resize.index + 1] = pairTotal - left
    d.set({ columnWeights: weights })
  }
  const panelTouchStart = useRef<number | null>(null)
  const volTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const setVol = (e: PointerEvent<HTMLDivElement>) => {
    const r = volRef.current!.getBoundingClientRect()
    const v = Math.round(Math.min(100, Math.max(0, (1 - (e.clientY - r.top) / r.height) * 100)))
    d.set({ masterVolume: v })
    if (volTimerRef.current) clearTimeout(volTimerRef.current)
    volTimerRef.current = setTimeout(() => {
      const base =
        typeof window !== 'undefined' &&
        (window.location.hostname === 'appassets.androidplatform.net' || window.location.protocol === 'file:')
          ? 'http://192.168.1.2:3000'
          : ''
      void fetch(`${base}/api/mixer/set`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: 'master', volume: v }),
      }).catch(() => {})
    }, 35)
  }

  const widgetCard = (id: (typeof ALL_ORDER)[number]) => {
    const w = WIDGETS[id]
    const Icon = w.icon
    const selected = d.slots[d.activeSlot] === id
    return (
      <button
        key={id}
        type="button"
        draggable
        onDragStart={(event) => {
          event.dataTransfer.setData('application/x-dokidek-widget', id)
          event.dataTransfer.effectAllowed = 'move'
          setDraggingWidget(id)
        }}
        onDragEnd={() => { setDraggingWidget(null); setDropTarget(null) }}
        onClick={() => d.placeWidget(id)}
        className={cn(
          'flex h-[101px] w-[259px] shrink-0 items-center gap-[16px] rounded-[22px] border px-[22px] text-left text-[24px] font-bold transition-all active:bg-white/10 @max-[1200px]:h-[82px] @max-[1200px]:w-full @max-[1200px]:gap-[10px] @max-[1200px]:rounded-[18px] @max-[1200px]:px-[14px] @max-[1200px]:text-[17px]',
          selected ? 'border-[#2aa38d] bg-[#0f2a27]' : 'border-white/[0.06] bg-[#121317]',
          draggingWidget === id && 'scale-[0.96] opacity-40',
        )}
      >
        <span
          className="flex size-[40px] shrink-0 items-center justify-center rounded-[12px] [&_svg]:size-[26px]"
          style={{ color: w.color }}
        >
          <Icon />
        </span>
        {w.name}
      </button>
    )
  }

  const toggle = (
    label: string,
    sub: string | null,
    Icon: React.ComponentType<{ className?: string }>,
    active: boolean,
    onClick: () => void,
    tint?: string,
  ) => (
    <button
      key={label}
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className="flex size-[110px] shrink-0 flex-col items-center justify-center gap-[4px] rounded-[24px] transition-colors active:scale-95"
      style={{
        background: active ? TEAL : '#15161b',
        color: active ? '#07201b' : '#e8e9ec',
      }}
    >
      <Icon className="size-[32px]" />
      <span className="mt-[6px] text-[14px] font-semibold leading-none" style={{ color: tint && !active ? tint : undefined }}>
        {label}
      </span>
      {sub && <span className="text-[11px] leading-none opacity-55">{sub}</span>}
    </button>
  )

  return (
    <div
      onPointerDown={(event) => { panelTouchStart.current = event.clientY }}
      onPointerUp={(event) => {
        if (panelTouchStart.current !== null && panelTouchStart.current - event.clientY > 40) d.closeControlCentre()
        panelTouchStart.current = null
      }}
      className="absolute inset-0 z-40 flex flex-col px-[clamp(18px,3vw,44px)] pb-[24px] pt-[22px] text-white transition-transform duration-[500ms] ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform @max-[1200px]:px-[12px] @max-[1200px]:pb-[max(12px,env(safe-area-inset-bottom))] @max-[1200px]:pt-[max(20px,env(safe-area-inset-top))]"
      style={{
        backgroundColor: '#090c12',
        backgroundImage: 'radial-gradient(ellipse at 12% 0%, rgba(47,130,117,0.14), transparent 35%)',
        transform: d.controlCentre ? 'translateY(0)' : 'translateY(-102%)',
      }}
      aria-hidden={!d.controlCentre}
      inert={!d.controlCentre}
    >
      <button
        type="button"
        aria-label="Close Control Centre (swipe up)"
        onClick={d.closeControlCentre}
        className="absolute left-1/2 top-0 z-10 flex h-[18px] w-[170px] -translate-x-1/2 items-start justify-center rounded-b-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#46d4bb]"
      >
        <span className="mt-[5px] block h-[6px] w-[130px] rounded-full bg-white/45 transition-colors hover:bg-white/80" />
      </button>
      <header className="relative flex h-[54px] items-center justify-between rounded-[18px] border border-white/[0.07] bg-white/[0.035] px-[18px] text-white/65 @max-[1200px]:h-auto @max-[1200px]:min-h-[54px] @max-[1200px]:gap-[6px] @max-[1200px]:px-[10px] @max-[1200px]:py-[6px]">
        <div className="flex items-center gap-[10px] px-[12px] text-[15px] font-semibold @max-[1200px]:min-w-0 @max-[1200px]:flex-1 @max-[1200px]:flex-wrap @max-[1200px]:gap-[6px] @max-[1200px]:px-0 @max-[1200px]:text-[13px]">
          <GripVertical className="size-[18px] rotate-90 text-[#46d4bb]" />
          <span className="whitespace-nowrap">Control Centre</span>
          <div className="ml-[8px] flex rounded-full bg-white/[0.05] p-[3px] @max-[1200px]:ml-0 @max-[1200px]:basis-full @max-[1200px]:justify-center" role="tablist" aria-label="Control Centre sections">
            <button type="button" role="tab" aria-selected={section === 'widgets'} onClick={() => d.set({ controlCentreSection: 'widgets' })} className={cn('rounded-full px-[12px] py-[6px] text-[12px] transition-colors', section === 'widgets' ? 'bg-white/10 text-white' : 'text-white/45')}>Widgets</button>
            <button type="button" role="tab" aria-selected={section === 'settings'} onClick={() => d.set({ controlCentreSection: 'settings' })} className={cn('flex items-center gap-[6px] rounded-full px-[12px] py-[6px] text-[12px] transition-colors', section === 'settings' ? 'bg-white/10 text-white' : 'text-white/45')}><Settings2 className="size-[13px]" /> Settings</button>
          </div>
        </div>
        <Logo className="absolute left-1/2 -translate-x-1/2 scale-[0.78] @max-[1200px]:hidden" />
        <nav aria-label="Device actions" className="flex items-center gap-[6px] @max-[1200px]:hidden">
          <button
            type="button"
            onClick={() => {
              d.set({ homeScreen: true })
              d.closeControlCentre()
            }}
            className="flex items-center gap-[8px] rounded-full px-[14px] py-[9px] text-[14px] font-medium transition-colors hover:bg-white/[0.07]"
          >
            <House className="size-[16px]" /> Home
          </button>
          <button
            type="button"
            aria-current={section === 'widgets' ? 'page' : undefined}
            onClick={() => d.set({ homeScreen: false, controlCentreSection: 'widgets', controlCentre: false })}
            className={cn('flex items-center gap-[8px] rounded-full px-[14px] py-[9px] text-[14px] font-medium transition-colors', section === 'widgets' ? 'bg-white/[0.08] text-[#46d4bb]' : 'hover:bg-white/[0.07]')}
          >
            <LayoutGrid className="size-[16px]" /> Widgets
          </button>
          <button type="button" onClick={d.toggleDisplayMode} className="flex items-center gap-[8px] rounded-full px-[14px] py-[9px] text-[14px] font-medium transition-colors hover:bg-white/[0.07]">
            <MonitorOff className="size-[16px]" /> Display
          </button>
          <button type="button" onClick={toggleFullscreen} aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'} className="flex items-center gap-[8px] rounded-full px-[14px] py-[9px] text-[14px] font-medium transition-colors hover:bg-white/[0.07]">
            {isFullscreen ? <Minimize2 className="size-[16px]" /> : <Maximize2 className="size-[16px]" />}
            {isFullscreen ? 'Exit' : 'Fullscreen'}
          </button>
          <button type="button" onClick={d.closeControlCentre} className="rounded-full px-[12px] py-[8px] text-[12px] font-medium text-white/45 transition-colors hover:bg-white/[0.07] hover:text-white">Close · swipe up</button>
        </nav>
        <div className="hidden items-center gap-[4px] @max-[1200px]:flex">
          <button type="button" aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'} onClick={toggleFullscreen} className="flex size-[36px] shrink-0 items-center justify-center rounded-full text-white/65 hover:bg-white/10">
            {isFullscreen ? <Minimize2 className="size-[17px]" /> : <Maximize2 className="size-[17px]" />}
          </button>
          <button type="button" aria-label="Close Control Centre" onClick={d.closeControlCentre} className="flex size-[36px] shrink-0 items-center justify-center rounded-full text-white/65 hover:bg-white/10"><X className="size-[18px]" /></button>
        </div>
      </header>

      {section === 'widgets' ? (
      <div className="mt-[22px] flex min-h-0 flex-1 gap-[35px] @max-[1200px]:mt-[12px] @max-[1200px]:flex-col @max-[1200px]:gap-[18px] @max-[1200px]:overflow-y-auto @max-[1200px]:overscroll-contain @max-[1200px]:pb-[14px]">
        <div className="flex min-w-0 flex-1 flex-col @max-[1200px]:min-h-[420px] @max-[1200px]:flex-none">
          <div ref={slotBarRef} className="dk-noscroll flex min-w-0 gap-[6px] overflow-x-auto pb-[4px]">
            {layout.cols.map((_, i) => {
              const widgetId = d.slots[i]
              const w = widgetId ? WIDGETS[widgetId] : null
              const Icon = w?.icon ?? Plus
              const active = d.activeSlot === i
              const weights = d.columnWeights.length === layout.cols.length ? d.columnWeights : [...layout.cols]
              return (
                <Fragment key={i}>
                <div
                  role="button"
                  tabIndex={0}
                  draggable={Boolean(widgetId)}
                  onDragStart={(event) => {
                    if (!widgetId) return
                    event.dataTransfer.setData('application/x-dokidek-widget', widgetId)
                    event.dataTransfer.effectAllowed = 'move'
                    setDraggingWidget(widgetId)
                  }}
                  onDragEnd={() => { setDraggingWidget(null); setDropTarget(null) }}
                  onClick={() => d.set({ activeSlot: i })}
                  onKeyDown={(e) => e.key === 'Enter' && d.set({ activeSlot: i })}
                  onDragOver={(event) => {
                    if (!draggingWidget) return
                    event.preventDefault()
                    setDropTarget(i)
                  }}
                  onDragLeave={() => setDropTarget((target) => target === i ? null : target)}
                  onDrop={(event) => {
                    event.preventDefault()
                    const id = event.dataTransfer.getData('application/x-dokidek-widget') as WidgetId
                    if (id && WIDGETS[id]) {
                      d.set({ activeSlot: i })
                      d.placeWidget(id)
                    }
                    setDraggingWidget(null)
                    setDropTarget(null)
                  }}
                  className={cn(
                    'relative flex h-[170px] min-w-0 cursor-pointer flex-col rounded-[24px] border px-[22px] py-[18px] transition-[flex,border-color,background-color,opacity,box-shadow] duration-200 @max-[1200px]:h-[132px] @max-[1200px]:min-w-[240px] @max-[1200px]:px-[14px] @max-[1200px]:py-[12px]',
                    active ? 'border-[#2aa38d] bg-[#0e211f]' : 'border-white/[0.07] bg-[#121317]',
                    draggingWidget && dropTarget !== i && 'opacity-55',
                    dropTarget === i && 'scale-[1.015] border-[#46d4bb] bg-[#0c302a] shadow-[0_0_35px_rgba(70,212,187,0.16)]',
                  )}
                  style={{ flex: `${weights[i]} 1 0%` }}
                >
                  <div className="flex items-center gap-[14px]">
                    <span className="[&_svg]:size-[28px]" style={{ color: w?.color ?? TEAL }}>
                      <Icon />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[24px] font-bold leading-none">{w?.name ?? 'Empty slot'}</div>
                      <div className="mt-[6px] text-[14px] text-white/35">
                        Slot {i + 1} · {slotLabel(d.layout, i)}
                      </div>
                    </div>
                    {w && (
                      <button
                        type="button"
                        aria-label={`Remove ${w.name}`}
                        onClick={(e) => {
                          e.stopPropagation()
                          d.removeSlot(i)
                        }}
                        className="p-[6px] text-white/55"
                      >
                        <X className="size-[18px]" />
                      </button>
                    )}
                  </div>
                  <div className="mt-auto flex items-end justify-between text-[14px]">
                    <span style={{ color: active ? TEAL : 'rgba(255,255,255,0.3)' }}>
                      {w ? (active ? 'Tap or drop a widget here' : 'Tap to select · drag to rearrange') : 'Choose a widget below or drop one here'}
                    </span>
                    {w ? <GripVertical className="size-[18px] rotate-90 text-white/30" /> : <Plus className="size-[18px] text-[#46d4bb]" />}
                  </div>
                </div>
                {i < layout.cols.length - 1 && (
                  <button
                    type="button"
                    role="separator"
                    aria-orientation="vertical"
                    aria-label={`Resize panels ${i + 1} and ${i + 2}`}
                    aria-valuemin={20}
                    aria-valuemax={80}
                    aria-valuenow={Math.round((weights[i] / (weights[i] + weights[i + 1])) * 100)}
                    tabIndex={0}
                    title="Drag to resize · snaps to suggested grids"
                    onPointerDown={(event) => {
                      const rect = slotBarRef.current?.getBoundingClientRect()
                      if (!rect) return
                      event.currentTarget.setPointerCapture(event.pointerId)
                      resizeRef.current = { index: i, startX: event.clientX, width: rect.width, weights: [...weights] }
                    }}
                    onPointerMove={updateSlotWidth}
                    onPointerUp={() => { resizeRef.current = null }}
                    onPointerCancel={() => { resizeRef.current = null }}
                    onKeyDown={(event) => {
                      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
                      event.preventDefault()
                      const next = [...weights]
                      const delta = event.key === 'ArrowRight' ? 0.1 : -0.1
                      const pairTotal = next[i] + next[i + 1]
                      next[i] = Math.max(0.2, Math.min(pairTotal - 0.2, next[i] + delta))
                      next[i + 1] = pairTotal - next[i]
                      d.set({ columnWeights: next })
                    }}
                    className="group flex w-[14px] shrink-0 cursor-col-resize touch-none items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[#46d4bb] @max-[1200px]:hidden"
                  >
                    <span className="h-[54px] w-[3px] rounded-full bg-white/15 transition-colors group-hover:bg-[#46d4bb] group-active:bg-[#46d4bb]" />
                  </button>
                )}
                </Fragment>
              )
            })}
          </div>

          <div className="mt-[14px] flex items-center justify-between @max-[1200px]:flex-col @max-[1200px]:items-stretch @max-[1200px]:gap-[10px]">
            <div className="text-[12px] font-semibold uppercase tracking-[0.16em] text-white/35">
              Widgets <span className="normal-case tracking-normal">· tap one to put it in slot {d.activeSlot + 1}</span>
            </div>
            <div className="dk-noscroll flex max-w-full gap-[8px] overflow-x-auto pb-[2px] @max-[1200px]:gap-[6px]">
              {FILTERS.map((f) => (
                <button
                  key={f}
                  type="button"
                  aria-pressed={filter === f}
                  onClick={() => setFilter(f)}
                  className={cn(
                    'shrink-0 rounded-full border px-[20px] py-[7px] text-[14px] font-semibold transition-colors @max-[1200px]:px-[14px] @max-[1200px]:py-[6px]',
                    filter === f ? 'border-[#2aa38d] bg-[#0f2a27] text-[#46d4bb]' : 'border-white/[0.05] bg-[#15161b] text-white/60',
                  )}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="dk-noscroll mt-[12px] flex min-h-0 flex-1 items-center overflow-x-auto overflow-y-hidden pb-[2px] @max-[1200px]:block @max-[1200px]:min-h-0 @max-[1200px]:flex-none @max-[1200px]:overflow-visible">
            <div className="grid shrink-0 grid-flow-col grid-rows-3 content-center gap-[12px] @max-[1200px]:w-full @max-[1200px]:grid-flow-row @max-[1200px]:grid-cols-2 @max-[1200px]:grid-rows-none @max-[1200px]:content-start @max-[1200px]:gap-[8px]" style={{ gridAutoColumns: '259px' }}>
              {gallery.map(widgetCard)}
            </div>
          </div>
          <div className="mx-auto mt-[8px] h-[4px] w-[120px] rounded-full bg-white/25" />
        </div>

        <div className="flex w-[603px] shrink-0 flex-col @max-[1550px]:w-[585px] @max-[1200px]:w-full">
          <div className="text-[12px] font-semibold uppercase tracking-[0.16em] text-white/35">Layout</div>
          <div className="mt-[10px] grid grid-cols-4 gap-[10px]">
            {LAYOUTS.map((l) => (
              <button
                key={l.id}
                type="button"
                aria-label={`Layout ${l.id}`}
                aria-pressed={d.layout === l.id}
                onClick={() => d.setLayout(l.id)}
                className={cn(
                  'flex h-[54px] w-full items-center justify-center rounded-[16px] border transition-colors',
                  d.layout === l.id ? 'border-[#2aa38d] bg-[#0f2a27]' : 'border-white/[0.05] bg-[#15161b]',
                )}
              >
                <LayoutIcon cols={l.cols} active={d.layout === l.id} />
              </button>
            ))}
          </div>

          <div className="mt-[18px] text-[12px] font-semibold uppercase tracking-[0.16em] text-white/35">System</div>
          <div className="mt-[10px] flex min-h-0 flex-1 gap-[18px] @max-[1200px]:gap-[8px]">
            <div className="flex min-w-0 flex-1 flex-col gap-[22px] @max-[1200px]:gap-[12px]">
              <div className="flex h-[72px] items-center rounded-[20px] bg-[#15161b] pl-[20px] pr-[14px]">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[22px] font-bold leading-none">{music.track?.title ?? 'Nothing playing'}</div>
                  <div className="mt-[6px] truncate text-[13px] uppercase text-white/35">{music.track?.artist ?? 'Spotify idle'}</div>
                </div>
                <button type="button" aria-label="Previous track" onClick={music.prev} className="p-[10px] text-white/70">
                  <SkipBack className="size-[22px]" />
                </button>
                <button
                  type="button"
                  aria-label={music.playing ? 'Pause' : 'Play'}
                  onClick={music.toggle}
                  className="mx-[6px] flex size-[52px] items-center justify-center rounded-full bg-white/85 text-black"
                >
                  {music.playing ? <Pause className="size-[22px] fill-current" /> : <Play className="size-[22px] fill-current" />}
                </button>
                <button type="button" aria-label="Next track" onClick={music.next} className="p-[10px] text-white/70">
                  <SkipForward className="size-[22px]" />
                </button>
              </div>
              <div className="flex gap-[14px] @max-[1200px]:flex-wrap @max-[1200px]:gap-[8px]">
                {toggle('Night light', null, Moon, d.nightLight, () => d.set({ nightLight: !d.nightLight }))}
                {toggle('Bluetooth', 'WH-1000XM5', Bluetooth, d.bluetooth, () => d.set({ bluetooth: !d.bluetooth }))}
                {toggle('Wi-Fi', 'Home 5G', Wifi, d.wifi, () => d.set({ wifi: !d.wifi }))}
                {toggle('WH-1000XM5', null, Headphones, d.headset, () => d.set({ headset: !d.headset }))}
              </div>
              <div className="-mt-[8px] flex gap-[14px] @max-[1200px]:mt-0 @max-[1200px]:flex-wrap @max-[1200px]:gap-[8px]">
                {toggle('Go live', null, Radio, d.live, () => d.set({ live: !d.live }), '#f0504f')}
                {toggle('Game mode', null, Gamepad2, d.gameMode, () => d.set({ gameMode: !d.gameMode }))}
                <button
                  type="button"
                  onClick={() => {
                    d.placeWidget('focus')
                    d.set({ homeScreen: false })
                    d.closeControlCentre()
                  }}
                  className="flex size-[110px] shrink-0 flex-col items-center justify-center gap-[10px] rounded-[24px] bg-[#15161b] text-white/75 transition-colors hover:bg-white/[0.08] active:scale-95"
                >
                  <Timer className="size-[30px] text-[#46d4bb]" />
                  <span className="text-[14px] font-semibold">Quick Focus</span>
                </button>
              </div>
            </div>

            <div
              ref={volRef}
              role="slider"
              aria-label="Master volume"
              aria-orientation="vertical"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={d.masterVolume}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'ArrowUp') d.set({ masterVolume: Math.min(100, d.masterVolume + 3) })
                if (e.key === 'ArrowDown') d.set({ masterVolume: Math.max(0, d.masterVolume - 3) })
              }}
              onPointerDown={(e) => {
                dragging.current = true
                e.currentTarget.setPointerCapture(e.pointerId)
                setVol(e)
              }}
              onPointerMove={(e) => dragging.current && setVol(e)}
              onPointerUp={() => (dragging.current = false)}
              className="relative mt-[0px] h-full max-h-[402px] w-[80px] shrink-0 cursor-pointer touch-none overflow-hidden rounded-[30px] bg-[#15161b] @max-[1200px]:h-[220px] @max-[1200px]:w-[56px] @max-[1200px]:rounded-[22px]"
            >
              <div
                className="absolute inset-x-0 bottom-0 bg-gradient-to-b from-[#e7eaee] to-[#c9ced4]"
                style={{ height: `${d.masterVolume}%` }}
              >
                <span className="absolute left-1/2 top-[-6px] size-[66px] -translate-x-1/2 rounded-full bg-gradient-to-b from-[#9aa0a8] to-[#d0d4d9]" />
              </div>
              <Volume2 className="pointer-events-none absolute bottom-[22px] left-1/2 size-[28px] -translate-x-1/2 text-[#2b2e34]" />
            </div>
          </div>
        </div>
      </div>
      ) : (
        <section aria-label="Device settings" className="dk-noscroll mt-[14px] grid min-h-0 flex-1 grid-cols-3 gap-[18px] overflow-y-auto @max-[1200px]:grid-cols-1 @max-[1200px]:gap-[12px]">
          <div className="rounded-[24px] border border-white/[0.07] bg-[#121317] p-[24px] @max-[1200px]:p-[16px]">
            <div className="flex items-center gap-[12px] text-[19px] font-bold"><MonitorOff className="size-[20px] text-[#46d4bb]" /> Display</div>
            <p className="mt-[8px] text-[13px] text-white/40">Screen and ambient display preferences</p>
            <button type="button" onClick={d.toggleDisplayMode} className="mt-[24px] flex w-full items-center justify-between rounded-[16px] bg-white/[0.05] px-[16px] py-[14px] text-left text-[14px]">
              Ambient display <span className={cn('rounded-full px-[10px] py-[5px] text-[11px]', d.displayMode ? 'bg-[#46d4bb] text-[#07201b]' : 'bg-white/10 text-white/55')}>{d.displayMode ? 'On' : 'Off'}</span>
            </button>
            <button type="button" onClick={() => d.set({ nightLight: !d.nightLight })} className="mt-[10px] flex w-full items-center justify-between rounded-[16px] bg-white/[0.05] px-[16px] py-[14px] text-left text-[14px]">Night light <span className={cn('rounded-full px-[10px] py-[5px] text-[11px]', d.nightLight ? 'bg-[#46d4bb] text-[#07201b]' : 'bg-white/10 text-white/55')}>{d.nightLight ? 'On' : 'Off'}</span></button>
            <button type="button" onClick={() => d.set({ wallpaper: d.wallpaper === 'aurora' ? 'earth' : 'aurora' })} className="mt-[10px] flex w-full items-center justify-between rounded-[16px] bg-white/[0.05] px-[16px] py-[14px] text-left text-[14px]">Wallpaper <span className="rounded-full bg-white/10 px-[10px] py-[5px] text-[11px] capitalize text-white/75">{d.wallpaper}</span></button>
          </div>
          <div className="rounded-[24px] border border-white/[0.07] bg-[#121317] p-[24px] @max-[1200px]:p-[16px]">
            <div className="flex items-center gap-[12px] text-[19px] font-bold"><Wifi className="size-[20px] text-[#46d4bb]" /> Connectivity</div>
            <p className="mt-[8px] text-[13px] text-white/40">Manage connected devices and network</p>
            <button type="button" aria-pressed={d.wifi} onClick={() => d.set({ wifi: !d.wifi })} className="mt-[24px] flex w-full items-center justify-between rounded-[16px] bg-white/[0.05] px-[16px] py-[14px] text-left text-[14px]">Wi-Fi <span className={cn('rounded-full px-[10px] py-[5px] text-[11px]', d.wifi ? 'bg-[#46d4bb] text-[#07201b]' : 'bg-white/10 text-white/55')}>{d.wifi ? 'Home 5G' : 'Off'}</span></button>
            <button type="button" aria-pressed={d.bluetooth} onClick={() => d.set({ bluetooth: !d.bluetooth })} className="mt-[10px] flex w-full items-center justify-between rounded-[16px] bg-white/[0.05] px-[16px] py-[14px] text-left text-[14px]">Bluetooth <span className={cn('rounded-full px-[10px] py-[5px] text-[11px]', d.bluetooth ? 'bg-[#46d4bb] text-[#07201b]' : 'bg-white/10 text-white/55')}>{d.bluetooth ? 'Connected' : 'Off'}</span></button>
            <button type="button" aria-pressed={d.headset} onClick={() => d.set({ headset: !d.headset })} className="mt-[10px] flex w-full items-center justify-between rounded-[16px] bg-white/[0.05] px-[16px] py-[14px] text-left text-[14px]">WH-1000XM5 <span className={cn('rounded-full px-[10px] py-[5px] text-[11px]', d.headset ? 'bg-[#46d4bb] text-[#07201b]' : 'bg-white/10 text-white/55')}>{d.headset ? 'Connected' : 'Disconnected'}</span></button>
          </div>
          <div className="rounded-[24px] border border-white/[0.07] bg-[#121317] p-[24px] @max-[1200px]:p-[16px]">
            <div className="flex items-center gap-[12px] text-[19px] font-bold"><Volume2 className="size-[20px] text-[#46d4bb]" /> Sound &amp; region</div>
            <p className="mt-[8px] text-[13px] text-white/40">Volume, weather place, timezone &amp; crypto currency</p>
            <label htmlFor="settings-volume" className="mt-[18px] flex items-center justify-between text-[14px]">Master volume <span className="text-white/45">{d.masterVolume}%</span></label>
            <input id="settings-volume" type="range" min="0" max="100" value={d.masterVolume} onChange={(event) => d.set({ masterVolume: Number(event.target.value) })} className="mt-[10px] w-full accent-[#46d4bb]" />
            <button type="button" aria-pressed={d.gameMode} onClick={() => d.set({ gameMode: !d.gameMode })} className="mt-[12px] flex w-full items-center justify-between rounded-[14px] bg-white/[0.05] px-[14px] py-[11px] text-left text-[14px]">Game mode <span className={cn('rounded-full px-[10px] py-[4px] text-[11px]', d.gameMode ? 'bg-[#46d4bb] text-[#07201b]' : 'bg-white/10 text-white/55')}>{d.gameMode ? 'On' : 'Off'}</span></button>
            <div className="mt-[12px] grid grid-cols-2 gap-[8px]">
              <div>
                <label htmlFor="settings-location" className="block text-[11px] uppercase tracking-[0.12em] text-white/40">Weather place</label>
                <input
                  id="settings-location"
                  value={d.location}
                  onChange={(e) => d.set({ location: e.target.value })}
                  placeholder="City name"
                  className="mt-[5px] h-[38px] w-full rounded-[12px] border border-white/10 bg-white/[0.05] px-[12px] text-[13px] text-white outline-none focus:border-[#46d4bb]"
                />
              </div>
              <div>
                <label htmlFor="settings-currency" className="block text-[11px] uppercase tracking-[0.12em] text-white/40">Crypto currency</label>
                <select
                  id="settings-currency"
                  value={d.cryptoCurrency}
                  onChange={(e) => d.set({ cryptoCurrency: e.target.value as 'usd' | 'inr' | 'eur' | 'gbp' })}
                  className="mt-[5px] h-[38px] w-full rounded-[12px] border border-white/10 bg-[#1b1c22] px-[10px] text-[13px] text-white outline-none focus:border-[#46d4bb]"
                >
                  <option value="usd">USD ($)</option>
                  <option value="inr">INR (₹)</option>
                  <option value="eur">EUR (€)</option>
                  <option value="gbp">GBP (£)</option>
                </select>
              </div>
            </div>
            <div className="mt-[10px] grid grid-cols-2 gap-[8px]">
              <div>
                <label htmlFor="settings-timezone" className="block text-[11px] uppercase tracking-[0.12em] text-white/40">Timezone</label>
                <select
                  id="settings-timezone"
                  value={d.timezone}
                  onChange={(e) => d.set({ timezone: e.target.value })}
                  className="mt-[5px] h-[38px] w-full rounded-[12px] border border-white/10 bg-[#1b1c22] px-[10px] text-[13px] text-white outline-none focus:border-[#46d4bb]"
                >
                  <option value="auto">Auto (Device local)</option>
                  <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                  <option value="America/New_York">America/New_York (EST)</option>
                  <option value="America/Los_Angeles">America/Los_Angeles (PST)</option>
                  <option value="Europe/London">Europe/London (GMT)</option>
                  <option value="Europe/Berlin">Europe/Berlin (CET)</option>
                  <option value="Asia/Dubai">Asia/Dubai (GST)</option>
                  <option value="Asia/Tokyo">Asia/Tokyo (JST)</option>
                  <option value="UTC">UTC</option>
                </select>
              </div>
              <div>
                <span className="block text-[11px] uppercase tracking-[0.12em] text-white/40">Time format</span>
                <div className="mt-[5px] flex h-[38px] rounded-[12px] border border-white/10 bg-[#1b1c22] p-[3px]">
                  {(['12h', '24h'] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      aria-pressed={d.timeFormat === fmt}
                      onClick={() => d.set({ timeFormat: fmt })}
                      className={cn(
                        'flex-1 rounded-[9px] text-[12px] font-semibold uppercase transition-colors',
                        d.timeFormat === fmt ? 'bg-[#46d4bb] text-[#07201b]' : 'text-white/55 hover:text-white',
                      )}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
