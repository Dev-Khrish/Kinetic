'use client'

import { useEffect, useState } from 'react'
import {
  AlignLeft,
  Bot,
  CalendarDays,
  Clock,
  Dices,
  History,
  Timer,
  TrendingUp,
  Users,
  Pause,
  Play,
  RotateCcw,
  CloudSun,
  Cpu,
  MemoryStick,
  HardDrive,
  ArrowUpRight,
  Video,
  Music2,
  LayoutGrid,
  ListChecks,
  Plus,
  X,
} from 'lucide-react'
import { Pressable, Widget, WidgetHeader, useTick } from '../ui'
import { useDevice } from '../store'
import { cn } from '@/lib/utils'

/* ---------- Idle home screen ---------- */
function getApiCandidatesLocal(): string[] {
  if (typeof window === 'undefined') return ['']
  if (window.location.hostname === 'appassets.androidplatform.net' || window.location.protocol === 'file:') {
    return ['http://127.0.0.1:3000', 'http://192.168.1.2:3000']
  }
  return ['']
}

export function HomeWidget() {
  const tick = useTick(1000)
  const [now, setNow] = useState<Date | null>(null)
  const [weather, setWeather] = useState<{ temp: number; condition: string; place: string } | null>(null)
  useEffect(() => setNow(new Date()), [tick])
  const { set, openControlCentre, wallpaper, slots, layout, location, timezone, timeFormat } = useDevice()
  const tzOpt = timezone && timezone !== 'auto' ? { timeZone: timezone } : {}
  const hour12 = timeFormat === '12h'
  const time = now?.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12, ...tzOpt }) ?? '--:--'
  const date = now?.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long', ...tzOpt }) ?? 'Welcome home'

  useEffect(() => {
    let cancelled = false
    const loadWeather = async () => {
      for (const base of getApiCandidatesLocal()) {
        try {
          const res = await fetch(`${base}/api/weather?place=${encodeURIComponent(location || 'New Delhi')}`, {
            cache: 'no-store',
            signal: AbortSignal.timeout(4500),
          })
          if (!res.ok) continue
          const data = await res.json()
          if (!cancelled && data?.ok) {
            setWeather({ temp: data.temp, condition: data.condition, place: data.place })
          }
          break
        } catch {}
      }
    }
    void loadWeather()
    const id = setInterval(() => void loadWeather(), 300000)
    return () => {
      cancelled = true
      clearInterval(id)
    }
  }, [location])
  const [deckWide, setDeckWide] = useState(false)
  const shortcuts = [
    { name: 'OBS Studio', icon: Video, color: '#e8e9ec', widget: 'obs' as const },
    { name: 'Spotify', icon: Music2, color: '#1ed760', widget: 'spotify' as const },
    { name: 'Stream Deck', icon: LayoutGrid, color: '#f0504f', widget: 'deck' as const },
    { name: 'Video', icon: Video, color: '#4d8bff', widget: 'video' as const },
    { name: 'Calendar', icon: CalendarDays, color: '#8e9cff', widget: 'calendar' as const },
    { name: 'To-do', icon: ListChecks, color: '#46d4bb', widget: 'todo' as const },
    { name: 'Friends', icon: Users, color: '#4d8bff', widget: 'friends' as const },
    { name: 'Clock', icon: Clock, color: '#b9bcc4', widget: 'clock' as const },
    { name: 'News', icon: AlignLeft, color: '#ff884d', widget: 'hackernews' as const },
  ]
  return (
    <Widget className="relative flex flex-col justify-between !border-0 !bg-[#10131a] p-[clamp(20px,2.4cqw,52px)] @max-[1200px]:p-[14px]">
      <div className="absolute inset-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={wallpaper === 'aurora' ? '/dk/aurora-backdrop.png' : '/dk/earth.jpg'} alt="" className="size-full object-cover" />
        <div className="absolute inset-0 bg-[linear-gradient(110deg,rgba(7,12,19,0.9)_0%,rgba(7,12,19,0.48)_48%,rgba(7,12,19,0.78)_100%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_18%_58%,rgba(52,188,166,0.2),transparent_45%)]" />
      </div>
      <div className="relative z-10 flex items-center justify-between @max-[1200px]:min-h-[28px]">
        <div className="flex items-center gap-[10px] text-[clamp(12px,0.8cqw,18px)] font-semibold tracking-[0.12em] text-white/90 @max-[1200px]:gap-[7px] @max-[1200px]:text-[11px]">
          <span className="size-[8px] rounded-full bg-[#59e1c6] shadow-[0_0_18px_rgba(89,225,198,0.8)]" /> KINETIC <span className="font-normal tracking-normal text-white/55">/ Ambient</span>
        </div>
        <div className="flex gap-[5px] rounded-full border border-white/10 bg-black/25 p-[4px] backdrop-blur-xl @max-[1200px]:hidden">
          <button type="button" onClick={() => set({ homeScreen: true })} className="rounded-full bg-[#51ddc1] px-[17px] py-[9px] text-[13px] font-bold text-[#071c18]">Home</button>
          <button type="button" onClick={() => set({ homeScreen: false, controlCentre: false })} className="rounded-full px-[17px] py-[9px] text-[13px] font-semibold text-white/75 transition-colors hover:bg-white/10">Widgets</button>
          <button type="button" onClick={() => set({ wallpaper: wallpaper === 'aurora' ? 'earth' : 'aurora' })} className="rounded-full px-[17px] py-[9px] text-[13px] font-semibold text-white/75 transition-colors hover:bg-white/10">Wallpaper</button>
          <button type="button" onClick={() => { set({ controlCentreSection: 'settings' }); openControlCentre() }} className="rounded-full px-[17px] py-[9px] text-[13px] font-semibold text-white/75 transition-colors hover:bg-white/10">Settings</button>
        </div>
        <div className="flex items-center gap-[8px] rounded-full border border-white/10 bg-black/25 px-[13px] py-[8px] text-[11px] font-medium text-white/75 backdrop-blur-xl @max-[1200px]:hidden"><span className="size-[7px] rounded-full bg-[#59e1c6] shadow-[0_0_12px_rgba(89,225,198,0.6)]" /> System ready</div>
      </div>
      <div className="relative z-10 flex min-h-0 flex-1 items-center justify-between gap-10 px-[3%] @max-[1200px]:flex-col @max-[1200px]:justify-center @max-[1200px]:gap-[14px] @max-[1200px]:px-0 @max-[1200px]:py-[8px]">
        <div className="max-w-[58%] @max-[1200px]:max-w-full @max-[1200px]:shrink-0">
          <div className="text-[clamp(14px,1.05cqw,24px)] font-medium tracking-[0.015em] text-white/75">{date}</div>
          <div className="dk-mono mt-[8px] text-[clamp(68px,10.4cqw,236px)] font-medium leading-[0.88] tracking-[-0.085em] text-white drop-shadow-[0_8px_35px_rgba(0,0,0,0.45)] @max-[1200px]:mt-[5px] @max-[1200px]:text-[clamp(62px,17vw,96px)]">{time}</div>
          <div className="mt-[20px] flex items-center gap-[11px] text-[clamp(12px,0.85cqw,19px)] text-white/75 @max-[1200px]:mt-[11px] @max-[1200px]:text-[12px]">
            <span className="flex size-[32px] items-center justify-center rounded-full border border-white/10 bg-white/[0.08] @max-[1200px]:size-[28px]"><CloudSun className="size-[18px] text-[#f2ca77]" /></span>
            {weather ? `${weather.condition} · ${weather.temp}° · ${weather.place}` : 'Weather · Your space is ready'}
          </div>
          <button type="button" onClick={openControlCentre} className="mt-[28px] rounded-full border border-white/15 bg-white/[0.1] px-[19px] py-[11px] text-[13px] font-semibold text-white backdrop-blur-lg transition hover:border-white/25 hover:bg-white/[0.16] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#59e1c6] @max-[1200px]:mt-[12px] @max-[1200px]:px-[15px] @max-[1200px]:py-[8px]">Open control centre <ArrowUpRight className="ml-1.5 inline size-4" /></button>
        </div>
        <div className="grid w-[min(38%,620px)] grid-cols-3 gap-[clamp(8px,0.8cqw,15px)] @max-[1200px]:w-full @max-[1200px]:grid-cols-3 @max-[1200px]:gap-[7px]">
          {shortcuts.map(({ name, icon: Icon, color, widget }) => (
            <div key={name} className={cn('group/tile relative aspect-[1.18/1] @max-[1200px]:aspect-[2.4/1] @max-[600px]:aspect-[1.18/1]', widget === 'deck' && deckWide && 'col-span-2 aspect-[2.4/1]')}>
              <button
                type="button"
                onClick={() => {
                  const existing = slots.indexOf(widget)
                  if (layout !== 'full' && existing !== -1) {
                    set({ homeScreen: false, activeSlot: existing })
                  } else {
                    const nextSlots = [...slots]
                    if (existing > 0) nextSlots[existing] = nextSlots[0] ?? null
                    nextSlots[0] = widget
                    set({ homeScreen: false, slots: nextSlots, activeSlot: 0 })
                  }
                }}
                className="flex size-full flex-col items-center justify-center gap-[clamp(5px,0.65cqw,12px)] rounded-[20px] border border-white/[0.13] bg-black/25 text-white/85 shadow-[0_14px_35px_rgba(0,0,0,0.14)] backdrop-blur-xl transition duration-300 hover:-translate-y-0.5 hover:border-white/25 hover:bg-black/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#59e1c6] @max-[1200px]:rounded-[15px] @max-[1200px]:gap-[5px]"
              >
                <Icon className="size-[clamp(20px,2cqw,40px)] @max-[1200px]:size-[20px]" style={{ color }} />
                <span className="text-[clamp(10px,0.68cqw,15px)] font-semibold @max-[1200px]:text-[10px]">{name}</span>
              </button>
              {widget === 'deck' && (
                <button
                  type="button"
                  aria-label={deckWide ? 'Shrink Stream Deck tile' : 'Expand Stream Deck tile'}
                  aria-pressed={deckWide}
                  onClick={() => setDeckWide((wide) => !wide)}
                  className="absolute right-[7px] top-[7px] rounded-full border border-white/15 bg-black/60 px-[9px] py-[5px] text-[10px] font-semibold text-white/80 backdrop-blur-md transition-colors hover:bg-black/85"
                >
                  {deckWide ? 'Shrink' : 'Resize'}
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="relative z-10 flex items-center justify-between text-[11px] text-white/55 @max-[1200px]:hidden"><span>Swipe down anywhere to open Control Centre</span><span>Ambient display <span className="mx-2 text-white/25">/</span> {now?.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}</span></div>
    </Widget>
  )
}

/* ---------- Agents ---------- */
export function AgentsWidget() {
  const [answered, setAnswered] = useState<null | 'allow' | 'deny'>(null)
  const [reply, setReply] = useState('')
  return (
    <Widget className="flex flex-col px-[28px] pb-[24px] pt-[28px]">
      <WidgetHeader
        icon={<Bot />}
        label="Agents"
        title={<span className="text-[22px]">{answered ? '0' : '1'} needs you · 1 working · 1 done</span>}
      />
      <div className="mt-[22px] flex min-h-0 flex-1 flex-col gap-[12px]">
        {!answered && (
          <div className="rounded-[22px] border border-[#f2b53a]/45 bg-[#2a2210] p-[22px]">
            <div className="text-[16px] text-white/55">portfolio-site wants to run</div>
            <div className="text-[16px] text-white/45">Push the mobile hero fix to main</div>
            <div className="dk-mono mt-[6px] text-[24px] font-bold">git push origin main</div>
            <div className="mt-[16px] flex items-center gap-[10px]">
              <input
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                placeholder="Type what to do instead, then Deny"
                aria-label="Reply to agent"
                className="h-[64px] min-w-0 flex-1 rounded-[16px] bg-black/30 px-[18px] text-[17px] outline-none placeholder:text-white/30"
              />
              <button type="button" className="h-[64px] rounded-[16px] bg-white/[0.06] px-[26px] text-[19px] font-semibold text-white/70">
                Edit
              </button>
              <button
                type="button"
                onClick={() => setAnswered('deny')}
                className="h-[64px] rounded-[16px] bg-white/[0.08] px-[26px] text-[19px] font-semibold"
              >
                Deny
              </button>
              <button
                type="button"
                onClick={() => setAnswered('allow')}
                className="h-[64px] rounded-[16px] bg-[#46d4bb] px-[34px] text-[19px] font-bold text-[#06201b]"
              >
                Allow
              </button>
            </div>
          </div>
        )}
        {[
          { n: 'portfolio-site', s: answered ? (answered === 'allow' ? 'Pushed to main' : 'Denied') : 'Needs you · Bash · git push origin main', t: 'just now', c: answered ? '#8b8d94' : '#f2b53a' },
          { n: 'stream-overlay', s: 'Done · The sub goal bar is live, and all 24 tests pass.', t: '3m ago', c: '#3fd07a' },
          { n: 'clip-bot', s: 'Agent · Write tests for !clip', t: 'just now', c: '#f2812f' },
        ].map((r) => (
          <div key={r.n} className="flex items-center gap-[14px] rounded-[18px] bg-white/[0.04] px-[20px] py-[16px]">
            <span className="size-[10px] rounded-full" style={{ background: r.c }} />
            <div className="min-w-0 flex-1 text-[18px]">
              <span className="font-bold" style={{ color: r.c }}>
                {r.n}
              </span>{' '}
              <span className="text-white/60">{r.s}</span>
            </div>
            <span className="text-[14px] text-white/30">{r.t}</span>
          </div>
        ))}
      </div>
    </Widget>
  )
}

/* ---------- Friends ---------- */
const FRIENDS = [
  { game: 'Counter-Strike 2', img: '/dk/cs2.png', tint: '#c9761a', people: [['neonwolf', '#4d7bff'], ['kairo', '#f0504f'], ['tessa_gg', '#2fc4a8']] },
  { game: "Baldur's Gate 3", img: null, tint: '#3b4f8a', people: [['ollie', '#f2b53a'], ['drift', '#8a6bff']] },
  { game: 'Elden Ring', img: null, tint: '#8a6a2a', people: [['NovaFrag', '#3fd07a']] },
]

export function FriendsWidget() {
  return (
    <Widget className="flex flex-col px-[26px] pb-[22px] pt-[26px]">
      <div className="flex items-center gap-[14px]">
        <h2 className="text-[30px] font-bold">Friends</h2>
        <span className="rounded-[10px] bg-[#3fd07a]/15 px-[12px] py-[5px] text-[15px] font-semibold text-[#3fd07a]">
          6 in game · 2 online
        </span>
      </div>
      <div className="dk-noscroll mt-[18px] flex min-h-0 flex-1 flex-col gap-[14px] overflow-y-auto">
        {FRIENDS.map((g) => (
          <div key={g.game} className="overflow-hidden rounded-[22px] bg-[#1a1b21]">
            <div
              className="relative h-[84px] px-[20px] pt-[44px] text-[22px] font-bold"
              style={{ background: `linear-gradient(135deg, ${g.tint}, #14151a)` }}
            >
              {g.img && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={g.img} alt="" className="absolute inset-0 size-full object-cover opacity-45" />
              )}
              <span className="relative">{g.game}</span>
            </div>
            <div className="grid grid-cols-2 gap-x-[16px] gap-y-[10px] p-[16px]">
              {g.people.map(([name, color]) => (
                <div key={name} className="flex items-center gap-[12px]">
                  <span
                    className="flex size-[44px] items-center justify-center rounded-full border-[3px] border-[#3fd07a] text-[17px] font-bold"
                    style={{ background: color }}
                  >
                    {name[0].toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1 leading-tight">
                    <div className="truncate text-[18px] font-semibold">{name}</div>
                    <div className="text-[13px] text-white/40">In game</div>
                  </div>
                  <button type="button" className="rounded-full bg-[#2f86ff] px-[18px] py-[7px] text-[15px] font-bold">
                    Join
                  </button>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Widget>
  )
}

/* ---------- Clock ---------- */
export function ClockWidget() {
  const tick = useTick(1000)
  const { timezone, timeFormat } = useDevice()
  const [now, setNow] = useState<Date | null>(null)
  useEffect(() => setNow(new Date()), [tick])
  const tzOpt = timezone && timezone !== 'auto' ? { timeZone: timezone } : {}
  const hour12 = timeFormat === '12h'
  const parts = now
    ? new Intl.DateTimeFormat('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12,
        ...tzOpt,
      }).formatToParts(now)
    : []
  const getPart = (t: string) => parts.find((p) => p.type === t)?.value ?? '00'
  const hh = now ? getPart('hour') : '--'
  const mm = now ? getPart('minute') : '--'
  const ss = now ? getPart('second') : '--'
  const dayPeriod = hour12 && now ? parts.find((p) => p.type === 'dayPeriod')?.value : undefined
  return (
    <Widget className="flex flex-col items-center justify-center bg-[#14151a]">
      <div className="text-[13px] font-semibold uppercase tracking-[0.3em] text-white/40">
        {now ? now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', ...tzOpt }) : ''}
      </div>
      <div className="mt-[10px] text-[190px] font-bold leading-none tracking-[-0.04em] tabular-nums">
        {hh}
        <span style={{ animation: 'dk-blink 1s steps(1) infinite' }} className="text-white/35">
          :
        </span>
        {mm}
      </div>
      <div className="text-[44px] font-medium tabular-nums text-white/35">
        {ss}
        {dayPeriod && <span className="ml-[12px] text-[28px] uppercase text-white/45">{dayPeriod}</span>}
      </div>
    </Widget>
  )
}

/* ---------- Calendar ---------- */
export function CalendarWidget() {
  const events = [
    { t: '10:00', n: 'Sponsor call', c: '#4d7bff' },
    { t: '13:30', n: 'Edit highlights', c: '#2fc4a8' },
    { t: '19:00', n: 'Go live · Ranked grind', c: '#f0504f' },
    { t: '21:30', n: 'Community game night', c: '#f2b53a' },
  ]
  return (
    <Widget className="flex flex-col px-[28px] pb-[24px] pt-[30px]">
      <WidgetHeader icon={<CalendarDays />} label="Calendar" title="Today" />
      <div className="mt-[24px] flex flex-1 flex-col gap-[12px]">
        {events.map((e) => (
          <div key={e.n} className="flex flex-1 items-center gap-[18px] rounded-[20px] bg-white/[0.04] px-[20px]">
            <span className="h-[44px] w-[6px] rounded-full" style={{ background: e.c }} />
            <div>
              <div className="text-[22px] font-bold">{e.n}</div>
              <div className="text-[15px] text-white/40">{e.t}</div>
            </div>
          </div>
        ))}
      </div>
    </Widget>
  )
}

/* ---------- Countdown ---------- */
export function CountdownWidget() {
  const [left, setLeft] = useState(300)
  const [running, setRunning] = useState(true)
  useEffect(() => {
    if (!running) return
    const id = setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000)
    return () => clearInterval(id)
  }, [running])
  const m = Math.floor(left / 60)
  const s = left % 60
  return (
    <Widget className="flex flex-col px-[28px] pb-[28px] pt-[30px]">
      <WidgetHeader icon={<Timer />} label="Countdown" title="Starting soon" />
      <div className="flex flex-1 items-center justify-center text-[150px] font-bold leading-none tabular-nums tracking-[-0.03em]">
        {m}:{s.toString().padStart(2, '0')}
      </div>
      <div className="flex gap-[12px]">
        <Pressable
          onPress={() => setRunning((r) => !r)}
          label={running ? 'Pause' : 'Resume'}
          className="flex h-[78px] flex-1 items-center justify-center gap-[10px] rounded-[22px] bg-[#1b1c22] text-[22px] font-bold"
        >
          {running ? <Pause className="size-[24px]" /> : <Play className="size-[24px]" />}
          {running ? 'Pause' : 'Resume'}
        </Pressable>
        <Pressable
          onPress={() => setLeft(300)}
          label="Reset"
          className="flex h-[78px] flex-1 items-center justify-center gap-[10px] rounded-[22px] bg-[#1b1c22] text-[22px] font-bold"
        >
          <RotateCcw className="size-[24px]" />
          Reset
        </Pressable>
      </div>
    </Widget>
  )
}

/* ---------- Crypto ---------- */
type CryptoCoin = {
  id: string
  symbol: string
  name: string
  image?: string | null
  color: string
  price: number
  change24h: number
  currencySymbol?: string
}

type SearchResult = {
  id: string
  symbol: string
  name: string
  thumb?: string | null
}

function formatCryptoPrice(price: number, sym = '$') {
  if (price >= 100) return `${sym}${price.toLocaleString(undefined, { maximumFractionDigits: 0 })}`
  if (price >= 1) return `${sym}${price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  return `${sym}${price.toFixed(4)}`
}

export function CryptoWidget() {
  const { cryptoCoins, cryptoCurrency, set } = useDevice()
  const ids = cryptoCoins?.length ? cryptoCoins : ['bitcoin', 'ethereum', 'solana', 'ripple', 'dogecoin']
  const currency = cryptoCurrency || 'usd'

  const [coins, setCoins] = useState<CryptoCoin[]>([])
  const [live, setLive] = useState(false)
  const [loading, setLoading] = useState(true)
  const [adding, setAdding] = useState(false)
  const [draft, setDraft] = useState('')
  const [searchResults, setSearchResults] = useState<SearchResult[]>([])
  const [searching, setSearching] = useState(false)

  const fetchPrices = async (idList: string[], vs: string, force = false) => {
    const query = `ids=${encodeURIComponent(idList.join(','))}&vs=${encodeURIComponent(vs)}${force ? '&refresh=1' : ''}`
    for (const base of getApiCandidatesLocal()) {
      try {
        const res = await fetch(`${base}/api/crypto?${query}`, {
          cache: 'no-store',
          signal: AbortSignal.timeout(5500),
        })
        if (!res.ok) continue
        const data = await res.json()
        if (Array.isArray(data?.coins) && data.coins.length > 0) {
          setCoins(data.coins)
          setLive(Boolean(data.live))
          setLoading(false)
          return
        }
      } catch {}
    }
    setLoading(false)
  }

  useEffect(() => {
    void fetchPrices(ids, currency)
    const id = setInterval(() => void fetchPrices(ids, currency), 15000)
    return () => clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids.join(','), currency])

  useEffect(() => {
    const q = draft.trim()
    if (!adding || q.length < 1) {
      setSearchResults([])
      return
    }
    const timer = setTimeout(async () => {
      setSearching(true)
      for (const base of getApiCandidatesLocal()) {
        try {
          const res = await fetch(`${base}/api/crypto/search?q=${encodeURIComponent(q)}`, {
            cache: 'no-store',
            signal: AbortSignal.timeout(4500),
          })
          if (!res.ok) continue
          const data = await res.json()
          setSearchResults(Array.isArray(data?.results) ? data.results : [])
          break
        } catch {}
      }
      setSearching(false)
    }, 250)
    return () => clearTimeout(timer)
  }, [draft, adding])

  const addCoinId = (coinId: string) => {
    if (!ids.includes(coinId)) {
      set({ cryptoCoins: [...ids, coinId] })
    }
    setDraft('')
    setSearchResults([])
    setAdding(false)
  }

  const removeCoinId = (coinId: string) => {
    if (ids.length <= 1) return
    setCoins((prev) => prev.filter((c) => c.id !== coinId))
    set({ cryptoCoins: ids.filter((c) => c !== coinId) })
  }

  return (
    <Widget className="flex flex-col px-[28px] pb-[24px] pt-[30px]">
      <WidgetHeader
        icon={<TrendingUp />}
        label={live ? `Crypto · ${currency.toUpperCase()} · 15s` : 'Crypto'}
        title="Markets"
        dot={live}
        right={
          <div className="flex items-center gap-[8px]">
            <button
              type="button"
              aria-label="Add crypto coin"
              onClick={() => setAdding((v) => !v)}
              className={cn(
                'flex size-[44px] items-center justify-center rounded-full transition-colors active:scale-95',
                adding ? 'bg-[#46d4bb] text-[#071c18]' : 'bg-white/[0.05] text-white/70 hover:bg-white/10',
              )}
            >
              {adding ? <X className="size-[18px]" /> : <Plus className="size-[18px]" />}
            </button>
            <button
              type="button"
              aria-label="Refresh prices"
              onClick={() => void fetchPrices(ids, currency, true)}
              className="flex size-[44px] items-center justify-center rounded-full bg-white/[0.05] text-white/60 transition-colors hover:bg-white/10 active:scale-95"
            >
              <RotateCcw className="size-[18px]" />
            </button>
          </div>
        }
      />

      {adding && (
        <div className="mt-[14px] rounded-[18px] border border-white/10 bg-[#1a1b21] p-[12px]">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Search any coin (e.g. Bitcoin, Kaspa, Pepe, Monero)"
            aria-label="Search cryptocurrency"
            className="h-[42px] w-full rounded-[12px] bg-black/40 px-[14px] text-[15px] text-white outline-none placeholder:text-white/35"
          />
          {searching && <div className="mt-[8px] px-[4px] text-[12px] text-white/40">Searching…</div>}
          {searchResults.length > 0 && (
            <div className="dk-noscroll mt-[8px] flex max-h-[180px] flex-col gap-[4px] overflow-y-auto">
              {searchResults.map((r) => {
                const added = ids.includes(r.id)
                return (
                  <button
                    key={r.id}
                    type="button"
                    disabled={added}
                    onClick={() => addCoinId(r.id)}
                    className="flex items-center gap-[10px] rounded-[12px] px-[10px] py-[8px] text-left transition-colors hover:bg-white/[0.08] disabled:opacity-40"
                  >
                    {r.thumb && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={r.thumb} alt="" className="size-[24px] rounded-full" />
                    )}
                    <span className="font-bold text-white">{r.symbol}</span>
                    <span className="min-w-0 flex-1 truncate text-[13px] text-white/55">{r.name}</span>
                    <span className="text-[12px] font-semibold text-[#46d4bb]">{added ? 'Added' : '+ Add'}</span>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      )}

      <div className="dk-noscroll mt-[18px] flex min-h-0 flex-1 flex-col gap-[10px] overflow-y-auto">
        {coins.length > 0 ? (
          coins.map((c) => {
            const ch = Number(c.change24h || 0)
            return (
              <div key={c.id} className="group flex min-h-[68px] flex-1 items-center gap-[16px] rounded-[20px] bg-white/[0.04] px-[20px]">
                {c.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={c.image} alt={c.symbol} className="size-[44px] shrink-0 rounded-full object-cover" />
                ) : (
                  <span className="flex size-[44px] shrink-0 items-center justify-center rounded-full text-[16px] font-bold text-black" style={{ background: c.color }}>
                    {c.symbol[0]}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <div className="text-[22px] font-bold leading-none">{c.symbol}</div>
                  <div className="mt-[4px] truncate text-[13px] text-white/40">{c.name}</div>
                </div>
                <div className="text-right">
                  <div className="text-[22px] font-semibold tabular-nums">{formatCryptoPrice(c.price, c.currencySymbol || '$')}</div>
                  <div className={cn('text-[14px] font-semibold tabular-nums', ch >= 0 ? 'text-[#3fd07a]' : 'text-[#f0504f]')}>
                    {ch >= 0 ? '+' : ''}
                    {ch.toFixed(2)}%
                  </div>
                </div>
                {ids.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Remove ${c.symbol}`}
                    onClick={() => removeCoinId(c.id)}
                    className="ml-[4px] rounded-full p-[6px] text-white/25 transition-colors hover:bg-white/10 hover:text-white/80"
                  >
                    <X className="size-[16px]" />
                  </button>
                )}
              </div>
            )
          })
        ) : (
          <div className="flex flex-1 items-center justify-center rounded-[20px] bg-white/[0.03] text-[16px] text-white/45">
            {loading ? 'Fetching live prices…' : 'Markets unavailable · Tap refresh'}
          </div>
        )}
      </div>
    </Widget>
  )
}

