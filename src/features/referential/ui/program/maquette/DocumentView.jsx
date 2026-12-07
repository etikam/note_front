import { Download, Printer } from 'lucide-react'

import { dispatchToast } from '@/shared/notifications/toastBridge'
import { Button } from '@/shared/ui/Button'
import { cn } from '@/shared/lib/cn'

import { Highlight } from './MaquetteFilters'
import { exportMaquettePdf, printMaquette, semesterRows, semesterTitle, semesterTotals } from './maquetteExport'
import { hoursTotal } from './maquetteModel'

const HOURS = ['cm', 'td', 'tp', 'tpe']
const EVAL = ['cc', 'tp', 'ct']
const th = 'border border-[var(--app-border)] px-2 py-1.5 font-semibold'
const td = 'border border-[var(--app-border)] px-2 py-1.5 align-middle'

function SemesterTable({ slot, q, onOpenUnit }) {
  const rows = semesterRows(slot)
  const totals = semesterTotals(slot)
  return (
    <section className="flex flex-col gap-2">
      <h4 className="font-heading text-[14px] font-semibold text-brand-800 dark:text-brand-200">{semesterTitle(slot)}</h4>
      <div className="overflow-x-auto rounded-lg">
        <table className="w-full min-w-[60rem] border-collapse text-[12px]">
          <thead className="bg-brand-50 text-brand-900 dark:bg-brand-500/10 dark:text-brand-100">
            <tr className="text-center">
              <th colSpan={3} className={th}>Unité d’enseignement (UE)</th>
              <th colSpan={3} className={th}>Cours / ECUE</th>
              <th colSpan={5} className={th}>Volume horaire (h)</th>
              <th colSpan={3} className={th}>Évaluation</th>
            </tr>
            <tr className="text-center text-[11px]">
              {['Code', 'Intitulé', 'Cr.', 'Code', 'Intitulé', 'Cr.', 'CM', 'TD', 'TP', 'TPE', 'Total', 'CC', 'TP', 'CT'].map((label, i) => (
                <th key={i} className={cn(th, i === 1 || i === 4 ? 'text-left' : '')}>{label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ unit, course, first, span }) => {
              const ueCells = first ? (
                <>
                  <td rowSpan={span} className={cn(td, 'bg-[var(--app-subtle)]/50 font-mono text-[11px] font-bold text-brand-700 dark:text-brand-300')}>
                    <Highlight text={unit.code} q={q} />
                  </td>
                  <td rowSpan={span} className={cn(td, 'bg-[var(--app-subtle)]/50 font-semibold')}>
                    <button type="button" onClick={() => onOpenUnit(unit)} className="text-left hover:underline">
                      <Highlight text={unit.name} q={q} />
                    </button>
                  </td>
                  <td
                    rowSpan={span}
                    title={unit.issue === 'credits' ? `Les cours totalisent ${unit.distributed} crédits` : undefined}
                    className={cn(
                      td,
                      'text-center font-bold tabular-nums',
                      unit.issue ? 'bg-secondary-50 text-secondary-800 dark:bg-secondary-500/15 dark:text-secondary-100' : 'bg-[var(--app-subtle)]/50',
                    )}
                  >
                    {unit.total_credits}
                  </td>
                </>
              ) : null
              const rowClass = first ? '[&>td]:border-t-2 [&>td]:border-t-[var(--app-border-strong)]' : ''
              if (!course) {
                return (
                  <tr key={`${unit.id}-empty`} className={rowClass}>
                    {ueCells}
                    <td colSpan={11} className={cn(td, 'italic text-[var(--app-muted)]')}>{unit.description || 'Cours à définir'}</td>
                  </tr>
                )
              }
              const h = course.info.hours
              const ev = course.info.evaluation
              return (
                <tr key={course.id} className={cn(rowClass, 'hover:bg-[var(--app-hover)]')}>
                  {ueCells}
                  <td className={cn(td, 'whitespace-nowrap font-mono text-[11px]')}><Highlight text={course.code} q={q} /></td>
                  <td className={td}><Highlight text={course.name} q={q} /></td>
                  <td className={cn(td, 'text-center tabular-nums')}>{course.credits}</td>
                  {HOURS.map((k) => (
                    <td key={k} className={cn(td, 'text-center tabular-nums', !h?.[k] && 'text-[var(--app-muted)]')}>{h ? h[k] || '–' : ''}</td>
                  ))}
                  <td className={cn(td, 'text-center font-semibold tabular-nums')}>{h ? hoursTotal(h) : ''}</td>
                  {EVAL.map((k) => (
                    <td key={k} className={cn(td, 'text-center', ev?.[k] ? 'font-bold text-brand-700 dark:text-brand-300' : 'text-[var(--app-muted)]')}>
                      {ev ? (ev[k] ? '×' : '–') : ''}
                    </td>
                  ))}
                </tr>
              )
            })}
            <tr className="bg-[var(--app-subtle)] font-semibold tabular-nums">
              <td colSpan={2} className={td}>Total du semestre</td>
              <td className={cn(td, 'text-center')}>{totals.unitCredits}</td>
              <td colSpan={2} className={td} />
              <td className={cn(td, 'text-center')}>{totals.courseCredits}</td>
              {HOURS.map((k) => <td key={k} className={cn(td, 'text-center')}>{totals.hours[k]}</td>)}
              <td className={cn(td, 'text-center')}>{totals.total}</td>
              <td colSpan={3} className={td} />
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  )
}

/** Vue « document » : la grille officielle de la maquette, semestre par semestre, exportable. */
export function DocumentView({ view, q, meta, onOpenUnit }) {
  const run = (fn) => {
    try {
      fn(view, meta)
    } catch {
      dispatchToast({ type: 'error', message: 'Impossible de générer le document.' })
    }
  }
  return (
    <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-elevated)]">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--app-border)] px-4 py-4 sm:px-5">
        <div className="min-w-[min(100%,18rem)] flex-1">
          <h3 className="font-heading text-[17px] font-semibold [overflow-wrap:anywhere]">{meta.programName}</h3>
          <p className="text-[12.5px] text-[var(--app-muted)]">
            {[meta.programCode, `Année ${meta.yearLabel}`, meta.statusLabel].filter(Boolean).join(' · ')}
          </p>
          {meta.filters.length ? (
            <p className="mt-1 text-[12px] text-secondary-700 dark:text-secondary-300">Extrait filtré : {meta.filters.join(' · ')}</p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="ghost" onClick={() => run(printMaquette)} disabled={!view.semesters.length}>
            <Printer size={14} aria-hidden /> Imprimer
          </Button>
          <Button size="sm" onClick={() => run(exportMaquettePdf)} disabled={!view.semesters.length} title="Exporte ce qui est affiché (filtres compris)">
            <Download size={14} aria-hidden /> Télécharger le PDF
          </Button>
        </div>
      </div>
      <div className="flex flex-col gap-6 p-4 sm:p-5">
        {view.semesters.length ? (
          view.semesters.map((slot) => <SemesterTable key={slot.key} slot={slot} q={q} onOpenUnit={onOpenUnit} />)
        ) : (
          <p className="py-10 text-center text-[13px] text-[var(--app-muted)]">Aucun résultat pour ces filtres.</p>
        )}
        <p className="text-[11.5px] text-[var(--app-muted)]">
          CM : cours magistral · TD : travaux dirigés · TP : travaux pratiques · TPE : travail personnel de l’étudiant ·
          CC : contrôle continu · CT : contrôle terminal.
        </p>
      </div>
    </div>
  )
}
