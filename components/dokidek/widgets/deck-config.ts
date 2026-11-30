import type { ComponentType } from 'react'
import {
  Bell,
  Bookmark,
  Camera,
  Circle,
  Clapperboard,
  Coffee,
  Cpu,
  Flame,
  Folder,
  Gamepad2,
  Globe,
  Headphones,
  Heart,
  History,
  Keyboard,
  LayoutGrid,
  Lock,
  MessageCircle,
  Mic,
  Monitor,
  Moon,
  Music,
  Play,
  Power,
  Radio,
  Scissors,
  SkipBack,
  SkipForward,
  Smile,
  Sparkles,
  Star,
  Sun,
  Terminal,
  Video,
  Volume2,
  Wifi,
  Zap,
} from 'lucide-react'

export type DeckActionType =
  | 'live'
  | 'record'
  | 'obs_scene'
  | 'music_toggle'
  | 'music_prev'
  | 'music_next'
  | 'mic_toggle'
  | 'pc_mute'
  | 'discord_mute'
  | 'night_light'
  | 'game_mode'
  | 'display_mode'
  | 'open_url'
  | 'custom'

export type DeckSlot =
  | {
      kind: 'action'
      id: string
      label: string
      color: string
      iconName: string
      action: DeckActionType
      payload?: string
    }
  | {
      kind: 'game'
      id: string
      label: string
      src: string
      color?: string
    }

export type DeckPage = {
  id: string
  name: string
  slots: (DeckSlot | null)[]
}

export type DeckProfile = {
  id: string
  name: string
  pages: DeckPage[]
}

export type DeckConfig = {
  version: 1
  profiles: DeckProfile[]
}

export const DECK_ICONS: Record<string, ComponentType<{ className?: string }>> = {
  Radio,
  History,
  LayoutGrid,
  MessageCircle,
  Coffee,
  Circle,
  Play,
  SkipBack,
  SkipForward,
  Mic,
  Volume2,
  Headphones,
  Camera,
  Monitor,
  Clapperboard,
  Zap,
  Scissors,
  Smile,
  Sparkles,
  Terminal,
  Globe,
  Folder,
  Keyboard,
  Lock,
  Power,
  Bell,
  Bookmark,
  Flame,
  Gamepad2,
  Music,
  Cpu,
  Wifi,
  Moon,
  Sun,
  Heart,
  Star,
  Video,
}

export const DECK_ICON_NAMES = Object.keys(DECK_ICONS)

export const DECK_COLORS = [
  '#f0504f',
  '#f2812f',
  '#f2b53a',
  '#3fd07a',
  '#46d4bb',
  '#2fc4a8',
  '#4d8bff',
  '#4d6bff',
  '#7a6bff',
  '#e0509a',
  '#ffffff',
] as const

export const DECK_ACTIONS: {
  id: DeckActionType
  label: string
  needsPayload?: boolean
  payloadPlaceholder?: string
}[] = [
  { id: 'live', label: 'Toggle Go Live' },
  { id: 'record', label: 'Toggle Record' },
  { id: 'obs_scene', label: 'Switch OBS Scene', needsPayload: true, payloadPlaceholder: 'Scene name (e.g. Gameplay)' },
  { id: 'music_toggle', label: 'Media Play / Pause' },
  { id: 'music_prev', label: 'Media Previous' },
  { id: 'music_next', label: 'Media Next' },
  { id: 'mic_toggle', label: 'Toggle Mic Mute' },
  { id: 'pc_mute', label: 'Toggle PC Mute' },
  { id: 'discord_mute', label: 'Toggle Discord Mute' },
  { id: 'night_light', label: 'Toggle Night Light' },
  { id: 'game_mode', label: 'Toggle Game Mode' },
  { id: 'display_mode', label: 'Toggle Display Mode' },
  { id: 'open_url', label: 'Open URL / Web App', needsPayload: true, payloadPlaceholder: 'https://...' },
  { id: 'custom', label: 'Custom Macro / Toggle', needsPayload: true, payloadPlaceholder: 'Optional note or hotkey' },
]

