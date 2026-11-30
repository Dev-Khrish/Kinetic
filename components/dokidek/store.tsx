'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'

export type WidgetId =
  | 'obs'
  | 'chat'
  | 'mixer'
  | 'deck'
  | 'spotify'
  | 'video'
  | 'todo'
  | 'claude'
  | 'agents'
  | 'friends'
  | 'clock'
  | 'calendar'
  | 'countdown'
  | 'crypto'
  | 'decision'
  | 'clips'
  | 'aim'
  | 'airquality'
  | 'cards'
  | 'clipboard'
  | 'colours'
  | 'deals'
  | 'devtools'
  | 'endtask'
  | 'focus'
  | 'hackernews'

export const LAYOUTS = [
  { id: 'full', cols: [1] },
  { id: 'halves', cols: [1, 1] },
  { id: 'two-one', cols: [2, 1] },
  { id: 'one-two', cols: [1, 2] },
  { id: 'thirds', cols: [1, 1, 1] },
  { id: 'two-small-one-big', cols: [1, 1, 2] },
  { id: 'one-big-two-small', cols: [2, 1, 1] },
  { id: 'quarters', cols: [1, 2, 1] },
] as const

export type LayoutId = (typeof LAYOUTS)[number]['id']

export function slotLabel(layoutId: LayoutId, index: number) {
  const layout = LAYOUTS.find((l) => l.id === layoutId)!
  const total = layout.cols.reduce((a, b) => a + b, 0)
  const frac = layout.cols[index] / total
  if (frac === 1) return 'Full'
  if (frac === 0.5) return 'Half'
  if (frac === 0.25) return 'Quarter'
  if (Math.abs(frac - 2 / 3) < 0.01) return 'Two-thirds'
  return 'Third'
}

const DEFAULT_SLOTS: (WidgetId | null)[] = ['obs', 'chat', 'mixer', 'deck', 'spotify']

type Wallpaper = 'aurora' | 'earth'

export type CryptoCurrency = 'usd' | 'inr' | 'eur' | 'gbp'

export type DeviceState = {
  layout: LayoutId
  columnWeights: number[]
  slots: (WidgetId | null)[]
  activeSlot: number
  homeScreen: boolean
  controlCentre: boolean
  controlCentreSection: 'widgets' | 'settings'
  displayMode: boolean
  wallpaper: Wallpaper
  masterVolume: number
  obsScene: string
  micMuted: boolean
  live: boolean
  recording: boolean
  nightLight: boolean
  bluetooth: boolean
  wifi: boolean
  headset: boolean
  gameMode: boolean
  location: string
  timezone: string
  timeFormat: '12h' | '24h'
  lyricsVisible: boolean
  cryptoCurrency: CryptoCurrency
  cryptoCoins: string[]
}

type DeviceApi = DeviceState & {
  set: (patch: Partial<DeviceState>) => void
  setLayout: (id: LayoutId) => void
  placeWidget: (id: WidgetId) => void
  removeSlot: (index: number) => void
  openControlCentre: () => void
  closeControlCentre: () => void
  toggleDisplayMode: () => void
}

const DeviceContext = createContext<DeviceApi | null>(null)

export function useDevice() {
  const ctx = useContext(DeviceContext)
  if (!ctx) throw new Error('useDevice must be used within DeviceProvider')
  return ctx
}

export type SyncedLyric = {
  time: number
  text: string
}

export type Track = {
  title: string
  artist: string
  duration: number
  position: string
  coverUrl?: string
  lyrics: string[]
  syncedLyrics?: SyncedLyric[]
}

export const TRACKS: Track[] = [
  {
    title: 'Aurora',
    artist: 'DOKIDEK',
    duration: 204,
    position: '50% 40%',
    lyrics: [
      'screen on',
      'the room goes quiet',
      'one more song',
      'the chat can wait',
      'turn it up a little',
      'let the colours in',
      'stay a little longer',
      'the night is ours',
      'hold the light',
      'until the morning',
    ],
  },
  {
    title: 'Night Drive',
    artist: 'DOKIDEK',
    duration: 188,
    position: '50% 55%',
    lyrics: [
      'city in the rear view',
      'one hand on the wheel',
      'turn the bass up',
      "we don't stop tonight",
      'green lights all the way',
      'the radio hums low',
      'miles fall behind',
      'headlights on the rain',
      'take me home',
    ],
  },
]

