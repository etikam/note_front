import { Fragment, useState } from 'react'
import { AlertTriangle, BookPlus, ChevronDown, ChevronRight, MoreHorizontal, Pencil, Plus, Trash2, UserX } from 'lucide-react'

import { cn } from '@/shared/lib/cn'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/Popover'

import { Highlight } from './MaquetteFilters'
import { SEMESTER_CREDITS, hoursTotal } from './maquetteModel'

/** Colonnes alignées seulement quand la place réelle le permet (barre latérale comprise). */
const COLS = 'xl:grid-cols-[7.5rem_minmax(0,1fr)_3rem_12rem_6.5rem_11rem]'

function initials(name) {
  return (name || '?').split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join('').toUpperCase()
}

function Hours({ hours }) {
  if (!hours) return <span className="text-[var(--app-muted)]">—</span>
  const parts = [['CM', hours.cm], ['TD', hours.td], ['TP', hours.tp], ['TPE', hours.tpe]].filter(([, v]) => v)
  return (
    <span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 tabular-nums">
      {parts.map(([k, v]) => (
        <span key={k} className="text-[var(--app-muted)]">
          {k} <span className="text-[var(--app-fg)]">{v}</span>
        </span>
      ))}
      <span className="font-semibold">{hoursTotal(hours)} h</span>
    </span>
  )
}

function Evaluation({ evaluation }) {
  if (!evaluation) return <span className="text-[var(--app-muted)]">—</span>
  return (
    <span className="flex gap-1" aria-label="Modalités d’évaluation">
      {[['cc', 'CC', 'Contrôle continu'], ['tp', 'TP', 'Travaux pratiques'], ['ct', 'CT', 'Contrôle terminal']].map(([k, label, title]) => (
        <span
          key={k}
          title={`${title} : ${evaluation[k] ? 'oui' : 'non'}`}
          className={cn(
            'rounded px-1 text-[10.5px] font-semibold',
            evaluation[k]
              ? 'bg-brand-100 text-brand-800 dark:bg-brand-500/20 dark:text-brand-100'
              : 'text-[var(--app-muted)] opacity-50 line-through',
          )}
        >
          {label}
        </span>
      ))}
    </span>
  )
}

function Teacher({ course, q }) {
  if (!course.teacher) {
    return (
      <span className="flex items-center gap-1 text-secondary-700 dark:text-secondary-300">
        <UserX size={13} aria-hidden /> Non affecté
      </span>
    )
  }
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-100 text-[9px] font-bold text-brand-800 dark:bg-brand-500/20 dark:text-brand-100">
        {initials(course.teacher_name)}
      </span>
      <span className="truncate"><Highlight text={course.teacher_name} q={q} /></span>
    </span>
  )
}

