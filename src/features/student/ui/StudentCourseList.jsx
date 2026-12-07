import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'

import { ENROLLMENT_STATUS_UI, STUDENT_BADGE } from '@/features/student/student.constants'
import { cn } from '@/shared/lib/cn'

const RELATION_LABEL = {
  current: 'Niveau actuel',
  previous: 'Niveau antérieur',
  above: 'Niveau supérieur',
}

/** « 4 cours · 12 crédits » (crédits des seules inscriptions approuvées). */
function groupMeta(count, credits) {
  return [`${count} cours`, credits ? `${credits} crédit${credits > 1 ? 's' : ''}` : null].filter(Boolean).join(' · ')
}

function periodLabel(period) {
  return period.semester != null ? `Semestre ${period.semester}` : 'Semestre non renseigné'
}

function CourseRow({ row }) {
  const statusUi = row.status !== 'approved' ? ENROLLMENT_STATUS_UI[row.status] : null
  const meta = [row.teaching_unit_code, row.teacher_name].filter(Boolean).join(' · ')
  return (
    <li>
      <Link
        to={`/student/courses/${row.course_id}`}
        className="group/row flex items-center gap-3 px-4 py-3 outline-none transition-colors hover:bg-[var(--app-hover)] focus-visible:bg-[var(--app-hover)] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ring-focus)]"
      >
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="font-mono text-[11.5px] font-semibold text-[var(--app-muted)]">{row.course_code}</span>
            <span className="min-w-0 text-sm font-medium text-[var(--app-fg)] [overflow-wrap:anywhere]">{row.course_name}</span>
          </p>
          {meta ? <p className="mt-0.5 truncate text-[12.5px] text-[var(--app-muted)]">{meta}</p> : null}
        </div>
        {statusUi ? <span className={cn(STUDENT_BADGE, 'shrink-0', statusUi.className)}>{statusUi.label}</span> : null}
        {row.credits != null ? (
          <span className="hidden shrink-0 text-[12px] tabular-nums text-[var(--app-muted)] sm:inline" title="Crédits">
            {row.credits} cr.
          </span>
        ) : null}
        <ChevronRight size={16} className="shrink-0 text-[var(--app-muted)] transition-transform group-hover/row:translate-x-0.5" aria-hidden />
      </Link>
    </li>
  )
}

function PeriodSection({ period, defaultOpen }) {
  return (
    <details open={defaultOpen} className="group overflow-hidden rounded-xl border border-[var(--app-border)] bg-[var(--app-elevated)]">
      <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 outline-none hover:bg-[var(--app-hover)] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ring-focus)] [&::-webkit-details-marker]:hidden">
        <ChevronRight size={16} className="shrink-0 text-[var(--app-muted)] transition-transform group-open:rotate-90" aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="text-sm font-semibold text-[var(--app-fg)]">{periodLabel(period)}</span>
          {period.year ? <span className="ml-2 text-[12.5px] text-[var(--app-muted)]">{period.year}</span> : null}
        </span>
        <span className="shrink-0 text-[12px] tabular-nums text-[var(--app-muted)]">{groupMeta(period.rows.length, period.credits)}</span>
      </summary>
      <ul className="divide-y divide-[var(--app-border)] border-t border-[var(--app-border)]">
        {period.rows.map((row) => (
          <CourseRow key={row.id} row={row} />
        ))}
      </ul>
    </details>
  )
}

/**
 * Cours regroupés par niveau puis par semestre, en sections repliables.
 * ``openAll`` : tout déplier (recherche en cours, un seul niveau affiché) ; sinon seul le niveau actuel est déplié.
 */
export function StudentCourseList({ groups, showLevelHeadings, openAll }) {
  return (
    <div className="flex flex-col gap-6">
      {groups.map((level) => (
        <section key={level.key} aria-label={level.name} className="flex flex-col gap-2.5">
          {showLevelHeadings ? (
            <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-0.5">
              <h2 className="flex flex-wrap items-center gap-2 font-heading text-base font-semibold text-[var(--app-fg)]">
                {level.name}
                {RELATION_LABEL[level.relation] ? (
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-[11px] font-semibold',
                      level.relation === 'current'
                        ? 'bg-brand-500/10 text-brand-700 dark:text-brand-200'
                        : 'bg-[var(--app-subtle)] text-[var(--app-muted)]',
                    )}
                  >
                    {RELATION_LABEL[level.relation]}
                  </span>
                ) : null}
              </h2>
              <p className="text-[12.5px] tabular-nums text-[var(--app-muted)]">{groupMeta(level.count, level.credits)}</p>
            </header>
          ) : null}
          {level.periods.map((period) => (
            <PeriodSection
              key={`${period.key}-${openAll ? 'all' : 'auto'}`}
              period={period}
              defaultOpen={openAll || level.relation === 'current'}
            />
          ))}
        </section>
      ))}
    </div>
  )
}
