import {
  NotationGradeStatusBadge,
  NotationPublicationBadges,
} from '@/features/teacherFacultyDashboard/pedagogy/notation/ui/NotationStatusBadges'
import { GRADE_STATUS_UI, STUDENT_BADGE } from '@/features/student/student.constants'
import { cn } from '@/shared/lib/cn'

const NOTE_KEYS = ['note1', 'note2', 'note3', 'note4']

export const PENDING_GRADE_HINT = 'Note en cours de validation : elle sera visible ici dès sa publication.'

/** Badge d'une note pas encore publiée (l'API n'en renvoie pas la valeur). */
export function PendingGradeBadge() {
  return (
    <span className={cn(STUDENT_BADGE, 'border-orange-200 bg-orange-50 text-orange-800 dark:border-orange-900 dark:bg-orange-950/40 dark:text-orange-200')}>
      En cours de validation
    </span>
  )
}

/** Notes partielles publiées (Note 1 à Note 4), sans les cases vides. */
export function GradeNotesList({ grade, className, itemClassName = 'font-semibold tabular-nums' }) {
  return (
    <dl className={className}>
      {NOTE_KEYS.map((key, i) =>
        grade[key] != null ? (
          <div key={key}>
            <dt className="text-[11px] font-medium text-[var(--app-muted)]">Note {i + 1}</dt>
            <dd className={itemClassName}>{grade[key]}</dd>
          </div>
        ) : null,
      )}
    </dl>
  )
}

export function StudentGradeCard({ grade }) {
  return (
    <article className="min-w-0 rounded-2xl border border-[var(--app-border)] bg-[var(--app-elevated)] p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="font-mono text-xs font-semibold text-[var(--app-muted)]">{grade.course_code}</p>
          <h3 className="mt-1 font-heading text-base font-semibold [overflow-wrap:anywhere] sm:text-lg">{grade.course_name}</h3>
          <p className="mt-1 text-xs text-[var(--app-muted)] sm:text-sm">
            {grade.academic_year} · S{grade.semester_number ?? '—'}
          </p>
        </div>
        <div className="flex max-w-full flex-wrap gap-1 sm:justify-end">
          {grade.published ? (
            <>
              <NotationGradeStatusBadge grade={grade} />
              <NotationPublicationBadges grade={grade} />
            </>
          ) : (
            <PendingGradeBadge />
          )}
        </div>
      </div>

      {grade.published ? (
        <div className="mt-3 flex flex-wrap items-end gap-x-6 gap-y-2 text-sm sm:mt-4">
          <div>
            <p className="text-[11px] font-medium text-[var(--app-muted)]">Moyenne</p>
            <p className="font-heading text-lg font-bold tabular-nums sm:text-xl">{grade.average ?? '—'}</p>
          </div>
          <GradeNotesList grade={grade} className="flex flex-wrap gap-x-5 gap-y-2" />
        </div>
      ) : (
        <p className="mt-3 text-sm text-[var(--app-muted)] sm:mt-4">{PENDING_GRADE_HINT}</p>
      )}
    </article>
  )
}

export function StudentGradesTable({ grades }) {
  return (
    <div className="hidden overflow-x-auto rounded-2xl border border-[var(--app-border)] bg-[var(--app-elevated)] xl:block">
      <table className="w-full min-w-[720px] text-sm">
        <thead className="bg-[var(--app-elevated)] text-left text-[11.5px] font-semibold text-[var(--app-muted)]">
          <tr>
            <th className="px-4 py-3">Cours</th>
            <th className="px-4 py-3">Année</th>
            <th className="px-4 py-3">Moyenne</th>
            <th className="px-4 py-3">Résultat</th>
            <th className="px-4 py-3">Validation</th>
            <th className="px-4 py-3">Publication</th>
          </tr>
        </thead>
        <tbody>
          {grades.map((g) => {
            const statusUi = GRADE_STATUS_UI[g.status] ?? { label: g.status }
            const valLabel = g.validation_status_label ?? (g.published ? 'Publiée' : '—')
            return (
              <tr key={g.id} className="border-t border-[var(--app-border)]">
                <td className="px-4 py-3">
                  <span className="block font-mono text-xs text-[var(--app-muted)]">{g.course_code}</span>
                  <span className="font-medium">{g.course_name}</span>
                </td>
                <td className="whitespace-nowrap px-4 py-3">{g.academic_year}</td>
                <td className="px-4 py-3 font-semibold tabular-nums">{g.published ? (g.average ?? '—') : '—'}</td>
                <td className="px-4 py-3">
                  {g.published ? (
                    <span className={cn(STUDENT_BADGE, statusUi.className)}>{statusUi.label}</span>
                  ) : (
                    <PendingGradeBadge />
                  )}
                </td>
                <td className="px-4 py-3 text-xs">{valLabel ?? '—'}</td>
                <td className="px-4 py-3 text-xs">{g.published ? 'Publiée' : 'Non publiée'}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
