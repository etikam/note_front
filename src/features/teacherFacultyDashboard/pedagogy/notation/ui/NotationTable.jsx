import { NotationRow } from '@/features/teacherFacultyDashboard/pedagogy/notation/ui/NotationRow'

/**
 * Défilement horizontal sous ~48rem : la colonne « Étudiant » reste collée à gauche pour garder
 * le nom en vue pendant la saisie ; sous 640 px le matricule passe sous le nom (colonne masquée).
 */
export function NotationTable({
  courseId,
  rows,
  editable,
  grading,
  rowSaving,
  setRowSaving,
  onGradeSaved,
}) {
  return (
    <div className="min-w-0 overflow-x-auto overscroll-x-contain [-webkit-overflow-scrolling:touch]">
      <table className="w-full min-w-[38rem] text-left text-sm sm:min-w-[48rem]">
        <thead>
          <tr className="border-b border-zinc-200 text-[11.5px] font-semibold text-zinc-500 dark:border-[var(--app-border)] dark:text-zinc-400">
            <th className="hidden py-2.5 pl-4 pr-2 sm:table-cell">Matricule</th>
            <th className="sticky left-0 z-[1] bg-[var(--app-elevated)] py-2.5 pl-3 pr-2 shadow-[1px_0_0_var(--app-border)] sm:pl-2">
              Étudiant
            </th>
            {(grading?.weights ?? [30, 30, 40]).map((w, i) => (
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
              scaleMax={grading?.scale_max ?? 10}
              rowSaving={rowSaving}
              setRowSaving={setRowSaving}
              onGradeSaved={onGradeSaved}
            />
          ))}
        </tbody>
      </table>
    </div>
  )
}
