'use client'

import { useEffect, useRef, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  GripVertical,
  Layers,
  LayoutGrid,
  Mic,
  MicOff,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Sun,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { Pressable, RoundButton, Widget, WidgetHeader } from '../ui'
import { useDevice, useMusic } from '../store'
import { cn } from '@/lib/utils'
import {
  createDefaultDeckConfig,
  DECK_ICONS,
  GRID_SLOTS,
  loadDeckConfig,
  makeSlotId,
  saveDeckConfig,
  type DeckConfig,
  type DeckSlot,
} from './deck-config'
import { DeckSlotModal } from './deck-editor'

type PicoGesture = {
  label: string
  count: number
  icon: string
}

type PicoKey = {
  number: number
  title: string
  gestures: PicoGesture[]
}

type PicoLayout = {
  version: number
  columns: number
  rows: number
  profile: { id: string; name: string }
  page: { id: string; name: string }
  keys: PicoKey[]
}

function getApiCandidates(): string[] {
  if (typeof window === 'undefined') return ['']
  if (window.location.hostname === 'appassets.androidplatform.net' || window.location.protocol === 'file:') {
    return ['http://127.0.0.1:3000', 'http://192.168.1.2:3000']
  }
  return ['']
}

const GESTURE_TAGS = ['1×', '2×', 'Hold']
const GESTURE_COLORS: readonly string[] = ['#46d4bb', '#4d8bff', '#f2b53a']
type GestureKind = 'single' | 'double' | 'hold'

function playGestureCue(kind: GestureKind) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const tone = (freq: number, start: number, dur: number) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = freq
      gain.gain.setValueAtTime(0.001, start)
      gain.gain.exponentialRampToValueAtTime(0.08, start + 0.008)
      gain.gain.exponentialRampToValueAtTime(0.001, start + dur)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(start)
      osc.stop(start + dur + 0.01)
    }
    const now = ctx.currentTime
    if (kind === 'single') tone(720, now, 0.075)
    else if (kind === 'double') {
      tone(640, now, 0.065)
      tone(810, now + 0.09, 0.07)
    } else {
      tone(460, now, 0.145)
    }
    setTimeout(() => void ctx.close(), 400)
  } catch {}
}

type DragState = {
  fromIndex: number
  startX: number
  startY: number
  curX: number
  curY: number
  dragging: boolean
  overIndex: number | null
  slot: DeckSlot
}

