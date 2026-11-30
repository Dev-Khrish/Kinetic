'use client'

import { useEffect, useRef, useState } from 'react'
import {
  Bluetooth,
  Gamepad2,
  House,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Monitor,
  Moon,
  Music2,
  Pause,
  Play,
  Plus,
  Radio,
  Settings2,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  Wifi,
  X,
} from 'lucide-react'
import { LAYOUTS, slotLabel, useDevice, useMusic, type WidgetId } from './store'
import { ALL_ORDER, CURRENT_ORDER, WIDGETS, type Category } from './registry'
import { Logo } from './ui'
import { cn } from '@/lib/utils'

const ACCENT = '#58d9c2'
const FILTERS: ('All' | Category)[] = ['All', 'Time', 'Info', 'Media', 'Tools', 'System', 'Social']

function getApiCandidates() {
  if (typeof window === 'undefined') return ['']
  if (window.location.hostname === 'appassets.androidplatform.net' || window.location.protocol === 'file:') {
    return ['http://127.0.0.1:3000', 'http://192.168.1.2:3000']
  }
  return ['']
}

function LayoutIcon({ cols, active }: { cols: readonly number[]; active: boolean }) {
  const total = cols.reduce((sum, value) => sum + value, 0)
  return (
    <span className="flex h-4 w-10 gap-1" aria-hidden="true">
      {cols.map((col, index) => (
        <span key={index} className="h-full rounded-[3px]" style={{ flex: col / total, background: active ? ACCENT : 'rgba(255,255,255,.5)' }} />
      ))}
    </span>
  )
}

function StatusToggle({
  label,
  detail,
  icon: Icon,
  active,
  onClick,
}: {
  label: string
  detail: string
  icon: typeof Moon
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'flex min-w-0 items-center gap-3 rounded-2xl border px-3 py-3 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#58d9c2]',
        active ? 'border-[#58d9c2]/35 bg-[#58d9c2]/[0.09]' : 'border-white/[0.07] bg-white/[0.035] hover:bg-white/[0.07]',
      )}
    >
      <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-xl', active ? 'bg-[#58d9c2]/15 text-[#58d9c2]' : 'bg-white/[0.06] text-white/55')}>
        <Icon className="size-[17px]" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-semibold text-white/90">{label}</span>
        <span className="mt-0.5 block truncate text-[11px] text-white/40">{detail}</span>
      </span>
      <span className={cn('relative h-5 w-9 shrink-0 rounded-full transition-colors', active ? 'bg-[#58d9c2]' : 'bg-white/15')} aria-hidden="true">
        <span className={cn('absolute top-0.5 size-4 rounded-full bg-white transition-transform', active ? 'translate-x-[18px]' : 'translate-x-0.5')} />
      </span>
    </button>
  )
}