export const GAME_PRESETS: Extract<DeckSlot, { kind: 'game' }>[] = [
  { kind: 'game', id: 'cs2', label: 'Counter-Strike 2', src: '/dk/cs2.png' },
  { kind: 'game', id: 'gta', label: 'Grand Theft Auto V', src: '/dk/gta.png' },
  { kind: 'game', id: 'apex', label: 'Apex Legends', src: '/dk/apex.png' },
  { kind: 'game', id: 'dota2', label: 'Dota 2', src: '/dk/dota2.png' },
  { kind: 'game', id: 'pubg', label: 'PUBG: Battlegrounds', src: '/dk/pubg.png' },
  { kind: 'game', id: 'rdr2', label: 'Red Dead Redemption 2', src: '/dk/rdr2.png' },
]

export const ACTION_PRESETS: Extract<DeckSlot, { kind: 'action' }>[] = [
  { kind: 'action', id: 'live', label: 'Go live', color: '#f0504f', iconName: 'Radio', action: 'live' },
  { kind: 'action', id: 'clip', label: 'Clip that', color: '#3fd07a', iconName: 'History', action: 'custom' },
  { kind: 'action', id: 'gameplay', label: 'Gameplay', color: '#4d6bff', iconName: 'LayoutGrid', action: 'obs_scene', payload: 'Gameplay' },
  { kind: 'action', id: 'chatting', label: 'Just Chatting', color: '#2fc4a8', iconName: 'MessageCircle', action: 'obs_scene', payload: 'Just Chatting' },
  { kind: 'action', id: 'brb', label: 'Be right back', color: '#f2b53a', iconName: 'Coffee', action: 'obs_scene', payload: 'Be Right Back' },
  { kind: 'action', id: 'record', label: 'Record', color: '#f0504f', iconName: 'Circle', action: 'record' },
  { kind: 'action', id: 'play', label: 'Play', color: '#3fd07a', iconName: 'Play', action: 'music_toggle' },
  { kind: 'action', id: 'prev', label: 'Previous', color: '#3fd07a', iconName: 'SkipBack', action: 'music_prev' },
  { kind: 'action', id: 'next', label: 'Next', color: '#3fd07a', iconName: 'SkipForward', action: 'music_next' },
  { kind: 'action', id: 'mic', label: 'Mic', color: '#e0509a', iconName: 'Mic', action: 'mic_toggle' },
  { kind: 'action', id: 'mutepc', label: 'Mute PC', color: '#4d8bff', iconName: 'Volume2', action: 'pc_mute' },
  { kind: 'action', id: 'discord', label: 'Discord mute', color: '#7a6bff', iconName: 'Headphones', action: 'discord_mute' },
  { kind: 'action', id: 'cam', label: 'Camera', color: '#4d8bff', iconName: 'Camera', action: 'custom' },
  { kind: 'action', id: 'screen', label: 'Screen', color: '#2fc4a8', iconName: 'Monitor', action: 'custom' },
  { kind: 'action', id: 'replay', label: 'Replay', color: '#3fd07a', iconName: 'Clapperboard', action: 'custom' },
  { kind: 'action', id: 'hype', label: 'Hype train', color: '#f2812f', iconName: 'Zap', action: 'custom' },
  { kind: 'action', id: 'cut', label: 'Cut', color: '#f0504f', iconName: 'Scissors', action: 'custom' },
  { kind: 'action', id: 'emote', label: 'Emote wall', color: '#f2b53a', iconName: 'Smile', action: 'custom' },
  { kind: 'action', id: 'night', label: 'Night Light', color: '#f2b53a', iconName: 'Moon', action: 'night_light' },
  { kind: 'action', id: 'gamemode', label: 'Game Mode', color: '#46d4bb', iconName: 'Gamepad2', action: 'game_mode' },
  { kind: 'action', id: 'display', label: 'Display', color: '#4d8bff', iconName: 'Sun', action: 'display_mode' },
  { id: 'term', kind: 'action', label: 'Terminal', color: '#3fd07a', iconName: 'Terminal', action: 'custom' },
  { id: 'browser', kind: 'action', label: 'Browser', color: '#4d8bff', iconName: 'Globe', action: 'open_url', payload: 'https://google.com' },
  { id: 'focus', kind: 'action', label: 'Focus', color: '#7a6bff', iconName: 'Sparkles', action: 'custom' },
]

