import { useCallback, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDown, ChevronRight, Search, Users } from 'lucide-react'

import { formatCohortDisplay } from '@/shared/lib/formatCohortDisplay'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/Button'

function initials(first, last) {
  const a = `${first?.[0] ?? ''}${last?.[0] ?? ''}`.trim()
  return a ? a.toUpperCase() : '?'
}

/** Inscription au cours côté API (seules ces lignes apparaissent dans l’onglet « Inscrits »). */
const ENROLLMENT_ACCEPTED = 'approved'

/** Libellé dossier étudiant (évite le doublon « Inscrit » côté annuaire vs inscription au cours). */
const STUDENT_DOSSIER_LABELS = {
  ACTIVE: 'Actif',
  INACTIVE: 'Inactif',
  SUSPENDED: 'Suspendu',
  EXCLUDED: 'Exclu',
  COMPLETED: 'Terminé',
}

const DOSSIER_TONES = {
  ACTIVE: 'bg-green-500',
  INACTIVE: 'bg-zinc-400',
  SUSPENDED: 'bg-orange-500',
  EXCLUDED: 'bg-red-500',
  COMPLETED: 'bg-brand-500',
}

const FILTER_LABEL = 'mb-1.5 block text-[12px] font-medium text-zinc-600 dark:text-zinc-400'

/** Hauteur commune des champs (recherche / select / bouton). */
const FILTER_CONTROL_H = 'h-10'

const DEFAULT_ORDERING = 'last_name'

function nextOrdering(current, field) {
  if (current === field) return `-${field}`
  if (current === `-${field}`) return field
  return field
}

/** Valeur de tri stable (chaîne ou nombre). */
function sortKey(row, field) {
  switch (field) {
    case 'last_name':
      return `${(row.last_name || '').toLowerCase()}\t${(row.first_name || '').toLowerCase()}`
    case 'matricule':
      return (row.matricule || '').toLowerCase()
    case 'ine':
      return (row.INE || '').toLowerCase()
    case 'student_status':
      return (row.student_status || '').toLowerCase()
    case 'cohorte':
      return (row.cohorte_label || '').toLowerCase()
    case 'level':
      return (row.level_compact || row.level_name || '').toLowerCase()
    case 'department_code':
      return (row.department_code || '').toLowerCase()
    case 'enrolled_at':
      return row.enrolled_at ? new Date(row.enrolled_at).getTime() : 0
    case 'approved_at':
      return row.approved_at ? new Date(row.approved_at).getTime() : 0
    default:
      return ''
  }
}

function compareEnrollment(a, b, field, desc) {
  if (field === 'cohorte') {
    const la = (a.cohorte_label || '').trim()
    const lb = (b.cohorte_label || '').trim()
    if (!la && !lb) {
      /* continue to tie-break */
    } else if (!la) return desc ? -1 : 1
    else if (!lb) return desc ? 1 : -1
  }
  const va = sortKey(a, field)
  const vb = sortKey(b, field)
  let cmp = 0
  if (typeof va === 'number' && typeof vb === 'number') {
    cmp = va - vb
  } else {
    cmp = String(va).localeCompare(String(vb), 'fr', { sensitivity: 'base' })
  }
  if (cmp !== 0) return desc ? -cmp : cmp
  const tie = `${a.matricule || ''}`.localeCompare(`${b.matricule || ''}`, 'fr', { sensitivity: 'base' })
  return desc ? -tie : tie
}

