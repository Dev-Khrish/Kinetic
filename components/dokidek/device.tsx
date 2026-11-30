'use client'

import { Fragment, useEffect, useRef, useState, type PointerEvent } from 'react'
import { LAYOUTS, useDevice } from './store'
import { WIDGETS } from './registry'
import { ControlCentre } from './control-centre'
import { HomeWidget } from './widgets/extras'
import { House, Plus, SlidersHorizontal } from 'lucide-react'

export const SCREEN_W = 2560
export const SCREEN_H = 720

export function Device() {
  const outerRef = useRef<HTMLDivElement>(null)
  const boxRef = useRef<HTMLDivElement>(null)
  const device = useDevice()
  const [compact, setCompact] = useState(false)
  const [viewport, setViewport] = useState({ w: SCREEN_W, h: SCREEN_H, scale: 1 })

  useEffect(() => {
    const query = window.matchMedia('(max-width: 820px), (orientation: portrait)')
    const syncCompact = () => setCompact(query.matches)
    syncCompact()
    query.addEventListener('change', syncCompact)
    return () => query.removeEventListener('change', syncCompact)
  }, [])

  useEffect(() => {
    if (compact) return
    const el = outerRef.current
    if (!el) return
    const updateScale = () => {
      const w = el.clientWidth || window.innerWidth
      const h = el.clientHeight || window.innerHeight
      const aspect = w / Math.max(1, h)
      if (aspect >= 2.3) {
        // Ultra-wide 32:9 display: keep native 2560x720 proportions
        setViewport({ w: SCREEN_W, h: SCREEN_H, scale: Math.min(w / SCREEN_W, h / SCREEN_H) })
      } else {
        // Standard tablet / desktop (e.g. 1280x800 16:10): fill 100% edge-to-edge with natural ~900px height
        const vw = Math.max(1440, Math.round(860 * aspect))
        const vh = Math.round(vw / aspect)
        setViewport({ w: vw, h: vh, scale: w / vw })
      }
    }
    updateScale()
    const observer = new ResizeObserver(updateScale)
    observer.observe(el)
    window.addEventListener('resize', updateScale)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', updateScale)
    }
  }, [compact])

  const layout = LAYOUTS.find((l) => l.id === device.layout)!
  const selectedId = device.slots[device.activeSlot]
  const selectedWidget = selectedId ? WIDGETS[selectedId] : null
  const SelectedWidget = selectedWidget?.component
  const dragStart = useRef<number | null>(null)
  const onHandleDown = (e: PointerEvent<HTMLDivElement>) => {
    if (compact) return
    dragStart.current = e.clientY
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onHandleMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!compact && dragStart.current !== null && e.clientY - dragStart.current > 24 * viewport.scale) {
      dragStart.current = null
      device.openControlCentre()
    }
  }
  const onHandleUp = () => {
    if (!compact && dragStart.current !== null) {
      dragStart.current = null
      device.openControlCentre()
    }
  }

  return (
    <div
      ref={outerRef}
      className={`flex h-dvh w-full items-center justify-center overflow-hidden bg-[#08080b]${compact ? ' fixed inset-0 z-10' : ''}`}
    >
      <div className="relative flex w-full items-center justify-center">
        <div
          ref={boxRef}
          className={`dk-screen relative mx-auto overflow-hidden bg-[#08080b]${compact ? ' h-dvh w-full' : ''}`}
          style={compact ? { height: '100dvh' } : {
            width: viewport.w * viewport.scale,
            height: viewport.h * viewport.scale,
          }}
        >
          <div
            className="@container absolute left-0 top-0 origin-top-left"
            style={compact ? { width: '100%', height: '100%' } : {
              width: viewport.w,
              height: viewport.h,
              transform: `scale(${viewport.scale})`,
            }}
          >
            <div
              className={`absolute inset-0 transition-all duration-500 ${compact ? 'flex flex-col px-[10px] pt-[max(12px,env(safe-area-inset-top))] pb-[max(8px,env(safe-area-inset-bottom))]' : 'px-[16px] py-[12px]'}`}
              style={{
                opacity: device.displayMode ? 0 : 1,
                transform: device.displayMode ? 'scale(0.97)' : 'scale(1)',
                pointerEvents: device.displayMode ? 'none' : 'auto',
              }}
            >
              {compact ? (
                <>
                  <div className="min-h-0 flex-1">
                    {device.homeScreen ? (
                      <div className="size-full dk-widget-enter"><HomeWidget /></div>
                    ) : SelectedWidget ? (
                      <div className="size-full dk-widget-enter"><SelectedWidget /></div>
                    ) : (
                      <button
                        type="button"
                        aria-label={`Choose a widget for slot ${device.activeSlot + 1}`}
                        onClick={() => device.set({ controlCentreSection: 'widgets', controlCentre: true })}
                        className="flex size-full flex-col items-center justify-center gap-[12px] rounded-[24px] border border-dashed border-white/15 bg-white/[0.025] text-white/55"
                      >
                        <Plus className="size-[32px]" />
                        <span className="text-[15px] font-medium">Choose a widget</span>
                      </button>
                    )}
                  </div>
                  <nav aria-label="Device navigation" className="mt-[10px] flex h-[60px] shrink-0 gap-[6px] rounded-[20px] border border-white/[0.11] bg-[#11141a]/95 p-[5px] shadow-[0_12px_35px_rgba(0,0,0,0.35)] backdrop-blur-2xl">
                    <button
                      type="button"
                      aria-label="Home"
                      aria-pressed={device.homeScreen}
                      onClick={() => device.set({ homeScreen: true })}
                      className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-[3px] rounded-[15px] text-[10px] font-semibold transition-colors ${device.homeScreen ? 'bg-[#46d4bb] text-[#071c18]' : 'text-white/60'}`}
                    >
                      <House className="size-[17px]" />
                      <span>Home</span>
                    </button>
                    {layout.cols.map((_, i) => {
                      const widgetId = device.slots[i]
                      const def = widgetId ? WIDGETS[widgetId] : null
                      const Icon = def?.icon ?? Plus
                      const active = !device.homeScreen && device.activeSlot === i
                      return (
                        <button
                          key={`mobile-slot-${i}`}
                          type="button"
                          aria-label={def ? `Show ${def.name}` : `Choose a widget for slot ${i + 1}`}
                          aria-pressed={active}
                          onClick={() => {
                            if (!widgetId) {
                              device.set({ activeSlot: i, homeScreen: false, controlCentreSection: 'widgets', controlCentre: true })
                              return
                            }
                            device.set({ activeSlot: i, homeScreen: false })
                          }}
                          className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-[3px] rounded-[15px] px-[2px] text-[10px] font-semibold transition-colors ${active ? 'bg-white/[0.12] text-[#46d4bb]' : 'text-white/55'}`}
                        >
                          <Icon className="size-[17px] shrink-0" />
                          <span className="max-w-full truncate">{def?.name ?? `Slot ${i + 1}`}</span>
                        </button>
                      )
                    })}
                    <button
                      type="button"
                      aria-label="Open Control Centre"
                      aria-pressed={device.controlCentre}
                      onClick={device.openControlCentre}
                      className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-[3px] rounded-[15px] text-[10px] font-semibold transition-colors ${device.controlCentre ? 'bg-white/[0.12] text-[#46d4bb]' : 'text-white/55'}`}
                    >
                      <SlidersHorizontal className="size-[17px]" />
                      <span>Control</span>
                    </button>
                  </nav>
                </>
              ) : device.homeScreen ? (
                <div className="absolute inset-0 dk-widget-enter">
                  <HomeWidget />
                </div>
              ) : (
                <div className="flex size-full min-w-0 items-stretch gap-[16px]">
                  {layout.cols.map((_, i) => {
                    const widgetId = device.slots[i]
                    const def = widgetId ? WIDGETS[widgetId] : null
                    const Comp = def?.component
                    const weights = device.columnWeights.length === layout.cols.length ? device.columnWeights : [...layout.cols]
                    return (
                      <Fragment key={`${i}-${widgetId ?? 'empty'}`}>
                        <div className="dk-widget-enter min-h-0 min-w-0" style={{ flex: `${weights[i]} 1 0%` }}>
                          {Comp ? <Comp /> : (
                            <button
                              type="button"
                              aria-label={`Add widget to slot ${i + 1}`}
                              onClick={() => {
                                device.set({ activeSlot: i, controlCentreSection: 'widgets', controlCentre: true })
                              }}
                              className="flex size-full flex-col items-center justify-center gap-[14px] rounded-[28px] border border-dashed border-white/15 bg-white/[0.025] text-white/40 transition-all duration-300 hover:border-[#46d4bb]/60 hover:bg-[#46d4bb]/[0.06] hover:text-[#46d4bb] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#46d4bb]"
                            >
                              <Plus className="size-[38px]" />
                              <span className="text-[18px] font-medium">Add a widget</span>
                            </button>
                          )}
                        </div>
                      </Fragment>
                    )
                  })}
                </div>
              )}
            </div>

            <Wallpaper />

            {/* Night light warm filter */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-30 bg-[#ff9b3d]/[0.14] mix-blend-screen transition-opacity duration-500"
              style={{ opacity: device.nightLight ? 1 : 0 }}
            />

            {!compact && (
              <div
                role="button"
                tabIndex={0}
                aria-label="Open Control Centre (swipe down)"
                onPointerDown={onHandleDown}
                onPointerMove={onHandleMove}
                onPointerUp={onHandleUp}
                onPointerCancel={() => { dragStart.current = null }}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && device.openControlCentre()}
                className="absolute left-1/2 top-0 z-20 flex h-[22px] w-[190px] -translate-x-1/2 cursor-grab items-start justify-center touch-none rounded-b-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#46d4bb]"
              >
                <span className="mt-[6px] block h-[6px] w-[130px] rounded-full bg-white/25 transition-colors hover:bg-white/50" />
              </div>
            )}

            <ControlCentre />
          </div>
        </div>
      </div>
    </div>
  )
}

function Wallpaper() {
  const { displayMode, wallpaper, toggleDisplayMode } = useDevice()
  const [toastKey, setToastKey] = useState(0)
  const prev = useRef(displayMode)

  useEffect(() => {
    if (prev.current !== displayMode) {
      prev.current = displayMode
      setToastKey((k) => k + 1)
    }
  }, [displayMode])

  const src = wallpaper === 'aurora' ? '/dk/aurora-backdrop.png' : '/dk/earth.jpg'

  return (
    <>
      <div
        className="absolute inset-0 transition-opacity duration-700"
        style={{ opacity: displayMode ? 1 : 0, pointerEvents: displayMode ? 'auto' : 'none' }}
        onDoubleClick={toggleDisplayMode}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt=""
          className="size-full object-cover"
          style={{ animation: displayMode ? 'dk-kenburns 36s ease-in-out infinite alternate' : undefined }}
          draggable={false}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/30" />
      </div>
      {toastKey > 0 && (
        <div
          key={toastKey}
          className="pointer-events-none absolute left-1/2 top-[300px] z-30 flex -translate-x-1/2 items-center gap-[14px] rounded-full bg-[#0c1426]/70 px-[34px] py-[18px] text-[30px] font-semibold text-white/70 backdrop-blur-md"
          style={{ animation: 'dk-toast 2.6s ease forwards' }}
        >
          Display mode
          <span className="flex gap-[8px] text-[18px] font-medium text-white/40">
            {['Ctrl', 'Alt', 'D'].map((k) => (
              <kbd key={k} className="rounded-[10px] bg-white/10 px-[12px] py-[5px] font-sans">
                {k}
              </kbd>
            ))}
          </span>
        </div>
      )}
    </>
  )
}