export function ControlCentre() {
  const device = useDevice()
  const music = useMusic()
  const [filter, setFilter] = useState<'All' | Category>('All')
  const [dragging, setDragging] = useState<WidgetId | null>(null)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const section = device.controlCentreSection
  const layout = LAYOUTS.find((item) => item.id === device.layout) ?? LAYOUTS[0]

  const volumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const syncFullscreen = () => setIsFullscreen(Boolean(document.fullscreenElement))
    syncFullscreen()
    document.addEventListener('fullscreenchange', syncFullscreen)
    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen)
      if (volumeTimerRef.current) clearTimeout(volumeTimerRef.current)
    }
  }, [])

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      // Fullscreen can be unavailable in embedded and kiosk contexts.
    }
  }

  const gallery = [...CURRENT_ORDER, ...ALL_ORDER].filter((id) => filter === 'All' || WIDGETS[id].categories.includes(filter))
  const setMasterVolume = (volume: number) => {
    device.set({ masterVolume: volume })
    if (volumeTimerRef.current) clearTimeout(volumeTimerRef.current)
    volumeTimerRef.current = setTimeout(() => {
      void (async () => {
        for (const base of getApiCandidates()) {
          try {
            const response = await fetch(`${base}/api/mixer/set`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ target: 'master', volume }),
            })
            if (response.ok) break
          } catch {
            // Continue to the next local API candidate on Android kiosks.
          }
        }
      })()
    }, 35)
  }
  const selectWidget = (id: WidgetId) => device.placeWidget(id)

  return (
    <section
      aria-label="Control Centre"
      aria-hidden={!device.controlCentre}
      inert={!device.controlCentre}
      onTouchStart={(event) => {
        const touch = event.touches[0]
        event.currentTarget.dataset.touchStart = String(touch?.clientY ?? 0)
      }}
      onTouchEnd={(event) => {
        const start = Number(event.currentTarget.dataset.touchStart)
        const end = event.changedTouches[0]?.clientY ?? start
        if (start - end > 48) device.closeControlCentre()
        delete event.currentTarget.dataset.touchStart
      }}
      className="absolute inset-0 z-40 flex flex-col overflow-hidden px-7 pb-6 pt-5 text-white transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] @max-[1200px]:px-3 @max-[1200px]:pb-3 @max-[1200px]:pt-4"
      style={{
        background: 'radial-gradient(ellipse at 10% 0%, rgba(53,167,149,.14), transparent 35%), #0b0e13',
        transform: device.controlCentre ? 'translateY(0)' : 'translateY(-102%)',
      }}
    >
      <header className="flex min-h-[58px] shrink-0 items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.035] px-4 @max-[1200px]:min-h-12 @max-[1200px]:gap-2 @max-[1200px]:px-2">
        <div className="flex min-w-0 items-center gap-4 @max-[1200px]:flex-1 @max-[1200px]:gap-2">
          <Logo className="shrink-0 scale-[0.72] origin-left @max-[1200px]:hidden" />
          <div className="hidden whitespace-nowrap text-sm font-semibold text-white/80 @max-[1200px]:block">Control</div>
          <div className="flex rounded-xl bg-black/20 p-1" role="tablist" aria-label="Control Centre sections">
            <button type="button" role="tab" aria-selected={section === 'widgets'} onClick={() => device.set({ controlCentreSection: 'widgets' })} className={cn('flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors', section === 'widgets' ? 'bg-white/[0.11] text-white' : 'text-white/45 hover:text-white/75')}>
              <LayoutGrid className="size-3.5" /> Widgets
            </button>
            <button type="button" role="tab" aria-selected={section === 'settings'} onClick={() => device.set({ controlCentreSection: 'settings' })} className={cn('flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors', section === 'settings' ? 'bg-white/[0.11] text-white' : 'text-white/45 hover:text-white/75')}>
              <Settings2 className="size-3.5" /> Settings
            </button>
          </div>
        </div>
        <nav aria-label="Device actions" className="flex items-center gap-1 @max-[1200px]:hidden">
          <button type="button" onClick={() => { device.set({ homeScreen: true }); device.closeControlCentre() }} className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-white/60 transition-colors hover:bg-white/[0.07] hover:text-white"><House className="size-4" /> Home</button>
          <button type="button" onClick={device.toggleDisplayMode} className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-white/60 transition-colors hover:bg-white/[0.07] hover:text-white"><Monitor className="size-4" /> Ambient display</button>
          <button type="button" onClick={toggleFullscreen} aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'} className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-white/60 transition-colors hover:bg-white/[0.07] hover:text-white">{isFullscreen ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}{isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}</button>
        </nav>
        <div className="hidden shrink-0 items-center @max-[1200px]:flex">
          <button type="button" aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'} onClick={toggleFullscreen} className="flex size-9 items-center justify-center rounded-lg text-white/65 hover:bg-white/10">{isFullscreen ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}</button>
          <button type="button" aria-label="Close Control Centre" onClick={device.closeControlCentre} className="flex size-9 items-center justify-center rounded-lg text-white/65 hover:bg-white/10"><X className="size-4" /></button>
        </div>
      </header>

      {section === 'widgets' ? (
        <div className="mt-5 grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_320px] gap-5 @max-[1200px]:mt-3 @max-[1200px]:grid-cols-1 @max-[1200px]:gap-3 @max-[1200px]:overflow-y-auto @max-[1200px]:overscroll-contain">
          <div className="flex min-h-0 min-w-0 flex-col rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4 @max-[1200px]:min-h-[390px] @max-[1200px]:shrink-0 @max-[1200px]:p-3">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h1 className="text-lg font-semibold tracking-tight">Your workspace</h1>
                <p className="mt-1 text-xs text-white/45">Choose a layout, then fill each panel with the tools you use.</p>
              </div>
              {device.slots[device.activeSlot] ? (
                <button type="button" onClick={() => device.removeSlot(device.activeSlot)} className="shrink-0 rounded-full border border-white/[0.08] bg-black/15 px-3 py-1.5 text-[11px] text-white/55 transition-colors hover:bg-white/[0.07] hover:text-white">Clear selected panel</button>
              ) : (
                <span className="shrink-0 rounded-full border border-white/[0.08] bg-black/15 px-3 py-1.5 text-[11px] text-white/50">{layout.cols.length} {layout.cols.length === 1 ? 'panel' : 'panels'}</span>
              )}
            </div>
            <div className="flex min-w-0 gap-2 overflow-x-auto pb-2" aria-label="Workspace panels">
              {layout.cols.map((_, index) => {
                const widgetId = device.slots[index]
                const widget = widgetId ? WIDGETS[widgetId] : null
                const Icon = widget?.icon ?? Plus
                const active = device.activeSlot === index
                return (
                  <button
                    key={index}
                    type="button"
                    aria-pressed={active}
                    onClick={() => device.set({ activeSlot: index })}
                    onDragOver={(event) => { if (dragging) event.preventDefault() }}
                    onDrop={(event) => {
                      event.preventDefault()
                      const id = event.dataTransfer.getData('application/x-kinetic-widget') as WidgetId
                      if (id && WIDGETS[id]) {
                        device.set({ activeSlot: index })
                        selectWidget(id)
                      }
                      setDragging(null)
                    }}
                    className={cn('group relative flex min-w-[148px] flex-1 flex-col items-start rounded-xl border px-3 py-3 text-left transition-colors @max-[1200px]:min-w-[126px]', active ? 'border-[#58d9c2]/50 bg-[#58d9c2]/[0.08]' : 'border-white/[0.07] bg-black/15 hover:bg-white/[0.05]')}
                  >
                    <span className="flex w-full items-center justify-between gap-2">
                      <span className="flex min-w-0 items-center gap-2">
                        <Icon className="size-4 shrink-0" style={{ color: widget?.color ?? ACCENT }} />
                        <span className="truncate text-xs font-semibold">{widget?.name ?? 'Empty panel'}</span>
                      </span>
                      <span className="shrink-0 text-[10px] text-white/35">{index + 1}</span>
                    </span>
                    <span className="mt-2 text-[10px] text-white/40">{slotLabel(device.layout, index)} · {active ? 'Selected' : 'Tap to select'}</span>
                    {widget && <span className="mt-2 w-full border-t border-white/[0.07] pt-2 text-[10px] text-white/40">Active in this panel</span>}
                  </button>
                )
              })}
            </div>
            <div className="mt-2 flex min-h-0 flex-1 flex-col border-t border-white/[0.07] pt-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold">Widget library</h2>
                  <p className="mt-0.5 text-[11px] text-white/40">Select a widget to place it in panel {device.activeSlot + 1}, or drag it onto a panel.</p>
                </div>
                <div className="flex max-w-full gap-1 overflow-x-auto pb-1" role="group" aria-label="Filter widgets">
                  {FILTERS.map((item) => <button key={item} type="button" aria-pressed={filter === item} onClick={() => setFilter(item)} className={cn('shrink-0 rounded-full px-2.5 py-1.5 text-[10px] font-medium transition-colors', filter === item ? 'bg-[#58d9c2]/15 text-[#71e6d0]' : 'text-white/45 hover:bg-white/[0.06] hover:text-white/75')}>{item}</button>)}
                </div>
              </div>
              <div className="dk-noscroll mt-3 min-h-0 flex-1 overflow-y-auto">
                <div className="grid grid-cols-3 gap-2 @max-[1200px]:grid-cols-2">
                  {gallery.map((id) => {
                    const widget = WIDGETS[id]
                    const Icon = widget.icon
                    const selected = device.slots[device.activeSlot] === id
                    return (
                      <button
                        key={id}
                        type="button"
                        draggable
                        aria-pressed={selected}
                        onDragStart={(event) => { event.dataTransfer.setData('application/x-kinetic-widget', id); event.dataTransfer.effectAllowed = 'move'; setDragging(id) }}
                        onDragEnd={() => setDragging(null)}
                        onClick={() => selectWidget(id)}
                        className={cn('flex min-w-0 items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#58d9c2]', selected ? 'border-[#58d9c2]/35 bg-[#58d9c2]/[0.08]' : 'border-white/[0.06] bg-black/15 hover:border-white/[0.13] hover:bg-white/[0.055]', dragging === id && 'opacity-40')}
                      >
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.055]" style={{ color: widget.color }}><Icon className="size-4" /></span>
                        <span className="min-w-0 flex-1 truncate text-xs font-medium text-white/80">{widget.name}</span>
                        {selected && <span className="size-1.5 shrink-0 rounded-full bg-[#58d9c2]" aria-label="In this panel" />}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>

          <aside aria-label="Quick controls" className="dk-noscroll flex min-h-0 flex-col gap-3 overflow-y-auto @max-[1200px]:overflow-visible">
            <section className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4 @max-[1200px]:p-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] text-white/65"><Music2 className="size-5" /></span>
                  <div className="min-w-0"><h2 className="text-sm font-semibold">Now playing</h2><p className="mt-0.5 truncate text-[11px] text-white/45">{music.track?.title ?? 'Nothing playing'}{music.track?.artist ? ` · ${music.track.artist}` : ''}</p></div>
                </div>
                <span className={cn('size-2 shrink-0 rounded-full', music.playing ? 'bg-[#58d9c2]' : 'bg-white/20')} aria-label={music.playing ? 'Playback active' : 'Playback paused'} />
              </div>
              <div className="mt-3 flex items-center justify-center gap-2">
                <button type="button" aria-label="Previous track" onClick={music.prev} className="flex size-9 items-center justify-center rounded-lg text-white/55 transition-colors hover:bg-white/[0.07] hover:text-white"><SkipBack className="size-4" /></button>
                <button type="button" aria-label={music.playing ? 'Pause playback' : 'Start playback'} onClick={music.toggle} className="flex size-10 items-center justify-center rounded-full bg-[#58d9c2] text-[#08221d] transition-transform active:scale-95">{music.playing ? <Pause className="size-4 fill-current" /> : <Play className="size-4 fill-current" />}</button>
                <button type="button" aria-label="Next track" onClick={music.next} className="flex size-9 items-center justify-center rounded-lg text-white/55 transition-colors hover:bg-white/[0.07] hover:text-white"><SkipForward className="size-4" /></button>
              </div>
            </section>
            <section className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4 @max-[1200px]:p-3">
              <div className="mb-3 flex items-center justify-between"><div><h2 className="text-sm font-semibold">Audio</h2><p className="mt-0.5 text-[11px] text-white/40">Master output level</p></div><span className="text-sm font-semibold tabular-nums text-white/65">{device.masterVolume}%</span></div>
              <div className="flex items-center gap-3"><VolumeX className="size-4 shrink-0 text-white/35" /><input aria-label="Master volume" type="range" min="0" max="100" value={device.masterVolume} onChange={(event) => setMasterVolume(Number(event.target.value))} className="w-full accent-[#58d9c2]" /><Volume2 className="size-4 shrink-0 text-white/60" /></div>
            </section>
            <section className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4 @max-[1200px]:p-3">
              <div className="mb-3"><h2 className="text-sm font-semibold">Device</h2><p className="mt-0.5 text-[11px] text-white/40">Frequently used system controls</p></div>
              <div className="grid grid-cols-1 gap-2">
                <StatusToggle label="Wi-Fi" detail={device.wifi ? 'Home 5G · connected' : 'Disconnected'} icon={Wifi} active={device.wifi} onClick={() => device.set({ wifi: !device.wifi })} />
                <StatusToggle label="Bluetooth" detail={device.bluetooth ? 'On' : 'Off'} icon={Bluetooth} active={device.bluetooth} onClick={() => device.set({ bluetooth: !device.bluetooth })} />
                <StatusToggle label="Night light" detail={device.nightLight ? 'Warm display' : 'Standard display'} icon={Moon} active={device.nightLight} onClick={() => device.set({ nightLight: !device.nightLight })} />
                <StatusToggle label="Game mode" detail={device.gameMode ? 'Performance mode' : 'Balanced mode'} icon={Gamepad2} active={device.gameMode} onClick={() => device.set({ gameMode: !device.gameMode })} />
              </div>
              <button type="button" aria-pressed={device.live} onClick={() => device.set({ live: !device.live })} className="mt-2 flex w-full items-center justify-between rounded-xl border border-white/[0.07] bg-black/15 px-3 py-2.5 text-left transition-colors hover:bg-white/[0.05]"><span className="flex items-center gap-2 text-xs font-medium text-white/75"><Radio className="size-4" style={{ color: device.live ? '#f0807a' : 'rgba(255,255,255,.4)' }} /> Broadcast status</span><span className={cn('rounded-full px-2 py-1 text-[10px] font-semibold', device.live ? 'bg-[#f0807a]/15 text-[#ff9b94]' : 'bg-white/[0.07] text-white/45')}>{device.live ? 'Live' : 'Offline'}</span></button>
            </section>
            <section className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4 @max-[1200px]:p-3">
              <div className="mb-3 flex items-center justify-between"><div><h2 className="text-sm font-semibold">Panel layout</h2><p className="mt-0.5 text-[11px] text-white/40">Choose how your workspace is divided.</p></div><SlidersHorizontal className="size-4 text-white/35" /></div>
              <div className="grid grid-cols-4 gap-2">
                {LAYOUTS.map((item) => <button key={item.id} type="button" aria-label={`Use ${item.id} layout`} aria-pressed={device.layout === item.id} onClick={() => device.setLayout(item.id)} className={cn('flex h-10 items-center justify-center rounded-lg border transition-colors', device.layout === item.id ? 'border-[#58d9c2]/40 bg-[#58d9c2]/[0.1]' : 'border-white/[0.07] bg-black/15 hover:bg-white/[0.05]')}><LayoutIcon cols={item.cols} active={device.layout === item.id} /></button>)}
              </div>
            </section>
          </aside>
        </div>
      ) : (
        <div className="dk-noscroll mt-4 grid min-h-0 flex-1 grid-cols-3 gap-4 overflow-y-auto @max-[1200px]:grid-cols-1 @max-[1200px]:gap-3">
          <section className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-5 @max-[1200px]:p-4">
            <div className="flex items-center gap-3"><span className="flex size-9 items-center justify-center rounded-xl bg-[#58d9c2]/10 text-[#58d9c2]"><Monitor className="size-4" /></span><div><h2 className="text-sm font-semibold">Display</h2><p className="mt-0.5 text-[11px] text-white/40">Screen and ambient appearance</p></div></div>
            <button type="button" aria-pressed={device.displayMode} onClick={device.toggleDisplayMode} className="mt-5 flex w-full items-center justify-between rounded-xl border border-white/[0.07] bg-black/15 px-3 py-3 text-left text-xs"><span>Ambient display</span><span className={cn('rounded-full px-2.5 py-1 text-[10px] font-semibold', device.displayMode ? 'bg-[#58d9c2] text-[#08221d]' : 'bg-white/[0.07] text-white/55')}>{device.displayMode ? 'On' : 'Off'}</span></button>
            <button type="button" aria-pressed={device.nightLight} onClick={() => device.set({ nightLight: !device.nightLight })} className="mt-2 flex w-full items-center justify-between rounded-xl border border-white/[0.07] bg-black/15 px-3 py-3 text-left text-xs"><span>Night light</span><span className={cn('rounded-full px-2.5 py-1 text-[10px] font-semibold', device.nightLight ? 'bg-[#58d9c2] text-[#08221d]' : 'bg-white/[0.07] text-white/55')}>{device.nightLight ? 'On' : 'Off'}</span></button>
            <div className="mt-4"><span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-white/40">Wallpaper</span><div className="mt-2 grid grid-cols-2 gap-2">{(['aurora', 'earth'] as const).map((wallpaper) => <button key={wallpaper} type="button" aria-pressed={device.wallpaper === wallpaper} onClick={() => device.set({ wallpaper })} className={cn('rounded-xl border px-3 py-2.5 text-left text-xs capitalize transition-colors', device.wallpaper === wallpaper ? 'border-[#58d9c2]/40 bg-[#58d9c2]/[0.08] text-[#71e6d0]' : 'border-white/[0.07] bg-black/15 text-white/55')}>{wallpaper}</button>)}</div></div>
          </section>
          <section className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-5 @max-[1200px]:p-4">
            <div className="flex items-center gap-3"><span className="flex size-9 items-center justify-center rounded-xl bg-[#58d9c2]/10 text-[#58d9c2]"><Wifi className="size-4" /></span><div><h2 className="text-sm font-semibold">Connections</h2><p className="mt-0.5 text-[11px] text-white/40">Network and paired devices</p></div></div>
            <div className="mt-5 flex flex-col gap-2"><StatusToggle label="Wi-Fi" detail={device.wifi ? 'Home 5G · connected' : 'Disconnected'} icon={Wifi} active={device.wifi} onClick={() => device.set({ wifi: !device.wifi })} /><StatusToggle label="Bluetooth" detail={device.bluetooth ? 'Enabled' : 'Disabled'} icon={Bluetooth} active={device.bluetooth} onClick={() => device.set({ bluetooth: !device.bluetooth })} /><StatusToggle label="WH-1000XM5" detail={device.headset ? 'Paired audio device' : 'Not connected'} icon={Music2} active={device.headset} onClick={() => device.set({ headset: !device.headset })} /></div>
          </section>
          <section className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-5 @max-[1200px]:p-4">
            <div className="flex items-center gap-3"><span className="flex size-9 items-center justify-center rounded-xl bg-[#58d9c2]/10 text-[#58d9c2]"><Settings2 className="size-4" /></span><div><h2 className="text-sm font-semibold">Preferences</h2><p className="mt-0.5 text-[11px] text-white/40">Sound, locale, and time display</p></div></div>
            <label htmlFor="settings-volume" className="mt-5 flex items-center justify-between text-xs"><span>Master volume</span><span className="text-white/45">{device.masterVolume}%</span></label>
            <input id="settings-volume" type="range" min="0" max="100" value={device.masterVolume} onChange={(event) => setMasterVolume(Number(event.target.value))} className="mt-2 w-full accent-[#58d9c2]" />
            <label htmlFor="settings-location" className="mt-4 block text-[10px] font-semibold uppercase tracking-[0.1em] text-white/40">Weather location</label>
            <input id="settings-location" value={device.location} onChange={(event) => device.set({ location: event.target.value })} placeholder="City name" className="mt-1.5 h-10 w-full rounded-xl border border-white/[0.08] bg-black/15 px-3 text-xs text-white outline-none focus:border-[#58d9c2]/50" />
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div><label htmlFor="settings-timezone" className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-white/40">Timezone</label><select id="settings-timezone" value={device.timezone} onChange={(event) => device.set({ timezone: event.target.value })} className="mt-1.5 h-10 w-full rounded-xl border border-white/[0.08] bg-[#171a20] px-2 text-[11px] text-white/80 outline-none focus:border-[#58d9c2]/50"><option value="auto">Device local</option><option value="Asia/Kolkata">Asia/Kolkata</option><option value="America/New_York">New York</option><option value="America/Los_Angeles">Los Angeles</option><option value="Europe/London">London</option><option value="Europe/Berlin">Berlin</option><option value="Asia/Dubai">Dubai</option><option value="Asia/Tokyo">Tokyo</option><option value="UTC">UTC</option></select></div>
              <fieldset><legend className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-white/40">Time format</legend><div className="mt-1.5 flex h-10 rounded-xl border border-white/[0.08] bg-black/15 p-1">{(['12h', '24h'] as const).map((format) => <button key={format} type="button" aria-pressed={device.timeFormat === format} onClick={() => device.set({ timeFormat: format })} className={cn('flex-1 rounded-lg text-[11px] font-semibold transition-colors', device.timeFormat === format ? 'bg-[#58d9c2] text-[#08221d]' : 'text-white/50 hover:text-white')}>{format}</button>)}</div></fieldset>
            </div>
            <label htmlFor="settings-currency" className="mt-4 block text-[10px] font-semibold uppercase tracking-[0.1em] text-white/40">Crypto currency</label>
            <select id="settings-currency" value={device.cryptoCurrency} onChange={(event) => device.set({ cryptoCurrency: event.target.value as 'usd' | 'inr' | 'eur' | 'gbp' })} className="mt-1.5 h-10 w-full rounded-xl border border-white/[0.08] bg-[#171a20] px-3 text-xs text-white/80 outline-none focus:border-[#58d9c2]/50"><option value="usd">USD ($)</option><option value="inr">INR (₹)</option><option value="eur">EUR (€)</option><option value="gbp">GBP (£)</option></select>
          </section>
        </div>
      )}
    </section>
  )
}
