import { useEffect, useRef } from 'react'
import { AlertTriangle, Search, UserX, X } from 'lucide-react'

import { cn } from '@/shared/lib/cn'

import { SEMESTER_CREDITS, fold } from './maquetteModel'

/** Texte avec les occurrences de la recherche surlignées (sans tenir compte des accents). */
export function Highlight({ text, q }) {
  const value = String(text ?? '')
  const needle = fold(q?.trim() ?? '')
  if (!needle || !value) return value
  const hay = fold(value)
  const parts = []
  let from = 0
  let at = hay.indexOf(needle)
  while (at !== -1) {
    if (at > from) parts.push(value.slice(from, at))
    parts.push(
      <mark key={at} className="rounded-sm bg-secondary-200/80 px-0.5 text-inherit dark:bg-secondary-500/35">
        {value.slice(at, at + needle.length)}
      </mark>,
    )
    from = at + needle.length
    at = hay.indexOf(needle, from)
  }
  if (from < value.length) parts.push(value.slice(from))
  return parts
}

/** Ruban d'un semestre : une case par UE, largeur proportionnelle à ses crédits. */
export function CreditRibbon({ units, total = SEMESTER_CREDITS, className }) {
  const credits = units.reduce((s, u) => s + u.total_credits, 0)
  const scale = Math.max(total, credits) || 1
  return (
    <span className={cn('flex h-2 w-full gap-[2px] overflow-hidden rounded-full bg-[var(--app-subtle)]', className)} aria-hidden>
      {units.map((u, i) => (
        <span
          key={u.id}
          title={`${u.code} · ${u.name} · ${u.total_credits} cr.`}
          style={{ width: `${(u.total_credits / scale) * 100}%` }}
          className={cn(
            'h-full first:rounded-l-full last:rounded-r-full',
            u.issue ? 'bg-secondary-500' : i % 2 ? 'bg-brand-400 dark:bg-brand-400' : 'bg-brand-600 dark:bg-brand-500',
          )}
        />
      ))}
    </span>
  )
}

function SemesterTile({ slot, selected, dimmed, onToggle }) {
  const ok = slot.credits === SEMESTER_CREDITS
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={selected}
      className={cn(
        'flex min-w-0 flex-col gap-2 rounded-xl border p-2.5 text-left transition-colors',
        selected
          ? 'border-brand-500 bg-brand-50/70 ring-1 ring-brand-500 dark:bg-brand-500/10'
          : 'border-[var(--app-border)] bg-[var(--app-elevated)] hover:border-brand-400/60 hover:bg-[var(--app-hover)]',
        dimmed && 'opacity-55',
      )}
    >
      <span className="flex items-baseline justify-between gap-2">
        <span className="font-heading text-[15px] font-semibold">S{slot.semester}</span>
        <span
          className={cn(
            'text-[11px] font-semibold tabular-nums',
            ok ? 'text-[var(--app-muted)]' : 'text-secondary-700 dark:text-secondary-300',
          )}
        >
          {slot.credits}/{SEMESTER_CREDITS} cr.
        </span>
      </span>
      <CreditRibbon units={slot.units} />
      <span className="flex items-center justify-between gap-2 text-[11px] text-[var(--app-muted)]">
        <span className="truncate tabular-nums">
          {slot.units.length} UE · {slot.courseCount} cours
        </span>
        {slot.issues ? (
          <AlertTriangle size={12} className="shrink-0 text-secondary-600" aria-label={`${slot.issues} UE à revoir`} />
        ) : null}
      </span>
    </button>
  )
}

/**
 * Barre de recherche + frise des semestres (qui sert aussi de filtre) + filtres rapides.
 */
