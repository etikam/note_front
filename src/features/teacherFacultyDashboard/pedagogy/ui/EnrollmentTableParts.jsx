import { Link } from 'react-router-dom'
import { ArrowDown, Search } from 'lucide-react'

import { cn } from '@/shared/lib/cn'

import { initials, nextOrdering } from './enrollmentTable.utils'

/** En-tête de colonne collant (même fond que les en-têtes triables). */
export const TH_STICKY =
  'sticky top-0 z-[1] border-b border-[var(--app-border)] bg-zinc-50 py-2.5 text-[12px] font-medium text-zinc-500 dark:bg-[color-mix(in_srgb,var(--app-elevated)_92%,black)] dark:text-zinc-400'

export const FILTER_LABEL = 'mb-1.5 block text-[12px] font-medium text-zinc-600 dark:text-zinc-400'

export const FILTER_CONTROL = cn(
  'h-10 w-full rounded-xl border border-zinc-200 bg-white text-base leading-none sm:text-sm',
  'focus:outline-none focus:ring-2 focus:ring-brand-500/50',
  'dark:border-[var(--app-border)] dark:bg-[color-mix(in_srgb,var(--app-elevated)_95%,black)]',
)

/** Cadre commun : bordure arrondie, en-tête (titre, filtres) puis contenu. */
export function TablePanel({ icon: Icon, title, count, subtitle, actions, filters, children }) {
  return (
    <div className="w-full min-w-0 max-w-full overflow-hidden rounded-2xl border border-[var(--app-border)] bg-[var(--app-elevated)]">
      <div className="flex flex-col gap-4 border-b border-[var(--app-border)] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-[min(100%,18rem)] flex-1 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-200">
              <Icon size={20} aria-hidden />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-semibold tracking-tight text-zinc-900 [overflow-wrap:anywhere] dark:text-zinc-50">
                {title}
                <span className="ml-2 rounded-full bg-zinc-100 px-2 py-0.5 align-middle text-[12px] font-semibold tabular-nums text-zinc-700 dark:bg-white/10 dark:text-zinc-200">
                  {count}
                </span>
              </h2>
              <p className="mt-0.5 text-[12.5px] text-zinc-500 dark:text-zinc-400">{subtitle}</p>
            </div>
          </div>
          {actions ? <div className="flex w-full flex-wrap gap-2 sm:w-auto [&>*]:flex-1 sm:[&>*]:flex-none">{actions}</div> : null}
        </div>
        {filters}
      </div>
      {children}
    </div>
  )
}

export function SearchField({ id, value, onChange, placeholder = 'Nom, matricule, INE…' }) {
  return (
    <div className="min-w-[min(100%,14rem)] flex-1">
      <label htmlFor={id} className={FILTER_LABEL}>
        Rechercher
      </label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400" aria-hidden />
        <input
          id={id}
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={cn(FILTER_CONTROL, 'pl-10 pr-3 placeholder:text-zinc-400')}
        />
      </div>
    </div>
  )
}

/** Zone de défilement du tableau (en-tête collant, défilement horizontal sur mobile). */
export function TableScroll({ children }) {
  return (
    <div className="max-h-[70vh] w-full min-w-0 max-w-full overflow-auto overscroll-x-contain [-webkit-overflow-scrolling:touch]">
      {children}
    </div>
  )
}

export function SortTh({ label, field, ordering, onChange, className }) {
  const active = ordering === field || ordering === `-${field}`
  const desc = ordering === `-${field}`
  return (
    <th
      scope="col"
      aria-sort={active ? (desc ? 'descending' : 'ascending') : 'none'}
      className={cn(TH_STICKY, 'px-3', className)}
    >
      <button
        type="button"
        onClick={() => onChange(nextOrdering(ordering, field))}
        className={cn(
          'inline-flex max-w-full items-center gap-1.5 rounded-md text-left outline-none transition-colors',
          'hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-brand-500 dark:hover:text-zinc-200',
        )}
      >
        <span className="truncate">{label}</span>
        <ArrowDown
          className={cn(
            'size-3.5 shrink-0 text-zinc-400 transition-transform',
            active && 'text-brand-600 dark:text-brand-400',
            desc && 'rotate-180',
          )}
          aria-hidden
        />
      </button>
    </th>
  )
}

/** Avatar (photo ou initiales) puis NOM Prénom, avec lien vers la fiche. */
export function StudentCell({ row }) {
  return (
    <Link
      to={`/teacher/students/${row.student_id}`}
      className="flex min-w-0 items-center gap-2.5 outline-none hover:underline focus-visible:underline decoration-zinc-300 underline-offset-2"
    >
      {row.photo_url ? (
        <img src={row.photo_url} alt="" className="size-8 shrink-0 rounded-full object-cover" />
      ) : (
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-100 text-[11px] font-semibold text-brand-700 dark:bg-brand-500/15 dark:text-brand-200">
          {initials(row.first_name, row.last_name)}
        </span>
      )}
      <span className="min-w-0 truncate">
        <span className="font-semibold uppercase text-zinc-900 dark:text-zinc-50">{row.last_name}</span>{' '}
        <span className="text-zinc-700 dark:text-zinc-300">{row.first_name}</span>
      </span>
    </Link>
  )
}

export function LevelCell({ row }) {
  return (
    <>
      <span className="font-semibold">{row.level_compact || row.level_name || '—'}</span>
      {row.department_code ? <span className="text-zinc-400"> · {row.department_code}</span> : null}
    </>
  )
}
