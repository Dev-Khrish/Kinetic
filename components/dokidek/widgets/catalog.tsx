'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity,
  ArrowLeft,
  Clipboard,
  Code2,
  Copy,
  ExternalLink,
  Focus,
  Gift,
  Monitor,
  Newspaper,
  Palette,
  Pause,
  Play,
  RefreshCw,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Timer,
  Wind,
  type LucideIcon,
} from 'lucide-react'
import { Widget, WidgetHeader } from '../ui'
import { cn } from '@/lib/utils'

export type CatalogWidgetId =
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

const CATALOG: Record<CatalogWidgetId, { title: string; label: string; icon: LucideIcon; color: string; detail: string }> = {
  aim: { title: 'Aim Trainer', label: 'AIM', icon: Focus, color: '#4d8bff', detail: 'Warm-up · 60 seconds' },
  airquality: { title: 'Air quality', label: 'ENVIRONMENT', icon: Wind, color: '#37cfa5', detail: 'Indoor · Updated just now' },
  cards: { title: 'Cards', label: 'QUICK ACCESS', icon: Sparkles, color: '#43c7b0', detail: 'Your shortcuts, one tap away' },
  clipboard: { title: 'Clipboard', label: 'PC ↔ PHONE', icon: Clipboard, color: '#d9ae54', detail: 'Tap any item to paste on Windows' },
  colours: { title: 'Colours', label: 'PICKER', icon: Palette, color: '#be82f5', detail: 'Saved palette' },
  deals: { title: 'Free & Deals', label: 'DISCOVER', icon: Gift, color: '#f2b53a', detail: 'Hand-picked for your library' },
  devtools: { title: 'Dev Toolbox', label: 'DEVELOPER', icon: Code2, color: '#53a6ff', detail: 'Quick utilities' },
  endtask: { title: 'End Task', label: 'WINDOWS SYSTEM', icon: ShieldCheck, color: '#f36d66', detail: 'Open applications' },
  focus: { title: 'Focus', label: 'DEEP WORK', icon: Timer, color: '#43c7b0', detail: 'A little quiet goes a long way' },
  hackernews: { title: 'News', label: 'LIVE FEED', icon: Newspaper, color: '#ff884d', detail: 'Auto-updating world & tech news' },
}

type NewsStory = {
  id: string
  title: string
  url: string
  summary?: string
  source: string
  category: string
  publishedAt: number
}

type ProcessItem = { name: string; title?: string | null; memoryMb: number; count: number }

function getApiCandidates(): string[] {
  if (typeof window === 'undefined') return ['']
  if (window.location.hostname === 'appassets.androidplatform.net' || window.location.protocol === 'file:') {
    return ['http://127.0.0.1:3000', 'http://192.168.1.2:3000']
  }
  return ['']
}

function FocusTimer() {
  const [running, setRunning] = useState(false)
  const [seconds, setSeconds] = useState(25 * 60)
  useEffect(() => {
    if (!running || seconds === 0) return
    const interval = window.setInterval(() => setSeconds((value) => Math.max(0, value - 1)), 1000)
    return () => window.clearInterval(interval)
  }, [running, seconds])
  const minutes = Math.floor(seconds / 60).toString().padStart(2, '0')
  const remainder = (seconds % 60).toString().padStart(2, '0')
  return (
    <Widget className="flex flex-col px-[28px] pb-[26px] pt-[28px]">
      <WidgetHeader icon={<Timer />} label="DEEP WORK" title="Focus session" />
      <div className="mt-[22px] flex flex-1 flex-col items-center justify-center rounded-[22px] bg-[#1b1c22]">
        <div className="text-[170px] font-semibold leading-none tracking-[-0.06em] tabular-nums">{minutes}:{remainder}</div>
        <div className="mt-[12px] text-[18px] text-white/45">25 min focus · 5 min break</div>
      </div>
      <button type="button" onClick={() => setRunning((value) => !value)} className="mt-[14px] flex h-[68px] items-center justify-center gap-[10px] rounded-[18px] bg-[#46d4bb] text-[20px] font-bold text-[#071c18] transition-transform active:scale-[0.98]">
        {running ? <Pause /> : <Play />} {running ? 'Pause session' : 'Start focus'}
      </button>
    </Widget>
  )
}