export function MaquetteFilters({ maquette, filters, onChange, counts }) {
  const inputRef = useRef(null)
  const set = (patch) => onChange({ ...filters, ...patch })
  const toggleSemester = (key) => {
    const next = new Set(filters.semesters)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    set({ semesters: next })
  }

  // « / » place le curseur dans la recherche (hors champ de saisie).
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey) return
      const tag = document.activeElement?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || document.activeElement?.isContentEditable) return
      e.preventDefault()
      inputRef.current?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const byLevel = []
  for (const slot of maquette.semesters) {
    const last = byLevel[byLevel.length - 1]
    if (last && last.level.id === slot.level.id) last.slots.push(slot)
    else byLevel.push({ level: slot.level, slots: [slot] })
  }
  const anyFilter = filters.q || filters.semesters.size || filters.unassigned || filters.issues
  const totalUnassigned = maquette.semesters.reduce((n, s) => n + s.unassigned, 0)
  const totalIssues = maquette.semesters.reduce((n, s) => n + s.issues, 0) + maquette.unplaced.filter((u) => u.issue).length

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-[var(--app-border)] bg-[var(--app-elevated)] p-3">
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-[min(100%,14rem)] flex-1">
          <span className="sr-only">Rechercher dans la maquette</span>
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--app-muted)]" aria-hidden />
          <input
            ref={inputRef}
            type="search"
            value={filters.q}
            onChange={(e) => set({ q: e.target.value })}
            onKeyDown={(e) => e.key === 'Escape' && set({ q: '' })}
            placeholder="Rechercher un cours, une UE, un code, un enseignant, un objectif…"
            className="h-10 w-full rounded-xl border border-[var(--app-border)] bg-[var(--app-canvas)] pl-9 pr-10 text-base outline-none sm:text-[13.5px] transition-colors placeholder:text-[var(--app-muted)] focus:border-brand-500"
          />
          {filters.q ? (
            <button
              type="button"
              onClick={() => set({ q: '' })}
              aria-label="Effacer la recherche"
              className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-[var(--app-muted)] hover:bg-[var(--app-subtle)]"
            >
              <X size={14} aria-hidden />
            </button>
          ) : (
            <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded border border-[var(--app-border)] px-1.5 text-[10.5px] text-[var(--app-muted)]">/</kbd>
          )}
        </label>
        <QuickToggle
          active={filters.unassigned}
          onClick={() => set({ unassigned: !filters.unassigned })}
          icon={UserX}
          label="Sans enseignant"
          count={totalUnassigned}
        />
        <QuickToggle
          active={filters.issues}
          onClick={() => set({ issues: !filters.issues })}
          icon={AlertTriangle}
          label="UE à revoir"
          count={totalIssues}
        />
      </div>

      {maquette.semesters.length ? (
        <div className="flex gap-3 overflow-x-auto pb-0.5">
          {byLevel.map(({ level, slots }) => (
            <div key={level.id} className="flex min-w-[min(14rem,80vw)] flex-1 flex-col gap-1.5">
              <span className="px-0.5 text-[11.5px] font-medium text-[var(--app-muted)]">{level.name}</span>
              <div className="grid flex-1 grid-cols-2 gap-1.5">
                {slots.map((slot) => (
                  <SemesterTile
                    key={slot.key}
                    slot={slot}
                    selected={filters.semesters.has(slot.key)}
                    dimmed={filters.semesters.size > 0 && !filters.semesters.has(slot.key)}
                    onToggle={() => toggleSemester(slot.key)}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[var(--app-muted)]">
        <span className="tabular-nums" aria-live="polite">
          {anyFilter
            ? `${counts.units} UE · ${counts.courses} cours affichés`
            : 'Cliquez un ou plusieurs semestres pour filtrer ; la recherche couvre codes, intitulés, enseignants, objectifs et prérequis.'}
        </span>
        {anyFilter ? (
          <button
            type="button"
            onClick={() => onChange({ q: '', semesters: new Set(), unassigned: false, issues: false })}
            className="rounded-md px-2 py-1 font-medium text-brand-700 hover:bg-[var(--app-hover)] dark:text-brand-300"
          >
            Tout afficher
          </button>
        ) : null}
      </div>
    </div>
  )
}

function QuickToggle({ active, onClick, icon: Icon, label, count }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      disabled={!count && !active}
      className={cn(
        'flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 text-[12.5px] font-medium transition-colors disabled:opacity-45',
        active
          ? 'border-secondary-500 bg-secondary-50 text-secondary-800 dark:bg-secondary-500/15 dark:text-secondary-100'
          : 'border-[var(--app-border)] hover:bg-[var(--app-hover)]',
      )}
    >
      <Icon size={14} aria-hidden /> {label}
      <span className="rounded-md bg-[var(--app-subtle)] px-1.5 text-[11px] tabular-nums">{count}</span>
    </button>
  )
}