function CourseRow({ course, q }) {
  const [open, setOpen] = useState(false)
  const { info } = course
  const hasDetails = Boolean(info.objectives || info.prerequisites || info.notes)
  const searchHitsDetails = q && !open && hasDetails
  return (
    <li className="border-t border-[var(--app-border)] first:border-t-0">
      <button
        type="button"
        onClick={() => hasDetails && setOpen((v) => !v)}
        aria-expanded={hasDetails ? open : undefined}
        className={cn(
          'grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-3 py-2 text-left text-[12.5px]',
          COLS,
          hasDetails ? 'hover:bg-[var(--app-hover)]' : 'cursor-default',
        )}
      >
        <span className="flex items-center gap-1 font-mono text-[11.5px] text-[var(--app-muted)]">
          {hasDetails ? (open ? <ChevronDown size={12} aria-hidden /> : <ChevronRight size={12} aria-hidden />) : <span className="w-3" />}
          <Highlight text={course.code} q={q} />
        </span>
        <span className="col-span-2 min-w-0 font-medium [overflow-wrap:anywhere] xl:col-span-1">
          <Highlight text={course.name} q={q} />
          {searchHitsDetails ? <span className="ml-2 text-[10.5px] font-normal text-[var(--app-muted)]">(voir le détail)</span> : null}
        </span>
        <span className="tabular-nums xl:text-center">
          <span className="font-semibold">{course.credits}</span> <span className="text-[var(--app-muted)] xl:hidden">crédits</span>
        </span>
        <span className="text-[11.5px]"><Hours hours={info.hours} /></span>
        <span><Evaluation evaluation={info.evaluation} /></span>
        <span className="min-w-0 text-[12px]"><Teacher course={course} q={q} /></span>
      </button>
      {open ? (
        <div className="grid gap-3 bg-[var(--app-subtle)]/50 px-3 pb-3 pt-2 text-[12.5px] leading-relaxed sm:grid-cols-2 xl:pl-[8.5rem]">
          {info.objectives ? (
            <div>
              <p className="mb-0.5 text-[11.5px] font-semibold text-[var(--app-muted)]">Objectifs</p>
              <p><Highlight text={info.objectives} q={q} /></p>
            </div>
          ) : null}
          {info.prerequisites ? (
            <div>
              <p className="mb-0.5 text-[11.5px] font-semibold text-[var(--app-muted)]">Prérequis</p>
              <p><Highlight text={info.prerequisites} q={q} /></p>
            </div>
          ) : null}
          {info.notes ? <p className="whitespace-pre-line sm:col-span-2"><Highlight text={info.notes} q={q} /></p> : null}
        </div>
      ) : null}
    </li>
  )
}

