import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Users } from 'lucide-react'

import { formatCohortDisplay } from '@/shared/lib/formatCohortDisplay'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/Button'

import {
  FILTER_CONTROL,
  FILTER_LABEL,
  LevelCell,
  SearchField,
  SortTh,
  StudentCell,
  TH_STICKY,
  TablePanel,
  TableScroll,
} from './EnrollmentTableParts'
import { formatShortDate, matchesSearch, sortRows } from './enrollmentTable.utils'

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
  const [ordering, setOrdering] = useState('last_name')

  const cohortOptions = useMemo(() => {
    const map = new Map()
    for (const row of roster) {
      const id = row.cohorte_id
      if (id == null || map.has(id)) continue
      const label = (typeof row.cohorte_label === 'string' && row.cohorte_label.trim()) || formatCohortDisplay(row) || `Cohorte #${id}`
      map.set(id, { id, label })
    }
    return [...map.values()].sort((a, b) => a.label.localeCompare(b.label, 'fr'))
  }, [roster])

  const hasSansCohorte = useMemo(() => roster.some((r) => r.cohorte_id == null), [roster])
  const showCohort = cohortOptions.length > 0

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase()
    const filtered = roster.filter((row) => {
      if (cohorteId === '__none__' && row.cohorte_id != null) return false
      if (cohorteId && cohorteId !== '__none__' && String(row.cohorte_id) !== cohorteId) return false
      return matchesSearch(row, term)
    })
    return sortRows(filtered, ordering)
  }, [roster, q, cohorteId, ordering])

  const filtering = Boolean(q || cohorteId)
  const sortProps = { ordering, onChange: setOrdering }

  return (
    <TablePanel
      icon={Users}
      title="Effectif du cours"
      count={roster.length}
      subtitle={
        filtering
          ? `${rows.length} sur ${roster.length} correspondent aux filtres`
          : 'Inscriptions validées · cliquez sur un en-tête pour trier'
      }
      filters={
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <SearchField id="course-enrollments-search" value={q} onChange={setQ} />
          {showCohort ? (
            <div className="min-w-0 sm:w-64">
              <label htmlFor="course-enrollments-cohorte" className={FILTER_LABEL}>
                Cohorte
              </label>
              <select
                id="course-enrollments-cohorte"
                value={cohorteId}
                onChange={(e) => setCohorteId(e.target.value)}
                className={cn(FILTER_CONTROL, 'px-3')}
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
              className="h-10 shrink-0 px-4 text-sm"
            >
              Effacer
            </Button>
          ) : null}
        </div>
      }
    >
      {rows.length === 0 ? (
        <div className="px-4 py-16 text-center text-sm text-zinc-500 dark:text-zinc-400">
          {roster.length === 0
            ? 'Aucun étudiant validé pour ce cours (les demandes en attente sont dans l’onglet « Demandes d’inscriptions »).'
            : 'Aucun étudiant ne correspond à ces critères.'}
        </div>
      ) : (
        <TableScroll>
          <table className="w-full min-w-[44rem] text-left text-[13px] leading-snug">
            <thead>
              <tr>
                <th scope="col" className={cn(TH_STICKY, 'w-12 pl-4 pr-1 text-right text-zinc-400')}>
                  N°
                </th>
                <SortTh label="Étudiant" field="last_name" {...sortProps} />
                <SortTh label="Matricule" field="matricule" {...sortProps} />
                <SortTh label="INE" field="ine" {...sortProps} />
                {showCohort ? <SortTh label="Cohorte" field="cohorte" {...sortProps} /> : null}
                <SortTh label="Niveau" field="level" {...sortProps} />
                <SortTh label="Dossier" field="student_status" {...sortProps} />
                <SortTh label="Inscrit le" field="approved_at" {...sortProps} />
                <th scope="col" className={cn(TH_STICKY, 'w-10 pr-3')}>
                  <span className="sr-only">Fiche</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--app-border)]">
              {rows.map((row, idx) => (
                <tr key={row.id} className="group transition-colors hover:bg-[var(--app-hover)]">
                  <td className="py-2.5 pl-4 pr-1 text-right align-middle text-[12px] tabular-nums text-zinc-400">{idx + 1}</td>
                  <td className="px-3 py-2.5 align-middle">
                    <StudentCell row={row} />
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
                    <LevelCell row={row} />
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 align-middle">
                    <span className="inline-flex items-center gap-1.5 text-[12.5px] text-zinc-700 dark:text-zinc-300">
                      <span className={cn('size-1.5 rounded-full', DOSSIER_TONES[row.student_status] ?? 'bg-zinc-400')} aria-hidden />
                      {STUDENT_DOSSIER_LABELS[row.student_status] ?? row.student_status ?? '—'}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 align-middle text-[12.5px] tabular-nums text-zinc-500 dark:text-zinc-400" title="Date d’acceptation de l’inscription au cours">
                    {formatShortDate(row.approved_at || row.enrolled_at)}
                  </td>
                  <td className="py-2.5 pr-3 text-right align-middle">
                    <Link
                      to={`/teacher/students/${row.student_id}`}
                      aria-label={`Fiche de ${row.first_name} ${row.last_name}`}
                      className="inline-flex size-7 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-brand-50 hover:text-brand-700 group-hover:text-zinc-600 dark:hover:bg-brand-500/10 dark:hover:text-brand-200"
                    >
                      <ChevronRight size={16} aria-hidden />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableScroll>
      )}
    </TablePanel>
  )
}
