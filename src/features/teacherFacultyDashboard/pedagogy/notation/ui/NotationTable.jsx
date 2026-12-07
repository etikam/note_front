import { NotationCard, NotationRow } from '@/features/teacherFacultyDashboard/pedagogy/notation/ui/NotationRow'
import { useMediaQuery } from '@/shared/hooks/useMediaQuery'

const DEFAULT_WEIGHTS = [30, 30, 40]

/**
 * Sous 640 px : une carte par étudiant (quatre cases sur une ligne, pas de défilement horizontal).
 * Au-delà : tableau, la colonne « Étudiant » restant collée à gauche si le tableau défile.
 */
export function NotationTable({ courseId, rows, editable, grading, onGradeSaved }) {
  const phone = useMediaQuery('(max-width: 639.98px)')
  const weights = grading?.weights ?? DEFAULT_WEIGHTS
  const scaleMax = grading?.scale_max ?? 10

  if (phone) {
    return (
      <ul className="divide-y divide-zinc-100 dark:divide-[var(--app-border)]">
        {rows.map((row) => (
          <NotationCard
            key={row.student_id}
            courseId={courseId}
            row={row}
            editable={editable}
            scaleMax={scaleMax}
            weights={weights}
            onGradeSaved={onGradeSaved}
          />
        ))}
      </ul>
    )
  }

  return (
    <div className="min-w-0 overflow-x-auto overscroll-x-contain [-webkit-overflow-scrolling:touch]">
      <table className="w-full min-w-[48rem] text-left text-sm">
        <thead>
          <tr className="border-b border-zinc-200 text-[11.5px] font-semibold text-zinc-500 dark:border-[var(--app-border)] dark:text-zinc-400">
            <th className="py-2.5 pl-4 pr-2">Matricule</th>
            <th className="sticky left-0 z-[1] bg-[var(--app-elevated)] py-2.5 pl-2 pr-2 shadow-[1px_0_0_var(--app-border)]">
              Étudiant
            </th>
            {weights.map((w, i) => (
              <th key={i} className="whitespace-nowrap py-2.5 px-1.5 text-center">
                N{i + 1} ({w}%)
              </th>
            ))}
            <th className="py-2.5 px-1.5 text-center">Rattr.</th>
            <th className="py-2.5 px-2 text-center">Moy.</th>
            <th className="py-2.5 pl-2 pr-4">Résultat</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <NotationRow
              key={row.student_id}
              courseId={courseId}
              row={row}
              editable={editable}
              scaleMax={scaleMax}
              onGradeSaved={onGradeSaved}
            />
          ))}
        </tbody>
      </table>
    </div>
  )
}