type MusicApi = {
  trackIndex: number
  track: Track | null
  playing: boolean
  position: number
  shuffle: boolean
  repeat: boolean
  liveConnected: boolean
  toggle: () => void
  next: () => void
  prev: () => void
  seek: (seconds: number) => void
  setShuffle: (v: boolean) => void
  setRepeat: (v: boolean) => void
  selectTrack: (index: number) => void
}

const MusicContext = createContext<MusicApi | null>(null)

export function useMusic() {
  const ctx = useContext(MusicContext)
  if (!ctx) throw new Error('useMusic must be used within DeviceProvider')
  return ctx
}

const STORAGE_KEY = 'dokidek-aurora-state-v1'
const PROFILE_ID = 'default'

function pickSyncedState(s: DeviceState) {
  const { controlCentre: _cc, controlCentreSection: _ccs, ...synced } = s
  return synced
}

export function DeviceProvider({ children }: { children: ReactNode }) {
  const [hydrated, setHydrated] = useState(false)
  const [state, setState] = useState<DeviceState>({
    layout: 'full',
    columnWeights: [...LAYOUTS[0].cols],
    slots: DEFAULT_SLOTS,
    activeSlot: 0,
    homeScreen: true,
    controlCentre: false,
    controlCentreSection: 'widgets',
    displayMode: false,
    wallpaper: 'aurora',
    masterVolume: 72,
    obsScene: 'Just Chatting',
    micMuted: false,
    live: true,
    recording: false,
    nightLight: false,
    bluetooth: true,
    wifi: true,
    headset: true,
    gameMode: false,
    location: 'New Delhi',
    timezone: 'auto',
    timeFormat: '24h',
    lyricsVisible: true,
    cryptoCurrency: 'usd',
    cryptoCoins: ['bitcoin', 'ethereum', 'solana', 'ripple', 'dogecoin'],
  })

  const remoteUpdatedAtRef = useRef(0)
  const syncBaseRef = useRef('')
  const stateRef = useRef(state)
  stateRef.current = state

  const pushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const pushState = useCallback((nextState: DeviceState) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(pickSyncedState(nextState)))
    } catch {}
    if (pushTimerRef.current) clearTimeout(pushTimerRef.current)
    pushTimerRef.current = setTimeout(() => {
      const base = syncBaseRef.current || getApiCandidates()[0]
      void fetch(`${base}/api/state?profile=${PROFILE_ID}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ state: pickSyncedState(nextState) }),
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((record) => {
          if (record && typeof record.updatedAt === 'number') {
            remoteUpdatedAtRef.current = Math.max(remoteUpdatedAtRef.current, record.updatedAt)
          }
        })
        .catch(() => {})
    }, 60)
  }, [])

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<DeviceState>
        setState((prev) => ({
          ...prev,
          ...parsed,
          controlCentre: false,
        }))
      }
    } catch {
      // ignore storage errors
    } finally {
      setHydrated(true)
    }
  }, [])

  // Cross-device profile sync (SSE + 1s poll, never overwrites server on mount)
  useEffect(() => {
    let cancelled = false
    let es: EventSource | null = null

    const applyRemote = (record: { version?: number; updatedAt?: number; state?: Partial<DeviceState> | null }) => {
      if (!record || typeof record.updatedAt !== 'number' || !record.state) return
      if (record.updatedAt <= remoteUpdatedAtRef.current) return
      remoteUpdatedAtRef.current = record.updatedAt
      setState((prev) => {
        const merged = {
          ...prev,
          ...record.state,
          controlCentre: prev.controlCentre,
          controlCentreSection: prev.controlCentreSection,
        }
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(pickSyncedState(merged)))
        } catch {}
        return merged
      })
    }

    const connect = async () => {
      const candidates = getApiCandidates()
      for (const base of candidates) {
        try {
          const res = await fetch(`${base}/api/state?profile=${PROFILE_ID}`, {
            cache: 'no-store',
            signal: AbortSignal.timeout(4000),
          })
          if (!res.ok) continue
          syncBaseRef.current = base
          const record = await res.json()
          if (cancelled) return
          if (record?.state) {
            applyRemote(record)
          }
          es = new EventSource(`${base}/api/state/stream?profile=${PROFILE_ID}`)
          es.onmessage = (event) => {
            try {
              applyRemote(JSON.parse(event.data))
            } catch {}
          }
          break
        } catch {}
      }
    }

    void connect()

    let lastBuildId: string | null = null
    const syncPoll = setInterval(async () => {
      const base = syncBaseRef.current || getApiCandidates()[0]
      try {
        const res = await fetch(`${base}/api/state?profile=${PROFILE_ID}`, {
          cache: 'no-store',
          signal: AbortSignal.timeout(3000),
        })
        if (res.ok) applyRemote(await res.json())
      } catch {}
      try {
        const vRes = await fetch(`${base}/api/version`, { cache: 'no-store', signal: AbortSignal.timeout(2000) })
        if (vRes.ok) {
          const { buildId } = await vRes.json()
          if (buildId && lastBuildId && buildId !== lastBuildId) {
            window.location.replace(`${window.location.pathname}?v=${encodeURIComponent(buildId)}`)
          }
          if (buildId) lastBuildId = buildId
        }
      } catch {}
    }, 1500)

    return () => {
      cancelled = true
      clearInterval(syncPoll)
      es?.close()
    }
  }, [])

  const set = useCallback((patch: Partial<DeviceState>) => {
    setState((prev) => {
      const next = { ...prev, ...patch }
      const { controlCentre: _a, controlCentreSection: _b, ...prevSynced } = prev
      const { controlCentre: _c, controlCentreSection: _d, ...nextSynced } = next
      if (JSON.stringify(prevSynced) !== JSON.stringify(nextSynced)) {
        pushState(next)
      }
      return next
    })
  }, [pushState])

  const setLayout = useCallback((id: LayoutId) => {
    setState((prev) => {
      const count = LAYOUTS.find((l) => l.id === id)!.cols.length
      const next = {
        ...prev,
        homeScreen: false,
        layout: id,
        columnWeights: [...LAYOUTS.find((l) => l.id === id)!.cols],
        activeSlot: Math.min(prev.activeSlot, count - 1),
      }
      pushState(next)
      return next
    })
  }, [pushState])

  const placeWidget = useCallback((id: WidgetId) => {
    setState((prev) => {
      const slots = [...prev.slots]
      const existing = slots.indexOf(id)
      const target = prev.activeSlot
      if (existing !== -1 && existing !== target) {
        slots[existing] = slots[target] ?? null
      }
      slots[target] = id
      const count = LAYOUTS.find((l) => l.id === prev.layout)!.cols.length
      const next = {
        ...prev,
        homeScreen: false,
        slots,
        activeSlot: Math.min(target + 1, count - 1),
      }
      pushState(next)
      return next
    })
  }, [pushState])

  const removeSlot = useCallback((index: number) => {
    setState((prev) => {
      const slots = [...prev.slots]
      slots[index] = null
      const next = { ...prev, homeScreen: false, slots }
      pushState(next)
      return next
    })
  }, [pushState])

  const openControlCentre = useCallback(() => setState((prev) => ({ ...prev, controlCentre: true })), [])
  const closeControlCentre = useCallback(() => setState((prev) => ({ ...prev, controlCentre: false })), [])
  const toggleDisplayMode = useCallback(() => {
    setState((prev) => {
      const next = {
        ...prev,
        displayMode: !prev.displayMode,
        controlCentre: false,
        wallpaper: prev.displayMode ? (prev.wallpaper === 'aurora' ? 'earth' : 'aurora') : prev.wallpaper,
      }
      pushState(next)
      return next
    })
  }, [pushState])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.altKey && e.key.toLowerCase() === 'd') {
        e.preventDefault()
        toggleDisplayMode()
      } else if (e.key === 'Escape') {
        setState((prev) => (prev.controlCentre ? { ...prev, controlCentre: false } : prev))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [toggleDisplayMode])

  const device = useMemo<DeviceApi>(
    () => ({
      ...state,
      set,
      setLayout,
      placeWidget,
      removeSlot,
      openControlCentre,
      closeControlCentre,
      toggleDisplayMode,
    }),
    [state, set, setLayout, placeWidget, removeSlot, openControlCentre, closeControlCentre, toggleDisplayMode],
  )

  return (
    <DeviceContext.Provider value={device}>
      <MusicProvider>{children}</MusicProvider>
    </DeviceContext.Provider>
  )
}

function getApiCandidates(): string[] {
  if (typeof window === 'undefined') return ['']
  try {
    const saved = localStorage.getItem('dokidek-backend-url')
    if (saved) return [saved.replace(/\/$/, '')]
  } catch {}
  if (window.location.hostname === 'appassets.androidplatform.net' || window.location.protocol === 'file:') {
    return ['http://127.0.0.1:3000', 'http://192.168.1.2:3000']
  }
  return ['']
}

function MusicProvider({ children }: { children: ReactNode }) {
  const [trackIndex, setTrackIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [position, setPosition] = useState(0)
  const [shuffle, setShuffle] = useState(false)
  const [repeat, setRepeat] = useState(false)
  const [liveTrack, setLiveTrack] = useState<Track | null>(null)
  const [liveConnected, setLiveConnected] = useState(false)

  const activeBaseRef = useRef<string>('')

  useEffect(() => {
    let cancelled = false
    const poll = async () => {
      const candidates = getApiCandidates()
      let data: Record<string, unknown> | null = null
      let reachedServer = false
      for (const base of candidates) {
        try {
          const res = await fetch(`${base}/api/spotify`, { cache: 'no-store', signal: AbortSignal.timeout(5000) })
          if (!res.ok) continue
          data = await res.json()
          activeBaseRef.current = base
          reachedServer = true
          break
        } catch {}
      }
      if (cancelled || !reachedServer) return
      if (data?.active && data.title) {
        setLiveConnected(true)
        setLiveTrack({
          title: String(data.title),
          artist: String(data.artist || 'Unknown Artist'),
          duration: Math.max(1, Number(data.duration || 180)),
          position: '50% 50%',
          coverUrl: data.coverUrl ? String(data.coverUrl) : undefined,
          lyrics: Array.isArray(data.lyrics) && data.lyrics.length > 0 ? data.lyrics.map(String) : ['♪ Playing on Spotify'],
          syncedLyrics: Array.isArray(data.syncedLyrics) ? data.syncedLyrics : undefined,
        })
        setPlaying(Boolean(data.playing))
        setShuffle(Boolean(data.shuffle))
        setRepeat(Boolean(data.repeat))
        setPosition(Number(data.position || 0))
      } else {
        setLiveConnected(false)
        setLiveTrack(null)
        setPlaying(false)
        setPosition(0)
      }
    }
    void poll()
    const id = setInterval(poll, 1200)
    return () => {
      cancelled = true
      clearInterval(id)
    }
  }, [])

  const sendControl = useCallback(async (action: string, extra?: { position?: number; value?: boolean }) => {
    const base = activeBaseRef.current || getApiCandidates()[0]
    try {
      await fetch(`${base}/api/spotify/control`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ...extra }),
      })
    } catch {}
  }, [])

  useEffect(() => {
    if (!playing || !liveTrack) return
    const id = setInterval(() => {
      setPosition((p) => {
        const duration = liveTrack.duration
        if (p + 0.25 >= duration) {
          return duration
        }
        return p + 0.25
      })
    }, 250)
    return () => clearInterval(id)
  }, [playing, liveTrack])

  const value = useMemo<MusicApi>(
    () => ({
      trackIndex,
      track: liveTrack,
      playing,
      position,
      shuffle,
      repeat,
      liveConnected,
      toggle: () => {
        setPlaying((p) => !p)
        void sendControl('toggle')
      },
      next: () => {
        void sendControl('next')
      },
      prev: () => {
        void sendControl('prev')
      },
      seek: (s) => {
        setPosition(s)
        void sendControl('seek', { position: s })
      },
      setShuffle: (v) => {
        setShuffle(v)
        void sendControl('shuffle', { value: v })
      },
      setRepeat: (v) => {
        setRepeat(v)
        void sendControl('repeat', { value: v })
      },
      selectTrack: (index) => {
        setTrackIndex(index)
      },
    }),
    [trackIndex, liveTrack, playing, position, shuffle, repeat, liveConnected, sendControl],
  )

  return <MusicContext.Provider value={value}>{children}</MusicContext.Provider>
}
