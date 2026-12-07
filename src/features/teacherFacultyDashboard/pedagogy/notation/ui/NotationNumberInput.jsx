import { cn } from '@/shared/lib/cn'

const BASE =
  'w-full rounded-lg border px-2 py-2 text-center text-base tabular-nums transition-colors sm:py-1.5 sm:text-sm ' +
  'border-zinc-200 bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/40 ' +
  'dark:border-[var(--app-border)] dark:bg-[color-mix(in_srgb,var(--app-elevated)_95%,black)]'

const NOTE_INPUT_SELECTOR = 'input[data-notation-input]:not(:disabled)'

/**
 * Saisie décimale libre : `type="number"` bloque souvent le « . » ou la « , » selon le navigateur / la locale.
 * On garde une chaîne avec au plus un séparateur (point normalisé).
 */
function sanitizeNoteDecimalInput(raw) {
  if (raw == null) return ''
  let s = String(raw).replace(',', '.')
  s = s.replace(/[^\d.]/g, '')
  const dot = s.indexOf('.')
  if (dot === -1) return s
  const intPart = s.slice(0, dot)
  const frac = s.slice(dot + 1).replace(/\./g, '')
  return intPart + '.' + frac
}

/** Entrée (ou « Suivant » du clavier mobile) : passe à la case de note suivante ; la sortie de case enregistre. */
function focusNextNoteInput(current) {
  const inputs = [...document.querySelectorAll(NOTE_INPUT_SELECTOR)]
  const next = inputs[inputs.indexOf(current) + 1]
  if (next) {
    next.focus()
    next.select()
  } else {
    current.blur()
  }
}

/**
 * @param {{
 *   id: string
 *   label: string  — nom accessible complet (« Note 1 — Diallo »)
 *   caption?: string  — libellé visible au-dessus de la case (vue cartes) ; sinon libellé masqué
 *   value: string
 *   disabled?: boolean
 *   className?: string
 *   onChange: (v: string) => void
 *   onBlur: () => void
 * }} props
 */
export function NotationNumberInput({ id, label, caption, value, disabled, className, onChange, onBlur }) {
  return (
    <div className="min-w-0">
      <label
        htmlFor={id}
        className={caption ? 'mb-1 block text-center text-[11px] font-semibold text-zinc-500 dark:text-zinc-400' : 'sr-only'}
      >
        {caption ?? label}
      </label>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        enterKeyHint="next"
        autoComplete="off"
        spellCheck={false}
        data-notation-input=""
        aria-label={caption ? label : undefined}
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(sanitizeNoteDecimalInput(e.target.value))}
        onBlur={onBlur}
        onKeyDown={(e) => {
          if (e.key !== 'Enter') return
          e.preventDefault()
          focusNextNoteInput(e.currentTarget)
        }}
        className={cn(BASE, 'min-w-[4.5rem]', disabled && 'cursor-not-allowed opacity-45', className)}
      />
    </div>
  )
}