export const GRID_SLOTS = 18

function cloneSlot(slot: DeckSlot): DeckSlot {
  return { ...slot }
}

function padSlots(items: (DeckSlot | null)[]): (DeckSlot | null)[] {
  const out = items.slice(0, GRID_SLOTS).map((s) => (s ? cloneSlot(s) : null))
  while (out.length < GRID_SLOTS) out.push(null)
  return out
}

const byId = (id: string): DeckSlot => {
  const found = ACTION_PRESETS.find((p) => p.id === id)
  return found ? cloneSlot(found) : { kind: 'action', id, label: id, color: '#46d4bb', iconName: 'Sparkles', action: 'custom' }
}

export function createDefaultDeckConfig(): DeckConfig {
  return {
    version: 1,
    profiles: [
      {
        id: 'stream',
        name: 'Stream',
        pages: [
          {
            id: 'stream-p1',
            name: 'Page 1',
            slots: padSlots([
              ...GAME_PRESETS.map(cloneSlot),
              byId('live'),
              byId('clip'),
              byId('gameplay'),
              byId('chatting'),
              byId('brb'),
              byId('record'),
              byId('play'),
              byId('prev'),
              byId('next'),
              byId('mic'),
              byId('mutepc'),
              byId('discord'),
            ]),
          },
          {
            id: 'stream-p2',
            name: 'Page 2',
            slots: padSlots([
              byId('cam'),
              byId('screen'),
              byId('replay'),
              byId('hype'),
              byId('cut'),
              byId('emote'),
              byId('play'),
              byId('prev'),
              byId('next'),
              byId('mic'),
              byId('mutepc'),
              byId('discord'),
              null,
              null,
              null,
              null,
              null,
              null,
            ]),
          },
        ],
      },
      {
        id: 'desk',
        name: 'Desk',
        pages: [
          {
            id: 'desk-p1',
            name: 'Page 1',
            slots: padSlots([
              byId('night'),
              byId('gamemode'),
              byId('display'),
              byId('term'),
              byId('browser'),
              byId('focus'),
              byId('play'),
              byId('prev'),
              byId('next'),
              byId('mic'),
              byId('mutepc'),
              byId('discord'),
              null,
              null,
              null,
              null,
              null,
              null,
            ]),
          },
        ],
      },
    ],
  }
}

const STORAGE_KEY = 'kinetic-deck-config-v1'
const LEGACY_LABELS_KEY = 'dokidek-deck-labels'

export function loadDeckConfig(): DeckConfig {
  const fallback = createDefaultDeckConfig()
  if (typeof window === 'undefined') return fallback
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as DeckConfig
      if (parsed && Array.isArray(parsed.profiles) && parsed.profiles.length > 0) {
        return {
          version: 1,
          profiles: parsed.profiles.map((p) => ({
            ...p,
            pages: (p.pages?.length ? p.pages : [{ id: `${p.id}-p1`, name: 'Page 1', slots: [] }]).map((pg) => ({
              ...pg,
              slots: padSlots(pg.slots || []),
            })),
          })),
        }
      }
    }
    const legacyRaw = localStorage.getItem(LEGACY_LABELS_KEY)
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw) as Record<string, string>
      for (const prof of fallback.profiles) {
        for (const pg of prof.pages) {
          pg.slots = pg.slots.map((s) => (s && legacy[s.id] ? { ...s, label: legacy[s.id] } : s))
        }
      }
    }
  } catch {}
  return fallback
}

export function saveDeckConfig(config: DeckConfig) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config))
  } catch {}
}

export function makeSlotId(prefix = 'key'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
}
