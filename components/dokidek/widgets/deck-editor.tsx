'use client'

import { useState } from 'react'
import { Copy, Image as ImageIcon, Plus, Sparkles, Trash2, X } from 'lucide-react'
import {
  ACTION_PRESETS,
  DECK_ACTIONS,
  DECK_COLORS,
  DECK_ICON_NAMES,
  DECK_ICONS,
  GAME_PRESETS,
  makeSlotId,
  type DeckActionType,
  type DeckSlot,
} from './deck-config'
import { cn } from '@/lib/utils'

type Tab = 'customize' | 'presets' | 'games'

export function DeckSlotModal({
  slotIndex,
  initialSlot,
  onSave,
  onDelete,
  onDuplicate,
  onClose,
}: {
  slotIndex: number
  initialSlot: DeckSlot | null
  onSave: (slot: DeckSlot) => void
  onDelete?: () => void
  onDuplicate?: () => void
  onClose: () => void
}) {
  const isNew = !initialSlot
  const [tab, setTab] = useState<Tab>(isNew ? 'presets' : 'customize')
  const [kind, setKind] = useState<'action' | 'game'>(initialSlot?.kind ?? 'action')
  const [label, setLabel] = useState(initialSlot?.label ?? 'New Key')
  const [color, setColor] = useState(initialSlot?.kind === 'action' ? initialSlot.color : '#46d4bb')
  const [iconName, setIconName] = useState(initialSlot?.kind === 'action' ? initialSlot.iconName : 'Sparkles')
  const [action, setAction] = useState<DeckActionType>(initialSlot?.kind === 'action' ? initialSlot.action : 'custom')
  const [payload, setPayload] = useState(initialSlot?.kind === 'action' ? initialSlot.payload ?? '' : '')
  const [imageSrc, setImageSrc] = useState(initialSlot?.kind === 'game' ? initialSlot.src : '/dk/cs2.png')

  const PreviewIcon = DECK_ICONS[iconName] || Sparkles
  const actionMeta = DECK_ACTIONS.find((a) => a.id === action)

  const handleSave = () => {
    const cleanLabel = label.trim() || 'Key'
    if (kind === 'game') {
      onSave({
        kind: 'game',
        id: initialSlot?.id ?? makeSlotId('game'),
        label: cleanLabel,
        src: imageSrc.trim() || '/dk/cs2.png',
      })
      return
    }
    onSave({
      kind: 'action',
      id: initialSlot?.id ?? makeSlotId('key'),
      label: cleanLabel,
      color,
      iconName,
      action,
      payload: payload.trim() || undefined,
    })
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-[20px] backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-[680px] flex-col overflow-hidden rounded-[26px] border border-white/10 bg-[#14151a] text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/[0.07] px-[24px] py-[18px]">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#46d4bb]">
              Slot #{slotIndex + 1}
            </div>
            <h2 className="mt-[2px] text-[20px] font-bold">{isNew ? 'Add to Deck' : 'Customize Key'}</h2>
          </div>
          <div className="flex items-center gap-[8px]">
            {!isNew && onDuplicate && (
              <button
                type="button"
                onClick={onDuplicate}
                className="flex items-center gap-[6px] rounded-[12px] bg-white/[0.06] px-[12px] py-[8px] text-[13px] font-semibold text-white/80 hover:bg-white/[0.12]"
              >
                <Copy className="size-[15px]" />
                Duplicate
              </button>
            )}
            {!isNew && onDelete && (
              <button
                type="button"
                onClick={onDelete}
                className="flex items-center gap-[6px] rounded-[12px] bg-[#f0504f]/15 px-[12px] py-[8px] text-[13px] font-semibold text-[#f0504f] hover:bg-[#f0504f]/25"
              >
                <Trash2 className="size-[15px]" />
                Remove
              </button>
            )}
            <button
              type="button"
              aria-label="Close"
              onClick={onClose}
              className="flex size-[36px] items-center justify-center rounded-full bg-white/[0.06] text-white/70 hover:bg-white/[0.12]"
            >
              <X className="size-[18px]" />
            </button>
          </div>
        </div>

        <div className="flex gap-[8px] border-b border-white/[0.07] px-[24px] py-[12px]">
          {(
            [
              { id: 'customize', label: 'Customize' },
              { id: 'presets', label: 'Action Presets' },
              { id: 'games', label: 'Game / Image Tiles' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                'rounded-full px-[14px] py-[7px] text-[13px] font-semibold transition-colors',
                tab === t.id ? 'bg-[#46d4bb] text-[#071c18]' : 'bg-white/[0.05] text-white/65 hover:bg-white/[0.1]',
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-[24px] py-[20px]">
          {tab === 'customize' && (
            <div className="flex flex-col gap-[18px]">
              <div className="flex items-center gap-[18px]">
                {kind === 'action' ? (
                  <div
                    className="flex size-[108px] shrink-0 flex-col justify-between rounded-[20px] p-[14px]"
                    style={{
                      background: `color-mix(in srgb, ${color} 16%, #1a1b21)`,
                      boxShadow: `inset 0 0 0 1.5px color-mix(in srgb, ${color} 45%, transparent)`,
                    }}
                  >
                    <span
                      className="flex size-[38px] items-center justify-center rounded-[12px]"
                      style={{ color, background: `color-mix(in srgb, ${color} 20%, #101116)` }}
                    >
                      <PreviewIcon className="size-[20px]" />
                    </span>
                    <span className="truncate text-[14px] font-bold leading-tight">{label || 'Key'}</span>
                  </div>
                ) : (
                  <div className="relative size-[108px] shrink-0 overflow-hidden rounded-[20px] bg-[#1a1b21] ring-1 ring-white/15">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={imageSrc || '/dk/cs2.png'} alt={label} className="size-full object-cover" />
                  </div>
                )}

                <div className="flex min-w-0 flex-1 flex-col gap-[10px]">
                  <div className="flex gap-[8px]">
                    <button
                      type="button"
                      onClick={() => setKind('action')}
                      className={cn(
                        'flex items-center gap-[6px] rounded-[10px] px-[12px] py-[6px] text-[12px] font-semibold',
                        kind === 'action' ? 'bg-white text-black' : 'bg-white/[0.06] text-white/65',
                      )}
                    >
                      <Sparkles className="size-[13px]" /> Action Button
                    </button>
                    <button
                      type="button"
                      onClick={() => setKind('game')}
                      className={cn(
                        'flex items-center gap-[6px] rounded-[10px] px-[12px] py-[6px] text-[12px] font-semibold',
                        kind === 'game' ? 'bg-white text-black' : 'bg-white/[0.06] text-white/65',
                      )}
                    >
                      <ImageIcon className="size-[13px]" /> Image Tile
                    </button>
                  </div>
                  <input
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    placeholder="Button label"
                    className="h-[42px] rounded-[12px] border border-white/10 bg-black/35 px-[14px] text-[15px] font-semibold text-white outline-none focus:border-[#46d4bb]"
                  />
                </div>
              </div>

              {kind === 'action' ? (
                <>
                  <div className="grid grid-cols-1 gap-[12px] sm:grid-cols-2">
                    <label className="flex flex-col gap-[6px]">
                      <span className="text-[12px] font-semibold uppercase tracking-wider text-white/45">Action</span>
                      <select
                        value={action}
                        onChange={(e) => setAction(e.target.value as DeckActionType)}
                        className="h-[42px] rounded-[12px] border border-white/10 bg-[#1a1b21] px-[12px] text-[14px] font-medium text-white outline-none focus:border-[#46d4bb]"
                      >
                        {DECK_ACTIONS.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    {actionMeta?.needsPayload && (
                      <label className="flex flex-col gap-[6px]">
                        <span className="text-[12px] font-semibold uppercase tracking-wider text-white/45">Target / Value</span>
                        <input
                          value={payload}
                          onChange={(e) => setPayload(e.target.value)}
                          placeholder={actionMeta.payloadPlaceholder}
                          className="h-[42px] rounded-[12px] border border-white/10 bg-black/35 px-[12px] text-[14px] text-white outline-none focus:border-[#46d4bb]"
                        />
                      </label>
                    )}
                  </div>

                  <div>
                    <div className="mb-[8px] text-[12px] font-semibold uppercase tracking-wider text-white/45">Color</div>
                    <div className="flex flex-wrap gap-[10px]">
                      {DECK_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setColor(c)}
                          aria-label={`Color ${c}`}
                          className={cn(
                            'size-[32px] rounded-full transition-transform',
                            color === c ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-[#14151a]' : 'opacity-80 hover:opacity-100',
                          )}
                          style={{ background: c }}
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="mb-[8px] text-[12px] font-semibold uppercase tracking-wider text-white/45">Icon</div>
                    <div className="grid grid-cols-8 gap-[8px] sm:grid-cols-10">
                      {DECK_ICON_NAMES.map((name) => {
                        const Ic = DECK_ICONS[name]
                        const selected = iconName === name
                        return (
                          <button
                            key={name}
                            type="button"
                            onClick={() => setIconName(name)}
                            title={name}
                            className={cn(
                              'flex h-[42px] items-center justify-center rounded-[12px] border transition-colors',
                              selected
                                ? 'border-[#46d4bb] bg-[#46d4bb]/20 text-[#46d4bb]'
                                : 'border-white/[0.06] bg-white/[0.04] text-white/70 hover:bg-white/[0.1]',
                            )}
                          >
                            <Ic className="size-[19px]" />
                          </button>
                        )
                      })}
                    </div>
                  </div>
                </>
              ) : (
                <label className="flex flex-col gap-[6px]">
                  <span className="text-[12px] font-semibold uppercase tracking-wider text-white/45">Image URL or Path</span>
                  <input
                    value={imageSrc}
                    onChange={(e) => setImageSrc(e.target.value)}
                    placeholder="/dk/cs2.png or https://..."
                    className="h-[42px] rounded-[12px] border border-white/10 bg-black/35 px-[12px] text-[14px] text-white outline-none focus:border-[#46d4bb]"
                  />
                </label>
              )}
            </div>
          )}

          {tab === 'presets' && (
            <div className="grid grid-cols-2 gap-[10px] sm:grid-cols-3">
              {ACTION_PRESETS.map((p) => {
                const Ic = DECK_ICONS[p.iconName] || Sparkles
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() =>
                      onSave({
                        ...p,
                        id: makeSlotId(p.id),
                      })
                    }
                    className="flex items-center gap-[12px] rounded-[16px] border border-white/[0.07] bg-white/[0.03] p-[12px] text-left transition-colors hover:border-[#46d4bb]/50 hover:bg-white/[0.07]"
                  >
                    <span
                      className="flex size-[38px] shrink-0 items-center justify-center rounded-[11px]"
                      style={{ color: p.color, background: `color-mix(in srgb, ${p.color} 20%, #101116)` }}
                    >
                      <Ic className="size-[18px]" />
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">{p.label}</span>
                    <Plus className="size-[15px] shrink-0 text-white/35" />
                  </button>
                )
              })}
            </div>
          )}

          {tab === 'games' && (
            <div className="grid grid-cols-2 gap-[12px] sm:grid-cols-3">
              {GAME_PRESETS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() =>
                    onSave({
                      ...g,
                      id: makeSlotId(g.id),
                    })
                  }
                  className="group flex flex-col overflow-hidden rounded-[18px] border border-white/[0.08] bg-[#1a1b21] text-left transition-colors hover:border-[#46d4bb]"
                >
                  <div className="aspect-[16/10] w-full overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={g.src} alt={g.label} className="size-full object-cover transition-transform group-hover:scale-105" />
                  </div>
                  <div className="truncate px-[12px] py-[10px] text-[13px] font-bold">{g.label}</div>
                </button>
              ))}
            </div>
          )}
        </div>

        {tab === 'customize' && (
          <div className="flex items-center justify-end gap-[10px] border-t border-white/[0.07] px-[24px] py-[16px]">
            <button
              type="button"
              onClick={onClose}
              className="rounded-[12px] bg-white/[0.06] px-[16px] py-[10px] text-[14px] font-semibold text-white/75 hover:bg-white/[0.12]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="rounded-[12px] bg-[#46d4bb] px-[20px] py-[10px] text-[14px] font-bold text-[#071c18] hover:brightness-110"
            >
              {isNew ? 'Add Key' : 'Save Changes'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