function SortTh({ label, field, ordering, onChange, align = 'left', className }) {
  const active = ordering === field || ordering === `-${field}`
  const desc = ordering === `-${field}`
  return (
    <th
      scope="col"
      className={cn(
        'sticky top-0 z-[1] border-b border-[var(--app-border)] bg-zinc-50 px-3 py-2.5 text-[12px] font-medium text-zinc-500',
        'dark:bg-[color-mix(in_srgb,var(--app-elevated)_92%,black)] dark:text-zinc-400',
        align === 'right' && 'text-right',
        align === 'center' && 'text-center',
        className,
      )}
    >
      <button
        type="button"
        onClick={() => onChange(nextOrdering(ordering, field))}
        className={cn(
          'inline-flex max-w-full items-center gap-1.5 rounded-md text-left outline-none transition-colors',
          'hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-brand-500 dark:hover:text-zinc-200',
          align === 'right' && 'ml-auto flex-row-reverse',
          align === 'center' && 'mx-auto',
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

/**
 * Onglet « Inscrits » d’un cours : recherche, filtre cohorte et tableau triable.
 * N’affiche **que** les inscriptions au cours au statut **approuvé** (acceptées) — ni « en attente » ni « rejeté ».
 * @param {{ enrollments: Array<Record<string, unknown>> }} props
 */
export function CourseEnrollmentsSection({ enrollments = [] }) {
  const roster = useMemo(
    () => enrollments.filter((e) => String(e.status) === ENROLLMENT_ACCEPTED),
    [enrollments],
  )
  const [q, setQ] = useState('')
  const [cohorteId, setCohorteId] = useState('')
  const [ordering, setOrdering] = useState(DEFAULT_ORDERING)

  const cohortOptions = useMemo(() => {
    const map = new Map()
    for (const row of roster) {
      const id = row.cohorte_id
      if (id == null) continue
      if (map.has(id)) continue
      const label = (typeof row.cohorte_label === 'string' && row.cohorte_label.trim()) || formatCohortDisplay(row) || `Cohorte #${id}`
      map.set(id, { id, label })
    }
    return [...map.values()].sort((a, b) => a.label.localeCompare(b.label, 'fr'))
  }, [roster])

  const hasSansCohorte = useMemo(() => roster.some((r) => r.cohorte_id == null), [roster])
  const showCohort = cohortOptions.length > 0

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase()
    return roster.filter((row) => {
      if (cohorteId) {
        if (cohorteId === '__none__') {
          if (row.cohorte_id != null) return false
        } else if (String(row.cohorte_id) !== String(cohorteId)) {
          return false
        }
      }
      if (!term) return true
      const haystack = [
        row.matricule,
        row.first_name,
        row.last_name,
        row.INE,
        row.email,
        row.cohorte_label,
        row.level_compact,
        row.level_name,
        row.department_code,
      ]
        .filter((x) => x != null && x !== '')
        .join(' ')
        .toLowerCase()
      if (haystack.includes(term)) return true
      const words = term.split(/\s+/).filter(Boolean)
      return words.every((w) => haystack.includes(w))
    })
  }, [roster, q, cohorteId])

  const orderedRows = useMemo(() => {
    const desc = ordering.startsWith('-')
    const field = desc ? ordering.slice(1) : ordering
    const rows = [...filtered]
    rows.sort((a, b) => compareEnrollment(a, b, field, desc))
    return rows
  }, [filtered, ordering])

  const handleOrderingChange = useCallback((next) => {
    setOrdering(next)
  }, [])

  const filtering = Boolean(q || cohorteId)

  return (
    <div className="w-full min-w-0 max-w-full">
      <div className="w-full min-w-0 max-w-full overflow-hidden rounded-2xl border border-[var(--app-border)] bg-[var(--app-elevated)]">
        <div className="flex flex-col gap-4 border-b border-[var(--app-border)] p-4 sm:p-5">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-200">
              <Users size={20} aria-hidden />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
                Effectif du cours
                <span className="ml-2 rounded-full bg-zinc-100 px-2 py-0.5 align-middle text-[12px] font-semibold tabular-nums text-zinc-700 dark:bg-white/10 dark:text-zinc-200">
                  {roster.length}
                </span>
              </h2>
              <p className="mt-0.5 text-[12.5px] text-zinc-500 dark:text-zinc-400">
                {filtering
                  ? `${orderedRows.length} sur ${roster.length} correspondent aux filtres`
                  : `Inscriptions validées · cliquez sur un en-tête pour trier`}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="min-w-0 flex-1">
              <label htmlFor="course-enrollments-search" className={FILTER_LABEL}>
                Rechercher
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400" aria-hidden />
                <input
                  id="course-enrollments-search"
                  type="search"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Nom, matricule, INE…"
                  className={cn(
                    FILTER_CONTROL_H,
                    'w-full rounded-xl border border-zinc-200 bg-white pl-10 pr-3 text-sm leading-none',
                    'placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-brand-500/50',
                    'dark:border-[var(--app-border)] dark:bg-[color-mix(in_srgb,var(--app-elevated)_95%,black)]',
                  )}
                />
              </div>
            </div>
            {showCohort ? (
              <div className="min-w-0 sm:w-64">
                <label htmlFor="course-enrollments-cohorte" className={FILTER_LABEL}>
                  Cohorte
                </label>
                <select
                  id="course-enrollments-cohorte"
                  value={cohorteId}
                  onChange={(e) => setCohorteId(e.target.value)}
                  className={cn(
                    FILTER_CONTROL_H,
                    'w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm leading-none',
                    'focus:outline-none focus:ring-2 focus:ring-brand-500/50',
                    'dark:border-[var(--app-border)] dark:bg-[color-mix(in_srgb,var(--app-elevated)_95%,black)]',
                  )}
                >
                  <option value="">Toutes les cohortes</option>
                  {hasSansCohorte ? <option value="__none__">Sans cohorte</option> : null}
                  {cohortOptions.map((o) => (
                    <option key={o.id} value={String(o.id)}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
            {filtering ? (
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setQ('')
                  setCohorteId('')
                }}
                className={cn(FILTER_CONTROL_H, 'shrink-0 px-4 text-sm')}
              >
                Effacer
              </Button>
            ) : null}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="px-4 py-16 text-center text-sm text-zinc-500 dark:text-zinc-400">
            {roster.length === 0
              ? 'Aucun étudiant validé pour ce cours (les demandes en attente sont dans l’onglet « Demandes d’inscriptions »).'
              : 'Aucun étudiant ne correspond à ces critères.'}
          </div>
        ) : (
          <div className="max-h-[70vh] w-full min-w-0 max-w-full overflow-auto overscroll-x-contain [-webkit-overflow-scrolling:touch]">
            <table className="w-full min-w-[44rem] text-left text-[13px] leading-snug">
              <thead>
                <tr>
                  <th
                    scope="col"
                    className="sticky top-0 z-[1] w-12 border-b border-[var(--app-border)] bg-zinc-50 py-2.5 pl-4 pr-1 text-right text-[12px] font-medium text-zinc-400 dark:bg-[color-mix(in_srgb,var(--app-elevated)_92%,black)]"
                  >
                    N°
                  </th>
                  <SortTh label="Étudiant" field="last_name" ordering={ordering} onChange={handleOrderingChange} className="pl-3" />
                  <SortTh label="Matricule" field="matricule" ordering={ordering} onChange={handleOrderingChange} />
                  <SortTh label="INE" field="ine" ordering={ordering} onChange={handleOrderingChange} />
                  {showCohort ? <SortTh label="Cohorte" field="cohorte" ordering={ordering} onChange={handleOrderingChange} /> : null}
                  <SortTh label="Niveau" field="level" ordering={ordering} onChange={handleOrderingChange} />
                  <SortTh label="Dossier" field="student_status" ordering={ordering} onChange={handleOrderingChange} />
                  <SortTh label="Inscrit le" field="approved_at" ordering={ordering} onChange={handleOrderingChange} />
                  <th
                    scope="col"
                    className="sticky top-0 z-[1] w-10 border-b border-[var(--app-border)] bg-zinc-50 pr-3 dark:bg-[color-mix(in_srgb,var(--app-elevated)_92%,black)]"
                  >
                    <span className="sr-only">Fiche</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--app-border)]">
                {orderedRows.map((row, idx) => {
                  const dossierLabel = STUDENT_DOSSIER_LABELS[row.student_status] ?? row.student_status ?? '—'
                  const acceptedAt = row.approved_at || row.enrolled_at
                  const href = `/teacher/students/${row.student_id}`
                  return (
                    <tr key={row.id} className="group transition-colors hover:bg-[var(--app-hover)]">
                      <td className="py-2.5 pl-4 pr-1 text-right align-middle text-[12px] tabular-nums text-zinc-400">{idx + 1}</td>
                      <td className="py-2.5 pl-3 pr-3 align-middle">
                        <Link to={href} className="flex min-w-0 items-center gap-2.5 outline-none focus-visible:underline">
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
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 align-middle font-mono text-[12px] tabular-nums text-zinc-700 dark:text-zinc-200">
                        {row.matricule || '—'}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 align-middle font-mono text-[12px] tabular-nums text-zinc-500 dark:text-zinc-400">
                        {row.INE || '—'}
                      </td>
                      {showCohort ? (
                        <td className="max-w-[12rem] truncate px-3 py-2.5 align-middle text-[12.5px] text-zinc-600 dark:text-zinc-300" title={row.cohorte_label || ''}>
                          {row.cohorte_label || '—'}
                        </td>
                      ) : null}
                      <td className="whitespace-nowrap px-3 py-2.5 align-middle text-[12.5px] text-zinc-700 dark:text-zinc-300">
                        <span className="font-semibold">{row.level_compact || row.level_name || '—'}</span>
                        {row.department_code ? <span className="text-zinc-400"> · {row.department_code}</span> : null}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 align-middle">
                        <span className="inline-flex items-center gap-1.5 text-[12.5px] text-zinc-700 dark:text-zinc-300">
                          <span className={cn('size-1.5 rounded-full', DOSSIER_TONES[row.student_status] ?? 'bg-zinc-400')} aria-hidden />
                          {dossierLabel}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 align-middle text-[12.5px] tabular-nums text-zinc-500 dark:text-zinc-400" title="Date d’acceptation de l’inscription au cours">
                        {acceptedAt ? new Date(acceptedAt).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                      </td>
                      <td className="py-2.5 pr-3 text-right align-middle">
                        <Link
                          to={href}
                          aria-label={`Fiche de ${row.first_name} ${row.last_name}`}
                          className="inline-flex size-7 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-brand-50 hover:text-brand-700 group-hover:text-zinc-600 dark:hover:bg-brand-500/10 dark:hover:text-brand-200"
                        >
                          <ChevronRight size={16} aria-hidden />
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