function EndTaskWidget() {
  const [processes, setProcesses] = useState<ProcessItem[]>([])
  const [loading, setLoading] = useState(true)
  const [advanced, setAdvanced] = useState(false)
  const [killing, setKilling] = useState<string | null>(null)
  const [apiBase, setApiBase] = useState('')

  const refresh = useCallback(async (modeOverride?: boolean) => {
    const useAdv = modeOverride ?? advanced
    setLoading(true)
    for (const base of getApiCandidates()) {
      try {
        const res = await fetch(`${base}/api/processes?mode=${useAdv ? 'advanced' : 'apps'}`, {
          cache: 'no-store',
          signal: AbortSignal.timeout(6000),
        })
        if (!res.ok) continue
        const data = await res.json()
        setApiBase(base)
        setProcesses(Array.isArray(data.processes) ? data.processes : [])
        setLoading(false)
        return
      } catch {}
    }
    setLoading(false)
  }, [advanced])

  useEffect(() => {
    void refresh()
    const id = setInterval(() => void refresh(), 7000)
    return () => clearInterval(id)
  }, [refresh])

  const killProcess = async (name: string) => {
    setKilling(name)
    try {
      const res = await fetch(`${apiBase}/api/processes/kill`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      })
      if (res.ok) {
        setProcesses((prev) => prev.filter((p) => p.name !== name))
      }
    } catch {}
    setKilling(null)
    void refresh()
  }

  const fmtMem = (mb: number) => (mb >= 1024 ? `${(mb / 1024).toFixed(1)} GB` : `${mb} MB`)

  return (
    <Widget className="flex flex-col px-[28px] pb-[24px] pt-[28px]">
      <WidgetHeader
        icon={<ShieldCheck />}
        label={advanced ? 'ADVANCED PROCESSES' : 'OPEN APPS'}
        title="End Task"
        right={
          <div className="flex items-center gap-[8px]">
            <button
              type="button"
              onClick={() => {
                const next = !advanced
                setAdvanced(next)
                void refresh(next)
              }}
              className={cn(
                'flex h-[42px] items-center gap-[6px] rounded-full px-[14px] text-[13px] font-semibold transition-colors',
                advanced ? 'bg-[#f36d66] text-white' : 'bg-white/[0.06] text-white/70 hover:bg-white/[0.12]',
              )}
            >
              <SlidersHorizontal className="size-[15px]" />
              Advanced
            </button>
            <button
              type="button"
              aria-label="Refresh processes"
              onClick={() => void refresh()}
              className="flex size-[42px] items-center justify-center rounded-full bg-white/[0.06] text-white/70 hover:bg-white/[0.12]"
            >
              <RefreshCw className={`size-[18px] ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        }
      />
      <div className="dk-noscroll mt-[18px] flex min-h-0 flex-1 flex-col gap-[10px] overflow-y-auto">
        {processes.length > 0 ? (
          processes.map((proc) => (
            <div key={proc.name} className="flex shrink-0 items-center gap-[16px] rounded-[18px] bg-[#1b1c22] px-[18px] py-[14px]">
              <Activity className="size-[20px] shrink-0 text-[#f36d66]" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[18px] font-semibold">
                  {proc.name}
                  {proc.count > 1 && <span className="ml-[8px] text-[13px] font-normal text-white/40">({proc.count})</span>}
                </div>
                <div className="truncate text-[13px] text-white/40">
                  {fmtMem(proc.memoryMb)}{proc.title ? ` · ${proc.title}` : ''}
                </div>
              </div>
              <button
                type="button"
                disabled={killing === proc.name}
                onClick={() => void killProcess(proc.name)}
                className="shrink-0 rounded-[12px] bg-white/[0.06] px-[15px] py-[9px] text-[14px] font-semibold text-white/75 transition-colors hover:bg-[#f36d66]/25 hover:text-white disabled:opacity-40"
              >
                {killing === proc.name ? 'Ending…' : 'End'}
              </button>
            </div>
          ))
        ) : (
          <div className="flex flex-1 items-center justify-center rounded-[18px] bg-[#1b1c22] text-[16px] text-white/45">
            {loading ? 'Loading open apps…' : 'No open apps found'}
          </div>
        )}
      </div>
      <div className="mt-[10px] text-[13px] text-white/35">
        {advanced ? `Showing all background & system processes (${processes.length})` : `Showing top open apps (${processes.length}) · Tap Advanced for background tasks`}
      </div>
    </Widget>
  )
}

function ClipboardWidget() {
  const [history, setHistory] = useState<string[]>([])
  const [draft, setDraft] = useState('')
  const [statusIdx, setStatusIdx] = useState<{ idx: number; msg: string } | null>(null)
  const [apiBase, setApiBase] = useState('')

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('kinetic-clipboard-history') || '[]')
      if (Array.isArray(saved)) setHistory(saved)
    } catch {}
  }, [])

  const pushHistory = useCallback((text: string) => {
    const clean = text.trim()
    if (!clean) return
    setHistory((prev) => {
      const next = [clean, ...prev.filter((item) => item !== clean)].slice(0, 10)
      try {
        localStorage.setItem('kinetic-clipboard-history', JSON.stringify(next))
      } catch {}
      return next
    })
  }, [])

  const fetchPcClipboard = useCallback(async () => {
    for (const base of getApiCandidates()) {
      try {
        const res = await fetch(`${base}/api/clipboard`, { cache: 'no-store', signal: AbortSignal.timeout(4000) })
        if (!res.ok) continue
        setApiBase(base)
        const data = await res.json()
        if (typeof data.text === 'string' && data.text.trim()) {
          pushHistory(data.text)
        }
        return
      } catch {}
    }
  }, [pushHistory])

  useEffect(() => {
    void fetchPcClipboard()
    const id = setInterval(() => void fetchPcClipboard(), 5000)
    return () => clearInterval(id)
  }, [fetchPcClipboard])

  const pasteOnWindows = async (value: string, idx: number) => {
    setStatusIdx({ idx, msg: 'Pasting…' })
    try {
      const res = await fetch(`${apiBase}/api/clipboard/paste`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: value }),
      })
      setStatusIdx({ idx, msg: res.ok ? 'Pasted to PC!' : 'Failed' })
    } catch {
      setStatusIdx({ idx, msg: 'Offline' })
    }
    window.setTimeout(() => setStatusIdx(null), 1300)
  }

  const copyLocal = (value: string, idx: number) => {
    void navigator.clipboard?.writeText(value)
    setStatusIdx({ idx, msg: 'Copied' })
    window.setTimeout(() => setStatusIdx(null), 1100)
  }

  return (
    <Widget className="flex flex-col px-[28px] pb-[24px] pt-[28px]">
      <WidgetHeader
        icon={<Clipboard />}
        label="TAP TO PASTE ON WINDOWS"
        title="Clipboard"
        right={
          <button
            type="button"
            aria-label="Sync PC clipboard"
            onClick={() => void fetchPcClipboard()}
            className="flex size-[44px] items-center justify-center rounded-full bg-white/[0.06] text-white/70 hover:bg-white/[0.12]"
          >
            <RefreshCw className="size-[18px]" />
          </button>
        }
      />
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const val = draft.trim()
          if (!val) return
          pushHistory(val)
          void pasteOnWindows(val, 0)
          setDraft('')
        }}
        className="mt-[16px] flex items-center gap-[8px] rounded-[16px] bg-[#1b1c22] p-[8px]"
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Type & paste directly into Windows..."
          className="min-w-0 flex-1 bg-transparent px-[10px] text-[15px] text-white outline-none placeholder:text-white/35"
        />
        <button
          type="submit"
          className="flex h-[38px] shrink-0 items-center gap-[6px] rounded-[11px] bg-[#d9ae54] px-[12px] text-[13px] font-bold text-[#1a1406]"
          aria-label="Paste on Windows"
        >
          <Send className="size-[14px]" />
          Paste
        </button>
      </form>
      <div className="dk-noscroll mt-[12px] flex min-h-0 flex-1 flex-col gap-[10px] overflow-y-auto">
        {history.length > 0 ? (
          history.map((value, index) => (
            <div
              key={`${index}-${value.slice(0, 20)}`}
              className="group flex shrink-0 items-center gap-[12px] rounded-[16px] bg-[#1b1c22] px-[16px] py-[12px] transition-colors hover:bg-[#24262d]"
            >
              <button
                type="button"
                onClick={() => void pasteOnWindows(value, index)}
                className="flex min-w-0 flex-1 items-center gap-[14px] text-left"
              >
                <span className="grid size-[36px] shrink-0 place-items-center rounded-[10px] bg-white/[0.06] text-[13px] font-bold text-white/55">
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1 truncate text-[16px] text-white/90">{value}</span>
                <span className="shrink-0 rounded-[9px] bg-[#d9ae54]/15 px-[10px] py-[5px] text-[12px] font-semibold text-[#d9ae54]">
                  {statusIdx?.idx === index ? statusIdx.msg : 'Paste'}
                </span>
              </button>
              <button
                type="button"
                title="Copy locally"
                onClick={() => copyLocal(value, index)}
                className="flex size-[32px] shrink-0 items-center justify-center rounded-[9px] text-white/30 hover:bg-white/[0.08] hover:text-white/80"
              >
                <Copy className="size-[15px]" />
              </button>
            </div>
          ))
        ) : (
          <div className="flex flex-1 items-center justify-center rounded-[16px] bg-[#1b1c22] text-[15px] text-white/40">
            Copy anything on PC or type above to paste
          </div>
        )}
      </div>
    </Widget>
  )
}

function relativeTime(ts: number): string {
  const mins = Math.max(1, Math.floor((Date.now() - ts) / 60000))
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

const NEWS_CATEGORIES = ['All', 'World', 'Tech', 'Business'] as const

function NewsWidget() {
  const [stories, setStories] = useState<NewsStory[]>([])
  const [loading, setLoading] = useState(true)
  const [category, setCategory] = useState<(typeof NEWS_CATEGORIES)[number]>('All')
  const [visibleCount, setVisibleCount] = useState(14)
  const [selected, setSelected] = useState<NewsStory | null>(null)
  const [articleParagraphs, setArticleParagraphs] = useState<string[]>([])
  const [articleLoading, setArticleLoading] = useState(false)
  const [openStatus, setOpenStatus] = useState<string | null>(null)
  const [apiBase, setApiBase] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)

  const refresh = useCallback(async (force = false) => {
    setLoading(true)
    for (const base of getApiCandidates()) {
      try {
        const res = await fetch(`${base}/api/news${force ? '?refresh=1' : ''}`, {
          cache: 'no-store',
          signal: AbortSignal.timeout(7000),
        })
        if (!res.ok) continue
        setApiBase(base)
        const data = await res.json()
        if (Array.isArray(data.stories)) setStories(data.stories)
        setLoading(false)
        return
      } catch {}
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    void refresh(false)
    const id = setInterval(() => void refresh(false), 30_000)
    return () => clearInterval(id)
  }, [refresh])

  const filtered = useMemo(
    () => (category === 'All' ? stories : stories.filter((s) => s.category === category)),
    [stories, category],
  )
  const visibleStories = filtered.slice(0, visibleCount)

  const handleScroll = () => {
    const el = scrollRef.current
    if (!el) return
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 120) {
      setVisibleCount((c) => Math.min(filtered.length, c + 12))
    }
  }

  const openStory = async (story: NewsStory) => {
    setSelected(story)
    setOpenStatus(null)
    setArticleParagraphs([])
    setArticleLoading(true)
    const bases = apiBase ? [apiBase] : getApiCandidates()
    for (const base of bases) {
      try {
        const res = await fetch(`${base}/api/news/article?url=${encodeURIComponent(story.url)}`, {
          signal: AbortSignal.timeout(6500),
        })
        if (!res.ok) continue
        const data = await res.json()
        if (Array.isArray(data.paragraphs)) setArticleParagraphs(data.paragraphs)
        break
      } catch {}
    }
    setArticleLoading(false)
  }

  const openOnWindows = async (url: string) => {
    setOpenStatus('Opening on Windows…')
    const bases = apiBase ? [apiBase, ...getApiCandidates().filter((b) => b !== apiBase)] : getApiCandidates()
    for (const base of bases) {
      try {
        const res = await fetch(`${base}/api/open-url`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url }),
        })
        if (res.ok) {
          setOpenStatus('Opened on Windows!')
          window.setTimeout(() => setOpenStatus(null), 2000)
          return
        }
      } catch {}
    }
    setOpenStatus('Could not open on PC')
    window.setTimeout(() => setOpenStatus(null), 2000)
  }

  if (selected) {
    return (
      <Widget className="flex flex-col px-[28px] pb-[24px] pt-[28px]">
        <div className="flex items-center justify-between gap-[12px]">
          <button
            type="button"
            onClick={() => {
              setSelected(null)
              setOpenStatus(null)
              setArticleParagraphs([])
            }}
            className="flex items-center gap-[8px] rounded-full bg-white/[0.08] px-[16px] py-[9px] text-[14px] font-semibold text-white hover:bg-white/[0.16]"
          >
            <ArrowLeft className="size-[16px]" />
            Back
          </button>
          <span className="rounded-full bg-[#ff884d]/15 px-[12px] py-[5px] text-[12px] font-bold text-[#ff884d]">
            {selected.source} · {relativeTime(selected.publishedAt)}
          </span>
        </div>

        <div className="mt-[16px] flex min-h-0 flex-1 flex-col rounded-[22px] bg-[#1b1c22] p-[20px]">
          <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/40">{selected.category}</div>
          <h3 className="mt-[6px] text-[22px] font-bold leading-snug text-white">{selected.title}</h3>

          <div className="dk-noscroll mt-[14px] min-h-0 flex-1 space-y-[10px] overflow-y-auto pr-[4px] text-[15px] leading-relaxed text-white/75">
            {articleParagraphs.length > 0 ? (
              articleParagraphs.map((p, idx) => <p key={idx}>{p}</p>)
            ) : (
              <>
                {selected.summary && <p>{selected.summary}</p>}
                {articleLoading && <p className="text-[13px] text-white/40">Loading full article…</p>}
              </>
            )}
          </div>

          <div className="mt-[14px] flex items-center gap-[10px] border-t border-white/[0.07] pt-[14px]">
            <button
              type="button"
              onClick={() => void openOnWindows(selected.url)}
              className="flex flex-1 items-center justify-center gap-[8px] rounded-[14px] bg-[#ff884d] px-[18px] py-[13px] text-[15px] font-bold text-[#1c0c04] transition-transform active:scale-[0.98]"
            >
              <Monitor className="size-[18px]" />
              {openStatus || 'Open on Windows PC'}
            </button>
          </div>
        </div>
      </Widget>
    )
  }

  return (
    <Widget className="flex flex-col px-[28px] pb-[24px] pt-[28px]">
      <WidgetHeader
        icon={<Newspaper />}
        label="LIVE · AUTO-UPDATING"
        title="News"
        right={
          <button
            type="button"
            aria-label="Refresh News"
            onClick={() => void refresh(true)}
            className="flex size-[44px] items-center justify-center rounded-full bg-white/[0.06] text-white/70 hover:bg-white/[0.12]"
          >
            <RefreshCw className={`size-[18px] ${loading ? 'animate-spin' : ''}`} />
          </button>
        }
      />
      <div className="mt-[14px] flex items-center gap-[8px]">
        {NEWS_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              setCategory(cat)
              setVisibleCount(14)
            }}
            className={cn(
              'rounded-full px-[14px] py-[6px] text-[13px] font-semibold transition-colors',
              category === cat ? 'bg-[#ff884d] text-[#1c0c04]' : 'bg-white/[0.06] text-white/60 hover:bg-white/[0.12]',
            )}
          >
            {cat}
          </button>
        ))}
        <span className="ml-auto text-[12px] text-white/35">{filtered.length} stories</span>
      </div>

      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="dk-noscroll mt-[12px] flex min-h-0 flex-1 flex-col gap-[10px] overflow-y-auto"
      >
        {visibleStories.length > 0 ? (
          visibleStories.map((story) => (
            <button
              key={story.id}
              type="button"
              onClick={() => void openStory(story)}
              className="group flex shrink-0 flex-col gap-[6px] rounded-[18px] bg-[#1b1c22] px-[18px] py-[14px] text-left transition-colors hover:bg-[#24262d]"
            >
              <div className="flex items-center justify-between gap-[10px]">
                <span className="rounded-full bg-[#ff884d]/15 px-[10px] py-[3px] text-[11px] font-bold text-[#ff884d]">
                  {story.source}
                </span>
                <span className="text-[12px] text-white/40">{relativeTime(story.publishedAt)}</span>
              </div>
              <div className="line-clamp-2 text-[17px] font-semibold leading-snug text-white group-hover:text-[#ff884d]">
                {story.title}
              </div>
            </button>
          ))
        ) : (
          <div className="flex flex-1 items-center justify-center rounded-[18px] bg-[#1b1c22] text-[16px] text-white/45">
            {loading ? 'Fetching latest news…' : 'Could not load news'}
          </div>
        )}
      </div>
    </Widget>
  )
}

export function CatalogWidget({ id }: { id: CatalogWidgetId }) {
  if (id === 'focus') return <FocusTimer />
  if (id === 'endtask') return <EndTaskWidget />
  if (id === 'clipboard') return <ClipboardWidget />
  if (id === 'hackernews') return <NewsWidget />

  const item = CATALOG[id]
  const Icon = item.icon
  const [copied, setCopied] = useState(false)
  const [launchedGame, setLaunchedGame] = useState<string | null>(null)

  const copyText = (value: string) => {
    void navigator.clipboard?.writeText(value)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1200)
  }

  return (
    <Widget className="flex flex-col px-[28px] pb-[24px] pt-[28px]">
      <WidgetHeader icon={<Icon />} label={item.label} title={item.title} />
      <div className="mt-[22px] flex min-h-0 flex-1 flex-col gap-[12px]">
        {id === 'aim' && <>
          <div className="flex flex-1 items-center justify-between rounded-[20px] bg-[#1b1c22] px-[24px]"><div><div className="text-[18px] text-white/45">Accuracy</div><div className="mt-[8px] text-[58px] font-bold tabular-nums">94<span className="text-[28px] text-white/40">%</span></div></div><div className="grid size-[118px] place-items-center rounded-full border-[8px] border-[#4d8bff]/70 text-[22px] font-bold">+12</div></div>
          <div className="grid grid-cols-3 gap-[10px]">{[['Hits','184'],['Reaction','218 ms'],['Best','92,460']].map(([k,v]) => <div key={k} className="rounded-[16px] bg-white/[0.04] p-[14px]"><div className="text-[14px] text-white/40">{k}</div><div className="mt-[6px] text-[20px] font-bold">{v}</div></div>)}</div>
          <div className="text-[14px] text-white/35">{item.detail}</div>
        </>}
        {id === 'airquality' && <>
          <div className="flex flex-1 items-center gap-[24px] rounded-[20px] bg-[#1b1c22] px-[24px]"><div className="grid size-[118px] place-items-center rounded-full border-[8px] border-[#37cfa5]/70 text-[36px] font-bold">18</div><div><div className="text-[18px] text-white/45">AQI · Excellent</div><div className="mt-[8px] text-[34px] font-bold">Fresh air</div><div className="mt-[5px] text-[15px] text-white/40">CO₂ 612 ppm</div></div></div>
          <div className="grid grid-cols-3 gap-[10px]">{[['PM2.5','4 μg'],['Humidity','42%'],['Temp','21°']].map(([k,v]) => <div key={k} className="rounded-[16px] bg-white/[0.04] p-[14px]"><div className="text-[14px] text-white/40">{k}</div><div className="mt-[6px] text-[20px] font-bold">{v}</div></div>)}</div>
          <div className="text-[14px] text-white/35">{item.detail}</div>
        </>}
        {id === 'cards' && <div className="grid flex-1 grid-cols-3 gap-[12px]">{[['/dk/cs2.png','Counter-Strike'],['/dk/gta.png','GTA V'],['/dk/apex.png','Apex'],['/dk/dota2.png','Dota 2'],['/dk/pubg.png','PUBG'],['/dk/rdr2.png','Red Dead']].map(([image,name]) => <button type="button" key={name} onClick={() => { setLaunchedGame(name); window.setTimeout(() => setLaunchedGame(null), 1600) }} className="group relative overflow-hidden rounded-[18px] bg-[#1b1c22] text-left transition-transform hover:scale-[1.02] active:scale-[0.98]"><img src={image} alt="" className="absolute inset-0 size-full object-cover opacity-75 transition-opacity group-hover:opacity-100"/>{launchedGame === name && <span className="absolute right-[8px] top-[8px] rounded-full bg-[#46d4bb] px-[10px] py-[4px] text-[11px] font-bold text-[#071c18]">Launching</span>}<span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent px-[12px] pb-[12px] pt-[30px] text-[15px] font-semibold">{name}</span></button>)}</div>}
        {id === 'colours' && <>
          <div className="grid flex-1 grid-cols-4 gap-[12px]">{['#46D4BB','#5B72FF','#F2B53A','#F0504F','#9146FF','#1ED760','#E8E9EC','#121317'].map((color) => <button key={color} type="button" aria-label={`Copy ${color}`} onClick={() => copyText(color)} className="group relative rounded-[18px] transition-transform hover:scale-[1.04]" style={{ background: color }}><span className="absolute inset-x-0 bottom-0 rounded-b-[18px] bg-black/30 py-[7px] text-[13px] font-semibold opacity-0 transition-opacity group-hover:opacity-100">{color}</span></button>)}</div>
          <div className="flex items-center justify-between text-[14px] text-white/40"><span>{copied ? 'Copied colour' : item.detail}</span><span>HEX · RGB · HSL</span></div>
        </>}
        {id === 'deals' && <>
          {[['Apex Legends','Free to play','/dk/apex.png'],['Dota 2','Free to play','/dk/dota2.png'],['PUBG: BATTLEGROUNDS','Free weekend','/dk/pubg.png']].map(([name,offer,image]) => <div key={name} className="flex flex-1 items-center gap-[18px] overflow-hidden rounded-[18px] bg-[#1b1c22] p-[12px]"><img src={image} alt="" className="h-full w-[150px] rounded-[12px] object-cover"/><div><div className="text-[20px] font-bold">{name}</div><div className="mt-[6px] text-[15px] text-[#46d4bb]">{offer}</div></div><Gift className="ml-auto mr-[12px] text-[#f2b53a]"/></div>)}
          <div className="text-[14px] text-white/35">{item.detail}</div>
        </>}
        {id === 'devtools' && <>
          {[['Color picker','#46d4bb','#46d4bb'],['JSON formatter','Ready','{"ok":true}'],['Timestamp','Copy current', new Date().toISOString()]].map(([label,value,clip]) => <button key={label} type="button" onClick={() => copyText(clip)} className="flex flex-1 items-center justify-between rounded-[18px] bg-[#1b1c22] px-[22px] text-left transition-colors hover:bg-[#24262d]"><div className="flex items-center gap-[14px]"><Code2 className="size-[22px] text-[#53a6ff]"/><span className="text-[19px] font-semibold">{label}</span></div><span className="dk-mono text-[17px] text-white/55">{value}</span></button>)}
          <div className="text-[14px] text-white/35">{copied ? 'Copied to clipboard' : item.detail}</div>
        </>}
      </div>
    </Widget>
  )
}