/* ---------- Decision ---------- */
export function DecisionWidget() {
  const options = ['Ranked', 'Just chatting', 'Co-op night', 'Horror game']
  const [pick, setPick] = useState<number | null>(null)
  const [spinning, setSpinning] = useState(false)
  const roll = () => {
    setSpinning(true)
    let n = 0
    const id = setInterval(() => {
      setPick(Math.floor(Math.random() * options.length))
      if (++n > 14) {
        clearInterval(id)
        setSpinning(false)
      }
    }, 90)
  }
  return (
    <Widget className="flex flex-col px-[28px] pb-[28px] pt-[30px]">
      <WidgetHeader icon={<Dices />} label="Decision" title="What should I play?" />
      <div className="mt-[24px] grid flex-1 grid-cols-2 gap-[12px]">
        {options.map((o, i) => (
          <div
            key={o}
            className={cn(
              'flex items-center justify-center rounded-[22px] bg-[#1b1c22] text-[26px] font-bold transition-all',
              pick === i && 'bg-[#f2b53a] text-black',
            )}
          >
            {o}
          </div>
        ))}
      </div>
      <Pressable
        onPress={roll}
        label="Roll"
        className="mt-[14px] flex h-[78px] items-center justify-center rounded-[22px] bg-white text-[24px] font-bold text-black"
      >
        {spinning ? 'Rolling…' : 'Decide for me'}
      </Pressable>
    </Widget>
  )
}

