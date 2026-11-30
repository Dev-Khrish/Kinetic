'use client'

import { useEffect, useState } from 'react'
import { Check, Clock, Coffee, Gamepad2, MessageCircle, Mic, MicOff, Aperture } from 'lucide-react'
import { Bars, Pressable, Widget, WidgetHeader, useTick } from '../ui'
import { useDevice } from '../store'
import { cn } from '@/lib/utils'

const SCENES = [
  { name: 'Gameplay', sub: 'Game · Cam', icon: Gamepad2, color: '#3fd07a' },
  { name: 'Just Chatting', sub: 'Cam · Chat', icon: MessageCircle, color: '#5b72ff' },
  { name: 'Starting Soon', sub: 'Countdown', icon: Clock, color: '#f2b53a' },
  { name: 'Be Right Back', sub: 'Lo-fi loop', icon: Coffee, color: '#f58a3c' },
]

function IconChip({ children, color }: { children: React.ReactNode; color: string }) {
  return (
    <span
      className="flex size-[46px] items-center justify-center rounded-[14px] bg-black/30 [&_svg]:size-[24px]"
      style={{ color }}
    >
      {children}
    </span>
  )
}

export function ObsWidget() {
  const { obsScene, set, micMuted, live } = useDevice()
  const [elapsed, setElapsed] = useState(1 * 3600 + 24 * 60 + 15)
  const [kbps, setKbps] = useState(6002)
  const [replays, setReplays] = useState(142)
  const [saved, setSaved] = useState(false)
  const tick = useTick(1000)

  useEffect(() => {
    if (live) setElapsed((e) => e + 1)
    setKbps(5900 + Math.round(Math.random() * 200))
  }, [tick, live])

  const h = Math.floor(elapsed / 3600)
  const m = Math.floor((elapsed % 3600) / 60)
  const s = elapsed % 60
  const clock = `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`

  const saveReplay = () => {
    setReplays((r) => r + 1)
    setSaved(true)
    setTimeout(() => setSaved(false), 2200)
  }

  const sceneTile = (i: number) => {
    const sc = SCENES[i]
    const active = obsScene === sc.name
    const Icon = sc.icon
    return (
      <Pressable
        key={sc.name}
        onPress={() => set({ obsScene: sc.name })}
        label={`Switch to ${sc.name}`}
        className={cn(
          'flex flex-col justify-between rounded-[24px] bg-[#1b1c22] p-[18px]',
          active && 'shadow-[inset_0_0_0_3px_#fff]',
        )}
      >
        <div className="flex items-start justify-between">
          <IconChip color={sc.color}>
            <Icon />
          </IconChip>
          {active && (
            <span className="rounded-[8px] bg-white px-[10px] py-[5px] text-[13px] font-extrabold leading-none tracking-[0.06em] text-black">
              ON AIR
            </span>
          )}
        </div>
        <div>
          <div className="text-[25px] font-bold leading-[1.05] tracking-[-0.01em] text-balance">{sc.name}</div>
          <div className="mt-[6px] text-[15px] text-white/40">{sc.sub}</div>
        </div>
      </Pressable>
    )
  }

  return (
    <Widget className="flex flex-col px-[28px] pb-[28px] pt-[30px]">
      <WidgetHeader
        icon={<Aperture />}
        label="Streaming"
        title="OBS Studio"
        right={
          <div className="rounded-[20px] bg-white/[0.05] px-[22px] py-[10px] text-right text-[15px] leading-[1.3] text-white/45">
            <div className="text-[17px] text-white/60">{kbps.toLocaleString()}</div>
            kbps · 60 fps
          </div>
        }
      />
      <div className="mt-[28px] grid min-h-0 flex-1 grid-cols-4 grid-rows-2 gap-[14px]">
        {sceneTile(0)}
        {sceneTile(1)}

        <div className="col-span-2 flex flex-col justify-between rounded-[24px] bg-[#1b1c22] p-[20px]">
          <div>
            <div className="flex items-center gap-[10px] text-[14px] font-semibold tracking-[0.14em] text-white/45">
              <span
                className="size-[10px] rounded-full bg-[#f04545]"
                style={{ animation: live ? 'dk-pulse 1.6s infinite' : undefined, opacity: live ? 1 : 0.35 }}
              />
              {live ? 'LIVE' : 'OFFLINE'}
            </div>
            <div className="mt-[10px] text-[62px] font-bold leading-none tracking-[-0.02em] tabular-nums">{clock}</div>
          </div>
          <Bars count={34} color="#2fb457" height={74} seed={1.1} active={live} className="w-full" />
        </div>

        {sceneTile(2)}
        {sceneTile(3)}

        <Pressable
          onPress={() => set({ micMuted: !micMuted })}
          label={micMuted ? 'Unmute microphone' : 'Mute microphone'}
          className="flex flex-col justify-between rounded-[24px] bg-[#1b1c22] p-[18px]"
        >
          <IconChip color={micMuted ? '#f05a5a' : '#f2b53a'}>{micMuted ? <MicOff /> : <Mic />}</IconChip>
          <Bars count={13} color={micMuted ? '#40343a' : '#f2b53a'} height={62} seed={0.8} active={!micMuted} className="w-full" />
        </Pressable>

        <Pressable
          onPress={saveReplay}
          label="Save replay"
          className="flex flex-col justify-between rounded-[24px] bg-[#1a2a28] p-[18px]"
        >
          <IconChip color="#3fd07a">
            <Check />
          </IconChip>
          <div>
            <div className="text-[25px] font-bold leading-[1.05]">Replay</div>
            <div className="mt-[6px] text-[15px] text-white/40">
              {saved ? `Saved · clip_${replays.toString().padStart(4, '0')}` : 'Last 30 s'}
            </div>
          </div>
        </Pressable>
      </div>
    </Widget>
  )
}