export function DeckWidget() {
  const device = useDevice()
  const music = useMusic()
  const [config, setConfig] = useState<DeckConfig>(() => createDefaultDeckConfig())
  const [profileIndex, setProfileIndex] = useState(0) // 0 = PicoDeck, 1+ = config.profiles[profileIndex - 1]
  const [page, setPage] = useState(0)
  const [pico, setPico] = useState<PicoLayout | null>(null)
  const [activeGame, setActiveGame] = useState<string | null>(null)
  const [pcMuted, setPcMuted] = useState(false)
  const [discordMuted, setDiscordMuted] = useState(false)
  const [customActive, setCustomActive] = useState<Record<string, boolean>>({})
  const [flash, setFlash] = useState<string | null>(null)
  const [picoFeedback, setPicoFeedback] = useState<{ key: number; kind: GestureKind; seq: number } | null>(null)
  const [pressedKeys, setPressedKeys] = useState<number[]>([])
  const [holdingKey, setHoldingKey] = useState<number | null>(null)
  const [editing, setEditing] = useState(false)
  const [modalSlotIndex, setModalSlotIndex] = useState<number | null>(null)
  const [addingProfile, setAddingProfile] = useState(false)
  const [newProfileName, setNewProfileName] = useState('')
  const [brightness, setBrightness] = useState(1)
  const [dragState, setDragState] = useState<DragState | null>(null)

  const slotRefs = useRef<(HTMLDivElement | null)[]>([])
  const dragRef = useRef<DragState | null>(null)
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const tapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastTapRef = useRef<{ key: number; time: number } | null>(null)
  const holdTriggeredRef = useRef(false)

  useEffect(() => {
    setConfig(loadDeckConfig())
  }, [])

  const updateConfig = (updater: (prev: DeckConfig) => DeckConfig) => {
    setConfig((prev) => {
      const next = updater(prev)
      saveDeckConfig(next)
      return next
    })
  }

  const totalProfiles = 1 + config.profiles.length
  const safeProfileIndex = profileIndex < totalProfiles ? profileIndex : 0
  const isPico = safeProfileIndex === 0
  const activeProfile = !isPico ? config.profiles[safeProfileIndex - 1] : null
  const safePageIndex = activeProfile ? Math.min(page, Math.max(0, activeProfile.pages.length - 1)) : 0
  const activePage = activeProfile ? activeProfile.pages[safePageIndex] : null

  const updateCurrentPageSlots = (updater: (slots: (DeckSlot | null)[]) => (DeckSlot | null)[]) => {
    if (!activeProfile || !activePage) return
    updateConfig((prev) => ({
      ...prev,
      profiles: prev.profiles.map((prof) =>
        prof.id !== activeProfile.id
          ? prof
          : {
              ...prof,
              pages: prof.pages.map((pg, idx) =>
                idx !== safePageIndex ? pg : { ...pg, slots: updater([...pg.slots]) },
              ),
            },
      ),
    }))
  }

  // Pointer drag-and-drop listeners (active only while dragging/pressing in edit mode)
  useEffect(() => {
    if (!dragState) return

    const findSlotAtPoint = (x: number, y: number): number | null => {
      for (let i = 0; i < GRID_SLOTS; i++) {
        const el = slotRefs.current[i]
        if (!el) continue
        const r = el.getBoundingClientRect()
        if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) {
          return i
        }
      }
      return null
    }

    const onMove = (e: PointerEvent) => {
      const curr = dragRef.current
      if (!curr) return
      const dx = e.clientX - curr.startX
      const dy = e.clientY - curr.startY
      const started = curr.dragging || Math.hypot(dx, dy) > 8
      const overIndex = started ? findSlotAtPoint(e.clientX, e.clientY) : curr.overIndex
      const next: DragState = {
        ...curr,
        curX: e.clientX,
        curY: e.clientY,
        dragging: started,
        overIndex,
      }
      dragRef.current = next
      setDragState(next)
    }

    const onUp = () => {
      const curr = dragRef.current
      dragRef.current = null
      setDragState(null)
      if (!curr) return
      if (curr.dragging) {
        if (curr.overIndex !== null && curr.overIndex !== curr.fromIndex) {
          const from = curr.fromIndex
          const to = curr.overIndex
          updateCurrentPageSlots((slots) => {
            const tmp = slots[to]
            slots[to] = slots[from]
            slots[from] = tmp
            return slots
          })
        }
      } else {
        setModalSlotIndex(curr.fromIndex)
      }
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Boolean(dragState), activeProfile?.id, safePageIndex])

  const triggerPicoFeedback = (keyNum: number, kind: GestureKind) => {
    setPicoFeedback((prev) => ({ key: keyNum, kind, seq: (prev?.seq ?? 0) + 1 }))
    playGestureCue(kind)
    if (kind !== 'hold') {
      setTimeout(() => {
        setPicoFeedback((curr) => (curr && curr.key === keyNum && curr.kind === kind ? null : curr))
      }, 620)
    }
  }

  useEffect(() => {
    if (!isPico) return
    let cancelled = false
    let es: EventSource | null = null
    const poll = async () => {
      for (const base of getApiCandidates()) {
        try {
          const res = await fetch(`${base}/api/picodeck`, {
            cache: 'no-store',
            signal: AbortSignal.timeout(4000),
          })
          if (!res.ok) continue
          const data = await res.json()
          if (!cancelled && data?.available && data.layout) {
            setPico(data.layout)
          } else if (!cancelled && data?.available === false) {
            setPico(null)
          }
          if (!es && !cancelled) {
            es = new EventSource(`${base}/api/picodeck/stream`)
            es.onmessage = (event) => {
              try {
                const ev = JSON.parse(event.data)
                if (typeof ev?.key !== 'number') return
                if (ev.kind === 'down') {
                  setPressedKeys((prev) => (prev.includes(ev.key) ? prev : [...prev, ev.key]))
                } else if (ev.kind === 'up') {
                  setPressedKeys((prev) => prev.filter((k) => k !== ev.key))
                  setPicoFeedback((curr) => (curr && curr.key === ev.key && curr.kind === 'hold' ? null : curr))
                } else if (ev.kind === 'single' || ev.kind === 'double' || ev.kind === 'hold') {
                  triggerPicoFeedback(ev.key, ev.kind)
                }
              } catch {}
            }
          }
          return
        } catch {}
      }
    }
    void poll()
    const id = setInterval(() => void poll(), 1500)
    return () => {
      cancelled = true
      clearInterval(id)
      es?.close()
    }
  }, [isPico])

  const pressSlot = (slot: Extract<DeckSlot, { kind: 'action' }>) => {
    setFlash(slot.id)
    setTimeout(() => setFlash((f) => (f === slot.id ? null : f)), 500)
    switch (slot.action) {
      case 'live':
        device.set({ live: !device.live })
        break
      case 'record':
        device.set({ recording: !device.recording })
        break
      case 'obs_scene':
        if (slot.payload) device.set({ obsScene: slot.payload })
        break
      case 'music_toggle':
        music.toggle()
        break
      case 'music_prev':
        music.prev()
        break
      case 'music_next':
        music.next()
        break
      case 'mic_toggle':
        device.set({ micMuted: !device.micMuted })
        break
      case 'pc_mute':
        setPcMuted((v) => !v)
        break
      case 'discord_mute':
        setDiscordMuted((v) => !v)
        break
      case 'night_light':
        device.set({ nightLight: !device.nightLight })
        break
      case 'game_mode':
        device.set({ gameMode: !device.gameMode })
        break
      case 'display_mode':
        device.toggleDisplayMode()
        break
      case 'open_url':
        if (slot.payload) window.open(slot.payload, '_blank', 'noopener,noreferrer')
        break
      case 'custom':
        setCustomActive((prev) => ({ ...prev, [slot.id]: !prev[slot.id] }))
        break
    }
  }

  const slotView = (slot: Extract<DeckSlot, { kind: 'action' }>) => {
    let label = slot.label
    let Icon = DECK_ICONS[slot.iconName] || Sparkles
    let active = false

    switch (slot.action) {
      case 'live':
        active = device.live
        break
      case 'record':
        active = device.recording
        break
      case 'obs_scene':
        active = Boolean(slot.payload && device.obsScene === slot.payload)
        break
      case 'music_toggle':
        Icon = music.playing ? Pause : Play
        if (slot.label === 'Play' || slot.label === 'Pause') label = music.playing ? 'Pause' : 'Play'
        active = music.playing
        break
      case 'mic_toggle':
        active = device.micMuted
        Icon = device.micMuted ? MicOff : Mic
        break
      case 'pc_mute':
        active = pcMuted
        Icon = pcMuted ? VolumeX : Volume2
        break
      case 'discord_mute':
        active = discordMuted
        break
      case 'night_light':
        active = device.nightLight
        break
      case 'game_mode':
        active = device.gameMode
        break
      case 'display_mode':
        active = device.displayMode
        break
      case 'custom':
        active = Boolean(customActive[slot.id])
        break
    }

    return { label, Icon, active }
  }

  const addPage = () => {
    if (!activeProfile) return
    updateConfig((prev) => ({
      ...prev,
      profiles: prev.profiles.map((prof) =>
        prof.id !== activeProfile.id
          ? prof
          : {
              ...prof,
              pages: [
                ...prof.pages,
                {
                  id: makeSlotId('page'),
                  name: `Page ${prof.pages.length + 1}`,
                  slots: Array.from({ length: GRID_SLOTS }, () => null),
                },
              ],
            },
      ),
    }))
    setPage(activeProfile.pages.length)
  }

  const deleteCurrentPage = () => {
    if (!activeProfile || activeProfile.pages.length <= 1) return
    updateConfig((prev) => ({
      ...prev,
      profiles: prev.profiles.map((prof) =>
        prof.id !== activeProfile.id
          ? prof
          : { ...prof, pages: prof.pages.filter((_, idx) => idx !== safePageIndex) },
      ),
    }))
    setPage((p) => Math.max(0, p - 1))
  }

  const createProfile = () => {
    const name = newProfileName.trim()
    if (!name) return
    const newId = makeSlotId('prof')
    updateConfig((prev) => ({
      ...prev,
      profiles: [
        ...prev.profiles,
        {
          id: newId,
          name,
          pages: [
            {
              id: makeSlotId('page'),
              name: 'Page 1',
              slots: Array.from({ length: GRID_SLOTS }, () => null),
            },
          ],
        },
      ],
    }))
    setProfileIndex(1 + config.profiles.length)
    setPage(0)
    setNewProfileName('')
    setAddingProfile(false)
  }

  const deleteCurrentProfile = () => {
    if (!activeProfile || config.profiles.length <= 1) return
    updateConfig((prev) => ({
      ...prev,
      profiles: prev.profiles.filter((p) => p.id !== activeProfile.id),
    }))
    setProfileIndex(1)
    setPage(0)
  }

  const resetAllProfiles = () => {
    const fresh = createDefaultDeckConfig()
    setConfig(fresh)
    saveDeckConfig(fresh)
    setPage(0)
  }

  const openAddFirstEmpty = () => {
    if (!activePage) return
    const emptyIdx = activePage.slots.findIndex((s) => s === null)
    setModalSlotIndex(emptyIdx >= 0 ? emptyIdx : 0)
  }

  const startDrag = (e: React.PointerEvent, index: number, slot: DeckSlot) => {
    if (!editing) return
    e.preventDefault()
    const next: DragState = {
      fromIndex: index,
      startX: e.clientX,
      startY: e.clientY,
      curX: e.clientX,
      curY: e.clientY,
      dragging: false,
      overIndex: null,
      slot,
    }
    dragRef.current = next
    setDragState(next)
  }

  return (
    <Widget className="flex flex-col px-[28px] pb-[28px] pt-[30px]">
      <WidgetHeader
        dot
        icon={<LayoutGrid />}
        label={isPico ? pico?.profile?.name || 'PicoDeck Studio' : 'Deck Profile'}
        title={isPico ? pico?.page?.name || 'PicoDeck' : activeProfile?.name || 'Stream'}
        right={
          <div className="flex items-center gap-[10px]">
            {!isPico && activeProfile && (
              <div className="flex h-[52px] items-center gap-[4px] rounded-full bg-white/[0.05] px-[10px] text-[17px] font-semibold text-white/60">
                <button
                  type="button"
                  aria-label="Previous page"
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="p-[6px]"
                >
                  <ChevronLeft className="size-[18px]" />
                </button>
                <span className="tabular-nums">
                  {safePageIndex + 1}/{activeProfile.pages.length}
                </span>
                <button
                  type="button"
                  aria-label="Next page"
                  onClick={() => setPage((p) => Math.min(activeProfile.pages.length - 1, p + 1))}
                  className="p-[6px]"
                >
                  <ChevronRight className="size-[18px]" />
                </button>
              </div>
            )}
            <RoundButton
              label="Switch profile"
              onClick={() => {
                setEditing(false)
                setModalSlotIndex(null)
                setPage(0)
                setProfileIndex((p) => (p + 1) % totalProfiles)
              }}
            >
              <Layers />
            </RoundButton>
            {!isPico && (
              <RoundButton
                label={editing ? 'Done editing' : 'Edit layout'}
                onClick={() => {
                  setEditing((e) => !e)
                  setModalSlotIndex(null)
                  setAddingProfile(false)
                }}
                className={editing ? '!bg-[#46d4bb] !text-[#071c18]' : undefined}
              >
                <Pencil />
              </RoundButton>
            )}
            <RoundButton
              label="Brightness"
              onClick={() => setBrightness((b) => (b === 1 ? 0.72 : b === 0.72 ? 0.45 : 1))}
            >
              <Sun />
            </RoundButton>
          </div>
        }
      />

      {!isPico && editing && activeProfile && (
        <div className="mt-[14px] flex flex-wrap items-center gap-[8px] rounded-[16px] border border-[#46d4bb]/35 bg-[#0f2a27] px-[14px] py-[10px]">
          <span className="mr-[4px] text-[12px] font-semibold text-[#46d4bb]">
            Drag keys to move/swap · Tap any slot to edit or add
          </span>
          <button
            type="button"
            onClick={openAddFirstEmpty}
            className="flex items-center gap-[5px] rounded-[10px] bg-white/10 px-[11px] py-[6px] text-[12px] font-semibold text-white hover:bg-white/20"
          >
            <Plus className="size-[14px]" /> Add Key
          </button>
          <button
            type="button"
            onClick={addPage}
            className="flex items-center gap-[5px] rounded-[10px] bg-white/10 px-[11px] py-[6px] text-[12px] font-semibold text-white hover:bg-white/20"
          >
            <Plus className="size-[14px]" /> Page
          </button>
          {activeProfile.pages.length > 1 && (
            <button
              type="button"
              onClick={deleteCurrentPage}
              className="flex items-center gap-[5px] rounded-[10px] bg-[#f0504f]/20 px-[11px] py-[6px] text-[12px] font-semibold text-[#ff8787] hover:bg-[#f0504f]/30"
            >
              <Trash2 className="size-[13px]" /> Del Page
            </button>
          )}
          {addingProfile ? (
            <div className="flex items-center gap-[6px]">
              <input
                value={newProfileName}
                onChange={(e) => setNewProfileName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && createProfile()}
                placeholder="Profile name"
                className="h-[30px] w-[120px] rounded-[8px] bg-black/45 px-[10px] text-[12px] text-white outline-none"
              />
              <button
                type="button"
                onClick={createProfile}
                className="rounded-[8px] bg-[#46d4bb] px-[10px] py-[5px] text-[12px] font-bold text-[#071c18]"
              >
                Save
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setAddingProfile(true)}
              className="flex items-center gap-[5px] rounded-[10px] bg-white/10 px-[11px] py-[6px] text-[12px] font-semibold text-white hover:bg-white/20"
            >
              <Plus className="size-[14px]" /> Profile
            </button>
          )}
          {config.profiles.length > 1 && (
            <button
              type="button"
              onClick={deleteCurrentProfile}
              className="flex items-center gap-[5px] rounded-[10px] bg-[#f0504f]/20 px-[11px] py-[6px] text-[12px] font-semibold text-[#ff8787] hover:bg-[#f0504f]/30"
            >
              <Trash2 className="size-[13px]" /> Del Profile
            </button>
          )}
          <button
            type="button"
            onClick={resetAllProfiles}
            title="Reset default Stream & Desk layouts"
            className="flex items-center gap-[5px] rounded-[10px] bg-white/10 px-[11px] py-[6px] text-[12px] font-semibold text-white/75 hover:bg-white/20"
          >
            <RotateCcw className="size-[13px]" /> Reset
          </button>
          <button
            type="button"
            onClick={() => {
              setEditing(false)
              setModalSlotIndex(null)
              setAddingProfile(false)
            }}
            className="ml-auto rounded-[10px] bg-[#46d4bb] px-[14px] py-[6px] text-[12px] font-bold text-[#071c18]"
          >
            Done
          </button>
        </div>
      )}

      {isPico ? (
        pico ? (
          <div className="mt-[22px] grid min-h-0 flex-1 grid-cols-4 grid-rows-3 gap-[12px]">
            {pico.keys.map((k) => {
              const gestures = k.gestures || []
              const primaryLabel = k.title || gestures.find((g) => g.label)?.label || `Key ${k.number}`
              const activeFb = picoFeedback?.key === k.number ? picoFeedback : null
              const isPhysPressed = pressedKeys.includes(k.number)
              const isHolding = holdingKey === k.number || isPhysPressed || activeFb?.kind === 'hold'
              const activeIdx = activeFb ? (activeFb.kind === 'single' ? 0 : activeFb.kind === 'double' ? 1 : 2) : isHolding ? 2 : -1
              return (
                <div
                  key={`${k.number}-${activeFb?.kind === 'hold' ? 'hold' : activeFb?.seq ?? 0}`}
                  role="button"
                  tabIndex={0}
                  onPointerDown={() => {
                    holdTriggeredRef.current = false
                    setPressedKeys((prev) => (prev.includes(k.number) ? prev : [...prev, k.number]))
                    setHoldingKey(k.number)
                    if (holdTimerRef.current) clearTimeout(holdTimerRef.current)
                    holdTimerRef.current = setTimeout(() => {
                      holdTriggeredRef.current = true
                      triggerPicoFeedback(k.number, 'hold')
                    }, 420)
                  }}
                  onPointerUp={() => {
                    setHoldingKey(null)
                    setPressedKeys((prev) => prev.filter((id) => id !== k.number))
                    setPicoFeedback((curr) => (curr && curr.key === k.number && curr.kind === 'hold' ? null : curr))
                    if (holdTimerRef.current) clearTimeout(holdTimerRef.current)
                    if (holdTriggeredRef.current) return
                    const now = Date.now()
                    if (lastTapRef.current && lastTapRef.current.key === k.number && now - lastTapRef.current.time < 280) {
                      lastTapRef.current = null
                      if (tapTimerRef.current) clearTimeout(tapTimerRef.current)
                      triggerPicoFeedback(k.number, 'double')
                    } else {
                      lastTapRef.current = { key: k.number, time: now }
                      if (tapTimerRef.current) clearTimeout(tapTimerRef.current)
                      tapTimerRef.current = setTimeout(() => {
                        lastTapRef.current = null
                        triggerPicoFeedback(k.number, 'single')
                      }, 280)
                    }
                  }}
                  onPointerLeave={() => {
                    setHoldingKey(null)
                    setPressedKeys((prev) => prev.filter((id) => id !== k.number))
                    setPicoFeedback((curr) => (curr && curr.key === k.number && curr.kind === 'hold' ? null : curr))
                    if (holdTimerRef.current) clearTimeout(holdTimerRef.current)
                  }}
                  onPointerCancel={() => {
                    setHoldingKey(null)
                    setPressedKeys((prev) => prev.filter((id) => id !== k.number))
                    setPicoFeedback((curr) => (curr && curr.key === k.number && curr.kind === 'hold' ? null : curr))
                    if (holdTimerRef.current) clearTimeout(holdTimerRef.current)
                  }}
                  className={cn(
                    'relative flex min-w-0 cursor-pointer flex-col justify-between overflow-hidden rounded-[20px] border border-white/[0.06] bg-[#1a1b21] p-[14px] transition-transform duration-150 select-none active:scale-[0.97]',
                    isPhysPressed && !activeFb && 'scale-[0.965] border-white/25 bg-[#24262f]',
                    activeFb?.kind === 'single' && 'dk-pico-single',
                    activeFb?.kind === 'double' && 'dk-pico-double',
                    (activeFb?.kind === 'hold' || (isHolding && activeFb?.kind !== 'single' && activeFb?.kind !== 'double')) && 'dk-pico-hold',
                  )}
                >
                  {isHolding && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-[#f2b53a]"
                    />
                  )}
                  <div className="flex items-center justify-between gap-[8px]">
                    <span className="truncate text-[16px] font-bold leading-tight text-white">{primaryLabel}</span>
                    {activeFb ? (
                      <span
                        className="shrink-0 rounded-full px-[8px] py-[2px] text-[10px] font-extrabold uppercase text-black"
                        style={{ background: GESTURE_COLORS[activeIdx] }}
                      >
                        {GESTURE_TAGS[activeIdx]}
                      </span>
                    ) : (
                      <span className="dk-mono shrink-0 text-[11px] font-semibold text-white/30">#{k.number}</span>
                    )}
                  </div>
                  <div className="mt-[8px] grid grid-cols-3 gap-[6px]">
                    {[0, 1, 2].map((gIdx) => {
                      const g = gestures[gIdx]
                      const hasAction = Boolean(g && (g.count > 0 || g.label || g.icon))
                      const kind: GestureKind = gIdx === 0 ? 'single' : gIdx === 1 ? 'double' : 'hold'
                      const isActive = activeIdx === gIdx
                      return (
                        <button
                          key={gIdx}
                          type="button"
                          title={g?.label || GESTURE_TAGS[gIdx]}
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation()
                            triggerPicoFeedback(k.number, kind)
                          }}
                          className={cn(
                            'flex flex-col items-center justify-center gap-[4px] rounded-[12px] px-[4px] py-[6px] transition-all duration-150',
                            hasAction ? 'bg-white/[0.06] hover:bg-white/[0.12]' : 'bg-white/[0.02] opacity-35',
                            isActive && 'scale-[1.06] bg-white/[0.18]',
                          )}
                          style={isActive ? { boxShadow: `inset 0 0 0 1.5px ${GESTURE_COLORS[gIdx]}` } : undefined}
                        >
                          <div className="flex size-[34px] items-center justify-center rounded-[9px] bg-white/90 p-[4px]">
                            {g?.icon ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={`data:image/png;base64,${g.icon}`}
                                alt={g.label || GESTURE_TAGS[gIdx]}
                                className="size-full object-contain"
                                draggable={false}
                              />
                            ) : (
                              <span className="text-[10px] font-bold text-[#2d344e]">{GESTURE_TAGS[gIdx]}</span>
                            )}
                          </div>
                          <span className="w-full truncate text-center text-[10px] font-semibold text-white/60">
                            {g?.label || GESTURE_TAGS[gIdx]}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="mt-[22px] flex flex-1 items-center justify-center rounded-[24px] border border-dashed border-white/15 text-[18px] text-white/45">
            Waiting for PicoDeckStudio (`tablet-reference.json`)…
          </div>
        )
      ) : (
        <div className="mt-[22px] grid min-h-0 flex-1 grid-cols-6 grid-rows-3 gap-[12px]">
          {(activePage?.slots || []).map((slot, idx) => {
            const isDraggingThis = Boolean(dragState?.dragging && dragState.fromIndex === idx)
            const isDropTarget = Boolean(
              dragState?.dragging && dragState.overIndex === idx && dragState.fromIndex !== idx,
            )

            if (!slot) {
              return (
                <div
                  key={`empty-${idx}`}
                  ref={(el) => {
                    slotRefs.current[idx] = el
                  }}
                  className={cn(
                    'rounded-[22px] transition-all',
                    editing
                      ? 'flex cursor-pointer flex-col items-center justify-center gap-[6px] border border-dashed border-white/15 bg-white/[0.02] text-white/35 hover:border-[#46d4bb]/60 hover:text-[#46d4bb]'
                      : 'pointer-events-none opacity-0',
                    isDropTarget && '!border-solid !border-[#46d4bb] !bg-[#46d4bb]/15 !text-[#46d4bb]',
                  )}
                  onClick={() => editing && setModalSlotIndex(idx)}
                >
                  {editing && (
                    <>
                      <Plus className="size-[22px]" />
                      <span className="text-[12px] font-semibold">Add</span>
                    </>
                  )}
                </div>
              )
            }

            if (slot.kind === 'game') {
              return (
                <div
                  key={slot.id}
                  ref={(el) => {
                    slotRefs.current[idx] = el
                  }}
                  onPointerDown={(e) => editing && startDrag(e, idx, slot)}
                  className={cn(
                    'relative h-full w-full overflow-hidden rounded-[22px] transition-all',
                    editing && 'touch-none cursor-grab select-none',
                    isDraggingThis && 'scale-95 opacity-30',
                    isDropTarget && 'ring-2 ring-[#46d4bb] ring-offset-2 ring-offset-[#14151a]',
                  )}
                >
                  <Pressable
                    label={`Launch ${slot.label}`}
                    onPress={() => {
                      if (editing) return
                      setActiveGame((curr) => (curr === slot.id ? null : slot.id))
                    }}
                    className={cn(
                      'size-full rounded-[22px] bg-[#1a1b21]',
                      activeGame === slot.id && !editing && 'shadow-[0_0_0_3px_#fff]',
                    )}
                    style={{ opacity: brightness }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={slot.src} alt={slot.label} className="size-full object-cover" draggable={false} />
                  </Pressable>
                  {editing && (
                    <span className="pointer-events-none absolute right-[8px] top-[8px] flex size-[26px] items-center justify-center rounded-full bg-black/65 text-white/80">
                      <GripVertical className="size-[14px]" />
                    </span>
                  )}
                </div>
              )
            }

            const { label, Icon, active } = slotView(slot)
            return (
              <div
                key={slot.id}
                ref={(el) => {
                  slotRefs.current[idx] = el
                }}
                onPointerDown={(e) => editing && startDrag(e, idx, slot)}
                className={cn(
                  'relative h-full w-full rounded-[22px] transition-all',
                  editing && 'touch-none cursor-grab select-none',
                  isDraggingThis && 'scale-95 opacity-30',
                  isDropTarget && 'ring-2 ring-[#46d4bb] ring-offset-2 ring-offset-[#14151a]',
                )}
              >
                <Pressable
                  onPress={() => {
                    if (editing) return
                    pressSlot(slot)
                  }}
                  label={label}
                  className="flex size-full flex-col justify-between rounded-[22px] p-[18px]"
                  style={{
                    opacity: brightness,
                    background: `color-mix(in srgb, ${slot.color} ${active ? 28 : 11}%, #1a1b21)`,
                    boxShadow: active ? `inset 0 0 0 2px ${slot.color}` : undefined,
                  }}
                >
                  <span
                    className="flex size-[58px] items-center justify-center rounded-[17px] [&_svg]:size-[28px]"
                    style={{
                      color: slot.color,
                      background: `color-mix(in srgb, ${slot.color} 20%, #101116)`,
                      animation: flash === slot.id ? 'dk-pulse 0.5s' : undefined,
                    }}
                  >
                    <Icon />
                  </span>
                  <span className="truncate text-[24px] font-bold leading-[1.05] tracking-[-0.01em]">{label}</span>
                </Pressable>
                {editing && (
                  <span className="pointer-events-none absolute right-[10px] top-[10px] flex size-[26px] items-center justify-center rounded-full bg-black/45 text-white/75">
                    <GripVertical className="size-[14px]" />
                  </span>
                )}
              </div>
            )
          })}
        </div>
      )}

      {dragState?.dragging && (
        <div
          className="pointer-events-none fixed z-50 flex h-[110px] w-[140px] -translate-x-1/2 -translate-y-1/2 flex-col justify-between overflow-hidden rounded-[20px] border-2 border-[#46d4bb] bg-[#1a1b21] p-[14px] shadow-2xl"
          style={{ left: dragState.curX, top: dragState.curY }}
        >
          {dragState.slot.kind === 'game' ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={dragState.slot.src} alt={dragState.slot.label} className="size-full rounded-[12px] object-cover" />
          ) : (
            <>
              <span
                className="flex size-[40px] items-center justify-center rounded-[12px]"
                style={{
                  color: dragState.slot.color,
                  background: `color-mix(in srgb, ${dragState.slot.color} 20%, #101116)`,
                }}
              >
                {(() => {
                  const Ic = DECK_ICONS[dragState.slot.iconName] || Sparkles
                  return <Ic className="size-[20px]" />
                })()}
              </span>
              <span className="truncate text-[16px] font-bold text-white">{dragState.slot.label}</span>
            </>
          )}
        </div>
      )}

      {modalSlotIndex !== null && activePage && (
        <DeckSlotModal
          slotIndex={modalSlotIndex}
          initialSlot={activePage.slots[modalSlotIndex] ?? null}
          onClose={() => setModalSlotIndex(null)}
          onSave={(saved) => {
            updateCurrentPageSlots((slots) => {
              slots[modalSlotIndex] = saved
              return slots
            })
            setModalSlotIndex(null)
          }}
          onDelete={() => {
            updateCurrentPageSlots((slots) => {
              slots[modalSlotIndex] = null
              return slots
            })
            setModalSlotIndex(null)
          }}
          onDuplicate={() => {
            const src = activePage.slots[modalSlotIndex]
            if (!src) return
            updateCurrentPageSlots((slots) => {
              const emptyIdx = slots.findIndex((s) => s === null)
              if (emptyIdx >= 0) {
                slots[emptyIdx] = { ...src, id: makeSlotId(src.kind) }
              }
              return slots
            })
            setModalSlotIndex(null)
          }}
        />
      )}
    </Widget>
  )
}