/* ---------- Clips ---------- */
export function ClipsWidget() {
  const clips = [
    { n: 'clip_0142', d: '0:30', t: 'Just now', img: '/dk/wing_7.6.png' },
    { n: 'clip_0141', d: '0:24', t: '12m ago', img: '/dk/wing_9.6.png' },
    { n: 'clip_0140', d: '0:45', t: '1h ago', img: '/dk/dune1.webp' },
    { n: 'clip_0139', d: '0:18', t: '2h ago', img: '/dk/dune2.webp' },
  ]
  return (
    <Widget className="flex flex-col px-[28px] pb-[24px] pt-[30px]">
      <WidgetHeader icon={<History />} label="Clips" title="Recent clips" />
      <div className="mt-[22px] grid min-h-0 flex-1 grid-cols-2 gap-[12px]">
        {clips.map((c) => (
          <Pressable key={c.n} label={`Play ${c.n}`} className="rounded-[20px] bg-[#1b1c22]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={c.img} alt="" className="absolute inset-0 size-full object-cover" draggable={false} />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 to-transparent" />
            <span className="absolute right-[12px] top-[12px] rounded-[8px] bg-black/60 px-[8px] py-[3px] text-[13px] font-semibold">{c.d}</span>
            <div className="absolute bottom-[12px] left-[16px] leading-tight">
              <div className="text-[19px] font-bold">{c.n}</div>
              <div className="text-[13px] text-white/60">{c.t}</div>
            </div>
          </Pressable>
        ))}
      </div>
    </Widget>
  )
}

export const _unused = { Clock, Users }
