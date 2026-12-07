import { useMemo } from 'react'
import { Search } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'

import { useStudentCourses } from '@/features/student/hooks/useStudentResources'
import {
  LEVEL_ALL,
  STATUS_ALL,
  countByStatus,
  defaultLevel,
  filterCourses,
  groupCourses,
  levelOptions,
} from '@/features/student/lib/courseGroups'
import { StudentCourseList } from '@/features/student/ui/StudentCourseList'
import { StudentEmptyState } from '@/features/student/ui/StudentEmptyState'
import { StudentFilterChip, StudentFiltersBar, StudentFiltersDivider } from '@/features/student/ui/StudentFiltersBar'
import { StudentPageHeader } from '@/features/student/ui/StudentPageHeader'
import { cn } from '@/shared/lib/cn'
import { Spinner } from '@/shared/ui/Spinner'

const STATUS_OPTIONS = [
  { value: STATUS_ALL, label: 'Tous les statuts' },
  { value: 'approved', label: 'Approuvés' },
  { value: 'pending', label: 'En attente' },
  { value: 'rejected', label: 'Rejetés' },
]

const CONTROL =
  'h-11 w-full rounded-xl border border-[var(--app-border)] bg-[var(--app-elevated)] text-sm text-[var(--app-fg)] outline-none focus:ring-2 focus:ring-brand-500/40 lg:h-10'

export function StudentCoursesPage() {
  const { data, loading } = useStudentCourses({ page_size: 100 })
  const rows = useMemo(() => data?.results ?? [], [data])
  const options = useMemo(() => levelOptions(rows), [rows])

  // Filtres dans l'URL : ils survivent au retour depuis la fiche d'un cours.
  const [params, setParams] = useSearchParams()
  const fallbackLevel = defaultLevel(options)
  const rawLevel = params.get('niveau')
  const level = rawLevel === LEVEL_ALL || options.some((o) => o.key === rawLevel) ? rawLevel : fallbackLevel
  const status = STATUS_OPTIONS.some((o) => o.value === params.get('statut')) ? params.get('statut') : STATUS_ALL
  const search = params.get('q') ?? ''

  function update(key, value, defaultValue) {
    const next = new URLSearchParams(params)
    if (value === defaultValue || value === '') next.delete(key)
    else next.set(key, value)
    setParams(next, { replace: true })
  }

  const inLevel = useMemo(() => filterCourses(rows, { level, search }), [rows, level, search])
  const statusCounts = useMemo(() => countByStatus(inLevel), [inLevel])
  const filtered = useMemo(() => filterCourses(inLevel, { status }), [inLevel, status])
  const groups = useMemo(() => groupCourses(filtered), [filtered])

  const filtering = level !== fallbackLevel || status !== STATUS_ALL || search !== ''
  const singleLevel = level !== LEVEL_ALL

  return (
    <div className="flex flex-col gap-5">
      <StudentPageHeader
        title="Mes cours"
        description="Vos cours par niveau et par semestre. Choisissez un niveau antérieur pour retrouver les cours déjà suivis."
      />

      {loading ? (
        <div className="flex justify-center py-16">
          <Spinner size="lg" label="Chargement des cours" />
        </div>
      ) : rows.length === 0 ? (
        <StudentEmptyState title="Aucun cours" description="Demandez une inscription depuis la page « Inscriptions »." />
      ) : (
        <>
          <div className="flex flex-col gap-3 rounded-2xl border border-[var(--app-border)] bg-[var(--app-elevated)] p-3 sm:p-4">
            {options.length > 0 ? (
              <StudentFiltersBar aria-label="Niveau" className="-mx-3 px-3 sm:mx-0 sm:px-0">
                {options.map((o) => (
                  <StudentFilterChip key={o.key} active={level === o.key} onClick={() => update('niveau', o.key, fallbackLevel)}>
                    <span title={o.name}>
                      {o.short}
                      {o.current ? <span className="font-medium opacity-80"> · actuel</span> : null}
                    </span>
                    <span className="ml-1.5 tabular-nums opacity-60">{o.count}</span>
                  </StudentFilterChip>
                ))}
                <StudentFiltersDivider />
                <StudentFilterChip active={level === LEVEL_ALL} onClick={() => update('niveau', LEVEL_ALL, fallbackLevel)}>
                  Tous les niveaux
                  <span className="ml-1.5 tabular-nums opacity-60">{rows.length}</span>
                </StudentFilterChip>
              </StudentFiltersBar>
            ) : null}

            <div className="flex flex-wrap gap-2">
              <label className="relative min-w-[min(100%,14rem)] flex-1">
                <span className="sr-only">Rechercher un cours</span>
                <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--app-muted)]" aria-hidden />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => update('q', e.target.value, '')}
                  placeholder="Code, intitulé, UE, enseignant…"
                  className={cn(CONTROL, 'pl-9 pr-3 placeholder:text-[var(--app-muted)]')}
                />
              </label>
              <label className="w-full sm:w-52">
                <span className="sr-only">Statut de l’inscription</span>
                <select value={status} onChange={(e) => update('statut', e.target.value, STATUS_ALL)} className={cn(CONTROL, 'px-3')}>
                  {STATUS_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                      {o.value === STATUS_ALL ? ` (${inLevel.length})` : ` (${statusCounts[o.value]})`}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="-mt-1 flex flex-wrap items-center justify-between gap-2 px-0.5 text-[12.5px] text-[var(--app-muted)]">
            <p aria-live="polite">
              {filtered.length} cours affiché{filtered.length > 1 ? 's' : ''}
              {filtered.length !== rows.length ? ` sur ${rows.length}` : ''}
            </p>
            {filtering ? (
              <button
                type="button"
                onClick={() => setParams(new URLSearchParams(), { replace: true })}
                className="rounded-md px-1.5 py-1 font-semibold text-brand-700 hover:bg-brand-500/10 dark:text-brand-200"
              >
                Réinitialiser les filtres
              </button>
            ) : null}
          </div>

          {filtered.length === 0 ? (
            <StudentEmptyState title="Aucun cours ne correspond" description="Modifiez la recherche, le niveau ou le statut." />
          ) : (
            <StudentCourseList groups={groups} showLevelHeadings={!singleLevel || groups.length > 1} openAll={singleLevel || search !== ''} />
          )}
        </>
      )}
    </div>
  )
}