function UnitBlock({ unit, index, q, collapsed, onToggle, editable, onOpen, onEdit, onDelete }) {
  const courses = unit.visibleCourses ?? unit.courses
  const hidden = unit.courses.length - courses.length
  return (
    <article
      className={cn(
        'overflow-hidden rounded-xl border bg-[var(--app-elevated)]',
        unit.issue ? 'border-secondary-400/70' : 'border-[var(--app-border)]',
      )}
    >
      <header className="flex items-center gap-2 px-3 py-2.5 sm:gap-3">
        <span
          aria-hidden
          className={cn('h-8 w-1 shrink-0 rounded-full', unit.issue ? 'bg-secondary-500' : index % 2 ? 'bg-brand-400' : 'bg-brand-600 dark:bg-brand-500')}
        />
        <button type="button" onClick={onToggle} aria-expanded={!collapsed} aria-label={collapsed ? 'Afficher les cours' : 'Masquer les cours'} className="shrink-0 text-[var(--app-muted)]">
          {collapsed ? <ChevronRight size={15} aria-hidden /> : <ChevronDown size={15} aria-hidden />}
        </button>
        <button type="button" onClick={onOpen} className="min-w-0 flex-1 text-left outline-none focus-visible:underline">
          <span className="font-mono text-[11.5px] font-bold text-brand-700 dark:text-brand-300"><Highlight text={unit.code} q={q} /></span>
          <span className="block text-[13.5px] font-semibold leading-snug [overflow-wrap:anywhere]"><Highlight text={unit.name} q={q} /></span>
        </button>
        <span className="hidden shrink-0 text-[11.5px] text-[var(--app-muted)] sm:inline md:hidden lg:inline">
          {unit.courses.length} cours{unit.unassigned ? ` · ${unit.unassigned} sans enseignant` : ''}
        </span>
        <span
          title={unit.issue === 'credits' ? `Les cours totalisent ${unit.distributed} crédits pour ${unit.total_credits} attendus` : undefined}
          className={cn(
            'flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-[12px] font-semibold tabular-nums',
            unit.issue ? 'bg-secondary-100 text-secondary-800 dark:bg-secondary-500/15 dark:text-secondary-100' : 'bg-[var(--app-subtle)]',
          )}
        >
          {unit.issue ? <AlertTriangle size={12} aria-hidden /> : null}
          {unit.issue === 'credits' ? `${unit.distributed}/${unit.total_credits}` : unit.total_credits} cr.
        </span>
        {editable ? (
          <Popover>
            <PopoverTrigger asChild>
              <button type="button" aria-label={`Actions ${unit.code}`} className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[var(--app-muted)] hover:bg-[var(--app-subtle)]">
                <MoreHorizontal size={15} aria-hidden />
              </button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-48 p-1">
              {[
                [BookPlus, 'Offrir des cours', onOpen],
                [Pencil, 'Modifier l’UE', onEdit],
                ...(unit.courses.length ? [] : [[Trash2, 'Supprimer', onDelete]]),
              ].map(([Icon, label, fn]) => (
                <button key={label} type="button" onClick={fn} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[12.5px] hover:bg-[var(--app-hover)]">
                  <Icon size={14} aria-hidden /> {label}
                </button>
              ))}
            </PopoverContent>
          </Popover>
        ) : null}
      </header>
      {collapsed ? null : courses.length ? (
        <>
          <div className={cn('hidden gap-x-3 border-t border-[var(--app-border)] bg-[var(--app-subtle)]/60 px-3 py-1.5 text-[11px] font-medium text-[var(--app-muted)] xl:grid', COLS)}>
            <span className="pl-4">Code</span>
            <span>Cours</span>
            <span className="text-center">Crédits</span>
            <span>Volume horaire</span>
            <span>Évaluation</span>
            <span>Enseignant</span>
          </div>
          <ul>{courses.map((c) => <CourseRow key={c.id} course={c} q={q} />)}</ul>
          {hidden > 0 ? (
            <p className="border-t border-[var(--app-border)] px-3 py-1.5 text-[11.5px] text-[var(--app-muted)]">
              {hidden} autre{hidden > 1 ? 's' : ''} cours de cette UE masqué{hidden > 1 ? 's' : ''} par le filtre.
            </p>
          ) : null}
        </>
      ) : (
        <div className="border-t border-dashed border-[var(--app-border)] px-4 py-3 text-[12.5px] text-[var(--app-muted)]">
          {unit.description ? <p className="mb-1 text-[var(--app-fg)]">{unit.description}</p> : null}
          {editable ? (
            <button type="button" onClick={onOpen} className="font-medium text-brand-700 hover:underline dark:text-brand-300">+ Offrir les cours de l’UE</button>
          ) : (
            'Aucun cours pour cette UE.'
          )}
        </div>
      )}
    </article>
  )
}

/**
 * Parcours : un bloc par semestre, chaque UE déroule ses cours en lignes alignées
 * (crédits, volume horaire, évaluation, enseignant) ; un clic sur un cours montre objectifs et prérequis.
 */
