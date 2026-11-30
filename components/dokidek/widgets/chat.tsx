'use client'

import { useEffect, useRef, useState } from 'react'
import { MessageCircle } from 'lucide-react'
import { LogoMark, Widget, WidgetHeader } from '../ui'

type Msg = {
  id: number
  user: string
  color: string
  text: string
  mod?: boolean
  sub?: boolean
}

const GREEN = '#3fd07a'
const BLUE = '#5b72ff'
const ORANGE = '#f59a3c'
const WHITE = '#f1f2f4'

const SEED: Omit<Msg, 'id'>[] = [
  { user: 'pixelhaze', color: BLUE, text: 'that clutch was actually insane' },
  { user: 'mod_rook', color: GREEN, mod: true, text: 'be nice in chat or the face gets you ◆▬●' },
  { user: 'kairo', color: ORANGE, text: '1v3 with 12 hp LMAO' },
  { user: 'neonwolf', color: ORANGE, text: 'what is that screen under your monitor??' },
  { user: 'tessa_gg', color: WHITE, text: '@neonwolf a dokidek. chat, obs and the mixer live on it' },
  { user: 'drift', color: BLUE, text: 'W streamer' },
  { user: 'lowkeyjin', color: GREEN, text: 'the mixer on it is so clean' },
  { user: 'pixelhaze', color: BLUE, text: 'GG 🔥 🔥' },
]

const POOL: Omit<Msg, 'id'>[] = [
  { user: 'brkn', color: ORANGE, text: 'one more game pls' },
  { user: 'kairo', color: ORANGE, text: 'LETS GOOO' },
  { user: 'ollie', color: ORANGE, text: '!specs' },
  { user: 'mod_rook', color: GREEN, mod: true, text: 'specs are in the panels below ⬇️' },
  { user: 'NovaFrag', color: GREEN, sub: true, text: 'subscribed · 12 months' },
  { user: 'NovaFrag', color: GREEN, text: 'finally got my badge back ◆▬●' },
  { user: 'drift', color: BLUE, text: 'CLIP THAT 😂' },
  { user: 'neonwolf', color: ORANGE, text: 'ok i need one' },
  { user: 'lowkeyjin', color: GREEN, text: '◆▬● ◆▬● ◆▬●' },
  { user: 'tessa_gg', color: WHITE, text: 'the touch screen is so smooth' },
  { user: 'pixelhaze', color: BLUE, text: 'that flick was clean' },
  { user: 'ollie', color: ORANGE, text: 'back to ranked LETS GO' },
  { user: 'brkn', color: ORANGE, text: 'W overlay' },
]

function Emotes({ text }: { text: string }) {
  const parts = text.split('◆▬●')
  return (
    <>
      {parts.map((p, i) => (
        <span key={i}>
          {p}
          {i < parts.length - 1 && <LogoMark size={20} className="mx-[3px] inline-block align-[-3px]" />}
        </span>
      ))}
    </>
  )
}

export function ChatWidget() {
  const nextId = useRef(SEED.length)
  const poolIdx = useRef(0)
  const [messages, setMessages] = useState<Msg[]>(SEED.map((m, i) => ({ ...m, id: i })))
  const [viewers, setViewers] = useState(1297)
  const [draft, setDraft] = useState('')

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const schedule = () => {
      timer = setTimeout(() => {
        const item = POOL[poolIdx.current++ % POOL.length]
        setMessages((prev) => [...prev.slice(-14), { ...item, id: nextId.current++ }])
        setViewers((v) => v + Math.round(Math.random() * 6 - 3))
        schedule()
      }, 1500 + Math.random() * 1800)
    }
    schedule()
    return () => clearTimeout(timer)
  }, [])

  const send = () => {
    const text = draft.trim()
    if (!text) return
    setMessages((prev) => [
      ...prev.slice(-14),
      { id: nextId.current++, user: 'you', color: '#8ad8ff', text },
    ])
    setDraft('')
  }

  return (
    <Widget className="flex flex-col px-[28px] pb-[28px] pt-[30px]">
      <WidgetHeader
        icon={<MessageCircle />}
        label="Twitch chat"
        title={`${viewers.toLocaleString()} watching`}
      />
      <div
        className="relative mt-[18px] flex min-h-0 flex-1 flex-col justify-end overflow-hidden"
        style={{ maskImage: 'linear-gradient(to bottom, transparent 0, #000 60px)' }}
      >
        {messages.map((m) =>
          m.sub ? (
            <div
              key={m.id}
              className="my-[6px] flex items-center gap-[12px] rounded-[16px] border-l-[4px] border-[#3fd07a] bg-[#3fd07a]/10 px-[16px] py-[10px] text-[25px] leading-[1.35]"
              style={{ animation: 'dk-msg-in 320ms ease' }}
            >
              <span className="flex h-[22px] items-end gap-[3px]">
                {[14, 22, 14].map((h, i) => (
                  <span key={i} className="w-[5px] rounded-[2px] bg-[#3fd07a]" style={{ height: h }} />
                ))}
              </span>
              <span>
                <span className="font-semibold text-[#3fd07a]">{m.user}</span>{' '}
                <span className="text-white/90">{m.text}</span>
              </span>
            </div>
          ) : (
            <div
              key={m.id}
              className="py-[6px] text-[25px] leading-[1.32] text-white/90"
              style={{ animation: 'dk-msg-in 320ms ease' }}
            >
              {m.mod && <span className="mr-[8px] inline-block size-[19px] rounded-[5px] bg-[#3fd07a] align-[-2px]" />}
              <span className="font-bold" style={{ color: m.color }}>
                {m.user}
              </span>{' '}
              <Emotes text={m.text} />
            </div>
          ),
        )}
      </div>
      <form
        className="mt-[16px] flex h-[68px] items-center rounded-[22px] bg-white/[0.045] pl-[24px] pr-[12px]"
        onSubmit={(e) => {
          e.preventDefault()
          send()
        }}
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Send a message"
          aria-label="Send a chat message"
          className="min-w-0 flex-1 bg-transparent text-[23px] text-white outline-none placeholder:text-white/30"
        />
        <button
          type="submit"
          aria-label="Send"
          className="flex h-[46px] items-center rounded-[14px] bg-white/[0.06] px-[14px] transition-colors active:bg-white/20"
        >
          <LogoMark size={18} />
        </button>
      </form>
    </Widget>
  )
}
