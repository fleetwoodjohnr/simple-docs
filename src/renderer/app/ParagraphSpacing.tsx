import { useRef, useState } from 'react'
import type { Editor } from '@tiptap/core'
import type { EditorState } from '@tiptap/pm/state'
import type { LineHeightRule } from '@/editor/model'
import { activeEditor } from '../state/store'
import { cx, inputCls } from '../ui'
import { updateParagraphSpacing } from './commands'

type LineSpacingMode = 'single' | 'oneAndHalf' | 'double' | 'multiple' | LineHeightRule

const MODES: ReadonlyArray<{ value: LineSpacingMode; label: string }> = [
  { value: 'single', label: 'Single' },
  { value: 'oneAndHalf', label: '1.5 lines' },
  { value: 'double', label: 'Double' },
  { value: 'multiple', label: 'Multiple' },
  { value: 'exact', label: 'Exactly' },
  { value: 'atLeast', label: 'At least' }
]

export function lineSpacingMode(height: number | null, rule: LineHeightRule | null): LineSpacingMode | '' {
  if (rule) return rule
  if (height === null) return ''
  if (height === 1) return 'single'
  if (height === 1.5) return 'oneAndHalf'
  if (height === 2) return 'double'
  return 'multiple'
}

export function lineSpacingForMode(mode: LineSpacingMode, height: number | null, rule: LineHeightRule | null) {
  if (mode === 'exact' || mode === 'atLeast') return { lineHeight: rule ? height ?? 12 : 12, lineHeightRule: mode }
  const heights = { single: 1, oneAndHalf: 1.5, double: 2, multiple: 1.15 }
  return { lineHeight: heights[mode], lineHeightRule: null }
}

export function LineSpacingModeSelect({ height, rule, onChange }: {
  height: number | null
  rule: LineHeightRule | null
  onChange: (mode: LineSpacingMode) => void
}) {
  return (
    <select aria-label="Line spacing mode" className={cx(inputCls, 'h-7 w-auto py-0 text-[12px]')} value={lineSpacingMode(height, rule)}
      onChange={(e) => onChange(e.target.value as LineSpacingMode)}>
      <option value="" disabled>Mixed</option>
      {MODES.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
    </select>
  )
}

export function ParagraphSpacingInput({ editor, name, label, value, rule = null, width = 76 }: {
  editor: Editor
  name: 'lineHeight' | 'spaceBefore' | 'spaceAfter'
  label: string
  value: number | null
  rule?: LineHeightRule | null
  width?: number
}) {
  const [draft, setDraft] = useState<string | null>(null)
  const [invalid, setInvalid] = useState(false)
  const editing = useRef<{ editor: Editor; state: EditorState } | null>(null)
  const isLine = name === 'lineHeight'
  const inPoints = !isLine || !!rule
  const reset = () => {
    editing.current = null
    setDraft(null)
    setInvalid(false)
  }
  const finish = (focus: boolean) => {
    const entry = editing.current
    if (entry?.editor !== editor || editor.isDestroyed || activeEditor() !== editor) {
      reset()
      return
    }
    if (entry.state.doc === editor.state.doc && entry.state.selection.eq(editor.state.selection) && draft !== null) {
      const text = draft.trim().replace(',', '.')
      const parsed = text === '' ? null : Number(text)
      const resolution = inPoints ? 20 : 100
      const amount = parsed === null ? null : Math.round(parsed * resolution) / resolution
      if (amount !== null && (!/^\d*(?:\.\d*)?$/.test(text) || !Number.isFinite(amount) || amount < 0 || (isLine && amount === 0))) {
        if (focus) {
          setInvalid(true)
          return
        }
      } else if (amount !== value) {
        updateParagraphSpacing(editor, isLine ? { lineHeight: amount, lineHeightRule: amount === null ? null : rule } : { [name]: amount }, false)
      }
    }
    reset()
    if (focus) editor.view.focus()
  }
  return (
    <div className="relative" style={{ width }}>
      <input
        aria-label={label}
        aria-invalid={invalid || undefined}
        inputMode="decimal"
        placeholder={value === null ? 'Mixed' : undefined}
        value={draft ?? value ?? ''}
        onFocus={() => { editing.current = { editor, state: editor.state } }}
        onChange={(e) => { setDraft(e.target.value); setInvalid(false) }}
        onBlur={() => finish(false)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            finish(true)
          } else if (e.key === 'Escape') {
            e.preventDefault()
            reset()
            editor.view.focus()
          }
        }}
        className={cx(inputCls, 'h-7 pr-6 text-[12px] tabular-nums aria-invalid:border-danger')}
      />
      <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[11px] text-text-3">{inPoints ? 'pt' : '×'}</span>
    </div>
  )
}