export function ParcoursView({ view, q, editable, onAddUnit, onOpenUnit, onEditUnit, onDeleteUnit, levelAction }) {
  const [collapsed, setCollapsed] = useState(() => new Set())
  const forceOpen = Boolean(q.trim())
  const allIds = view.semesters.flatMap((s) => s.visibleUnits.map((u) => u.id))
  const allCollapsed = allIds.length > 0 && allIds.every((id) => collapsed.has(id))
  const toggle = (id) =>
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  if (!view.semesters.length && !view.unplaced.length) {
    return (
      <p className="rounded-2xl border border-dashed border-[var(--app-border)] px-4 py-12 text-center sm:px-6 text-[13px] text-[var(--app-muted)]">
        Aucun résultat pour ces filtres.
      </p>
    )
  }

  const unit = (u, i) => (
    <UnitBlock
      key={u.id}
      unit={u}
      index={i}
      q={q}
      collapsed={!forceOpen && collapsed.has(u.id)}
      onToggle={() => toggle(u.id)}
      editable={editable}
      onOpen={() => onOpenUnit(u)}
      onEdit={() => onEditUnit(u)}
      onDelete={() => onDeleteUnit(u)}
    />
  )

  return (
    <div className="flex flex-col gap-6">
      {allIds.length && !forceOpen ? (
        <div className="-mb-3 flex justify-end">
          <button
            type="button"
            onClick={() => setCollapsed(allCollapsed ? new Set() : new Set(allIds))}
            className="rounded-md px-2 py-1 text-[12px] font-medium text-[var(--app-muted)] hover:bg-[var(--app-hover)] hover:text-[var(--app-fg)]"
          >
            {allCollapsed ? 'Déplier tous les cours' : 'Replier : ne voir que les UE'}
          </button>
        </div>
      ) : null}
      {view.semesters.map((slot, i) => {
        const firstOfLevel = i === 0 || view.semesters[i - 1].level.id !== slot.level.id
        const ok = slot.credits === SEMESTER_CREDITS
        return (
          <Fragment key={slot.key}>
            {firstOfLevel ? (
              <div className="flex items-center gap-2 pt-1">
                <span className="flex h-7 min-w-7 items-center justify-center rounded-lg bg-brand-600 px-1.5 text-[11px] font-bold text-white dark:bg-brand-500">
                  {String(slot.level.cycle)[0]}{slot.level.number}
                </span>
                <h3 className="min-w-0 font-heading text-[15px] font-semibold [overflow-wrap:anywhere]">{slot.level.name}</h3>
                {levelAction?.(slot.level)}
                <span className="h-px flex-1 bg-[var(--app-border)]" aria-hidden />
              </div>
            ) : null}
            <section aria-label={`Semestre ${slot.semester}`} className="flex flex-col gap-2">
              <header className="flex flex-wrap items-end justify-between gap-2">
                <div className="min-w-0">
                  <h4 className="font-heading text-[14px] font-semibold">Semestre {slot.semester}</h4>
                  <p className="text-[12px] text-[var(--app-muted)]">
                    {[slot.moduleLabel, `${slot.units.length} UE`, `${slot.courseCount} cours`, slot.hours ? `${slot.hours} h` : null]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      'rounded-full px-2.5 py-0.5 text-[12px] font-semibold tabular-nums',
                      ok
                        ? 'bg-green-100 text-green-800 dark:bg-green-500/15 dark:text-green-200'
                        : 'bg-secondary-100 text-secondary-800 dark:bg-secondary-500/15 dark:text-secondary-200',
                    )}
                  >
                    {slot.credits}/{SEMESTER_CREDITS} crédits
                  </span>
                  {editable ? (
                    <button
                      type="button"
                      onClick={() => onAddUnit(slot.level.id, slot.semester)}
                      className="flex h-7 items-center gap-1 rounded-lg border border-dashed border-[var(--app-border-strong)] px-2 text-[12px] text-[var(--app-muted)] transition-colors hover:border-brand-400 hover:text-brand-700 dark:hover:text-brand-200"
                    >
                      <Plus size={13} aria-hidden /> UE
                    </button>
                  ) : null}
                </div>
              </header>
              {slot.visibleUnits.length ? (
                <div className="flex flex-col gap-2">{slot.visibleUnits.map(unit)}</div>
              ) : (
                <p className="rounded-xl border border-dashed border-[var(--app-border)] px-4 py-5 text-center text-[12.5px] text-[var(--app-muted)]">
                  Aucune UE dans ce semestre.
                </p>
              )}
            </section>
          </Fragment>
        )
      })}
      {view.unplaced.length ? (
        <section className="flex flex-col gap-2">
          <h3 className="font-heading text-[14.5px] font-semibold text-secondary-800 dark:text-secondary-200">À placer dans le parcours</h3>
          <p className="text-[12px] text-[var(--app-muted)]">Ces UE n’ont pas de niveau ou de semestre : modifiez-les pour les situer.</p>
          {view.unplaced.map(unit)}
        </section>
      ) : null}
    </div>
  )
}
