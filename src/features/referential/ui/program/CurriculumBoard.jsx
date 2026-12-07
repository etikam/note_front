import { useCallback, useEffect, useMemo, useState } from 'react'
import { FileText, GitCompareArrows, LayoutList, Lock, LockOpen, Plus, ShieldCheck, Trash2 } from 'lucide-react'

import { deleteLevelManage, fetchLevels, postLevelManage } from '@/features/academicYear/api/academicsApi'
import { apiErrorMessage } from '@/features/curriculum/api/curriculaApi'
import { CurriculumDiffDrawer } from '@/features/curriculum/ui/CurriculumDiffDrawer'
import { useReferential } from '@/features/referential/model/ReferentialContext'
import { ChecksList, CurriculumActionDialog, CurriculumStatusPill } from '@/features/referential/ui/curriculumBits'
import { DocumentView } from '@/features/referential/ui/program/maquette/DocumentView'
import { MaquetteFilters } from '@/features/referential/ui/program/maquette/MaquetteFilters'
import { buildMaquette, filterMaquette } from '@/features/referential/ui/program/maquette/maquetteModel'
import { ParcoursView } from '@/features/referential/ui/program/maquette/ParcoursView'
import { deleteTeachingUnit, fetchCoursesList, fetchModules, fetchTeachingUnits } from '@/features/teacherFacultyDashboard/pedagogy/pedagogyApi'
import { TeachingUnitCreateModal } from '@/features/teacherFacultyDashboard/pedagogy/ui/TeachingUnitCreateModal'
import { TeachingUnitDetailModal } from '@/features/teacherFacultyDashboard/pedagogy/ui/TeachingUnitDetailModal'
import { cn } from '@/shared/lib/cn'
import { dispatchToast } from '@/shared/notifications/toastBridge'
import { Button } from '@/shared/ui/Button'
import { ConfirmModal } from '@/shared/ui/ConfirmModal'
import { Dialog } from '@/shared/ui/Dialog'
import { EmptyState } from '@/shared/ui/EmptyState'
import { Skeleton } from '@/shared/ui/Skeleton'

function LevelDialog({ open, program, onClose, onCreated }) {
  const [cycle, setCycle] = useState('LICENCE')
  const [number, setNumber] = useState('1')
  const [busy, setBusy] = useState(false)
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="sm"
      title="Nouveau niveau"
      description={`Niveau ouvert dans ${program.code} pour l’année.`}
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={onClose}>Annuler</Button>
          <Button
            disabled={busy}
            onClick={async () => {
              setBusy(true)
              try {
                await postLevelManage({ program: program.id, cycle, number: Number(number) })
                dispatchToast({ type: 'success', message: 'Niveau ajouté.' })
                onCreated()
              } catch (err) {
                dispatchToast({ type: 'error', message: apiErrorMessage(err) })
              } finally {
                setBusy(false)
              }
            }}
          >
            Ajouter
          </Button>
        </div>
      }
    >
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-3">
        <label className="text-[12.5px] font-medium">
          Cycle
          <select value={cycle} onChange={(e) => setCycle(e.target.value)} className="mt-1 h-9 w-full rounded-lg border border-[var(--app-border)] bg-[var(--app-elevated)] px-2 text-base sm:text-[13px]">
            <option value="LICENCE">Licence</option>
            <option value="MASTER">Master</option>
            <option value="DOCTORAT">Doctorat</option>
          </select>
        </label>
        <label className="text-[12.5px] font-medium">
          Année du cycle
          <input type="number" min={1} max={8} value={number} onChange={(e) => setNumber(e.target.value)} className="mt-1 h-9 w-full rounded-lg border border-[var(--app-border)] bg-[var(--app-elevated)] px-2 text-base sm:text-[13px]" />
        </label>
      </div>
    </Dialog>
  )
}

const NO_FILTERS = { q: '', semesters: new Set(), unassigned: false, issues: false }

const STATUS_LABEL = { validated: 'Maquette validée', draft: 'Maquette en brouillon' }

/**
 * Maquette d'un programme : frise des semestres (qui sert de filtre) + recherche, puis deux lectures —
 * « Parcours » (semestre → UE → cours détaillés) et « Document » (grille officielle, exportable).
 */
export function CurriculumBoard({ program }) {
  const ref = useReferential()
  const curriculum = program.curriculum
  const locked = curriculum?.status === 'validated'
  const canEdit = Boolean(curriculum?.can?.manage) && !locked
  const [data, setData] = useState(null)
  const [view, setView] = useState('board')
  const [filters, setFilters] = useState(NO_FILTERS)
  const [create, setCreate] = useState(null)
  const [edit, setEdit] = useState(null)
  const [detail, setDetail] = useState(null)
  const [remove, setRemove] = useState(null)
  const [levelOpen, setLevelOpen] = useState(false)
  const [pending, setPending] = useState(null)
  const [diff, setDiff] = useState(false)

  const load = useCallback(async () => {
    const [units, levels, courses, modules] = await Promise.all([
      fetchTeachingUnits({ program: program.id, offer_year: ref.yearId }),
      fetchLevels({ program: program.id }),
      fetchCoursesList({ program_id: program.id, academic_year_id: ref.yearId, page_size: 1000 }),
      ref.yearId ? fetchModules(ref.yearId) : Promise.resolve([]),
    ])
    setData({ units, levels, courses: courses.results, modules })
  }, [program.id, ref.yearId])

  useEffect(() => {
    load().catch((err) => dispatchToast({ type: 'error', message: apiErrorMessage(err) }))
  }, [load])

  const refresh = async () => {
    await Promise.all([load(), ref.reload({ silent: true })])
  }

  const coursesByUnit = useMemo(() => {
    const m = new Map()
    for (const c of data?.courses ?? []) {
      if (!m.has(c.teaching_unit)) m.set(c.teaching_unit, [])
      m.get(c.teaching_unit).push(c)
    }
    return m
  }, [data])

  const maquette = useMemo(() => (data ? buildMaquette(data) : null), [data])
  const shown = useMemo(() => (maquette ? filterMaquette(maquette, filters) : null), [maquette, filters])

  if (!data) return <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,22rem),1fr))] gap-3">{[0, 1].map((i) => <Skeleton key={i} className="h-72 rounded-2xl" />)}</div>

  const filterLabels = [
    ...maquette.semesters.filter((s) => filters.semesters.has(s.key)).map((s) => `S${s.semester}`),
    ...(filters.q.trim() ? [`recherche « ${filters.q.trim()} »`] : []),
    ...(filters.unassigned ? ['cours sans enseignant'] : []),
    ...(filters.issues ? ['UE à revoir'] : []),
  ]
  const meta = {
    programName: program.name,
    programCode: program.code,
    yearLabel: ref.yearLabel ?? '',
    statusLabel: curriculum ? (curriculum.errors && curriculum.status !== 'validated' ? 'Maquette à corriger' : STATUS_LABEL[curriculum.status] ?? '') : '',
    filters: filterLabels,
  }
  const levelAction = (level) =>
    canEdit && !data.units.some((u) => u.level === level.id) ? (
      <button
        type="button"
        aria-label={`Retirer le niveau ${level.name}`}
        title="Retirer ce niveau (aucune UE)"
        onClick={async () => {
          try {
            await deleteLevelManage(level.id)
            dispatchToast({ type: 'success', message: `${level.name} retiré.` })
            await refresh()
          } catch (err) {
            dispatchToast({ type: 'error', message: apiErrorMessage(err) })
          }
        }}
        className="flex h-6 w-6 items-center justify-center rounded-md text-[var(--app-muted)] hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"
      >
        <Trash2 size={13} aria-hidden />
      </button>
    ) : null

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--app-border)] bg-[var(--app-elevated)] p-3">
        <div className="flex flex-wrap items-center gap-2">
          <CurriculumStatusPill curriculum={curriculum} />
          {curriculum ? (
            <span className="text-[12px] text-[var(--app-muted)]">
              {curriculum.units} UE · {curriculum.courses} cours · {curriculum.credits} crédits
            </span>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg bg-[var(--app-subtle)] p-0.5" role="tablist" aria-label="Affichage de la maquette">
            {[['board', LayoutList, 'Parcours'], ['document', FileText, 'Document']].map(([id, Icon, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={view === id}
                onClick={() => setView(id)}
                className={cn('flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[12px] font-medium', view === id ? 'bg-[var(--app-elevated)] shadow-sm' : 'text-[var(--app-muted)]')}
              >
                <Icon size={13} aria-hidden /> {label}
              </button>
            ))}
          </div>
          {ref.previousYear ? (
            <Button size="sm" variant="ghost" onClick={() => setDiff(true)}>
              <GitCompareArrows size={14} aria-hidden /> vs {ref.previousYear.label}
            </Button>
          ) : null}
          {canEdit ? (
            <Button size="sm" variant="ghost" onClick={() => setLevelOpen(true)}><Plus size={14} aria-hidden /> Niveau</Button>
          ) : null}
          {curriculum?.can?.validate ? (
            locked ? (
              <Button size="sm" variant="ghost" onClick={() => setPending({ program, action: 'reopen' })}><LockOpen size={14} aria-hidden /> Rouvrir</Button>
            ) : (
              <Button size="sm" disabled={curriculum.errors > 0} title={curriculum.errors ? 'Corrigez d’abord les erreurs.' : undefined} onClick={() => setPending({ program, action: 'validate' })}>
                <ShieldCheck size={14} aria-hidden /> Valider la maquette
              </Button>
            )
          ) : null}
        </div>
      </div>

      {locked ? (
        <p className="flex items-start gap-2 rounded-xl bg-green-50 px-3 py-2.5 text-[12.5px] sm:items-center sm:px-4 text-green-900 dark:bg-green-500/10 dark:text-green-100">
          <Lock size={14} className="mt-0.5 shrink-0 sm:mt-0" aria-hidden /> Maquette validée et verrouillée{curriculum.validated_by ? ` par ${curriculum.validated_by}` : ''}. L’affectation des enseignants reste possible.
        </p>
      ) : curriculum?.checks?.length ? (
        <div className="rounded-xl border border-[var(--app-border)] bg-[var(--app-elevated)] px-3 py-3 sm:px-4"><ChecksList checks={curriculum.checks} /></div>
      ) : null}

      {!data.levels.length ? (
        <EmptyState
          title="Aucun niveau"
          description="Ouvrez d’abord les niveaux du programme (Licence 1, 2, 3…) : la maquette s’organise par niveau et par semestre."
          action={canEdit ? <Button onClick={() => setLevelOpen(true)}><Plus size={15} aria-hidden /> Ajouter un niveau</Button> : null}
        />
      ) : (
        <>
          <MaquetteFilters maquette={maquette} filters={filters} onChange={setFilters} counts={shown.counts} />
          {view === 'document' ? (
            <DocumentView view={shown} q={filters.q} meta={meta} onOpenUnit={(u) => setDetail(u)} />
          ) : (
            <ParcoursView
              view={shown}
              q={filters.q}
              editable={canEdit}
              onAddUnit={(level, semester) => setCreate({ level, semester })}
              onOpenUnit={(u) => setDetail(u)}
              onEditUnit={(u) => setEdit(u)}
              onDeleteUnit={(u) => setRemove(u)}
              levelAction={levelAction}
            />
          )}
        </>
      )}

      <TeachingUnitCreateModal
        open={create != null}
        onClose={() => setCreate(null)}
        onCreated={refresh}
        defaults={{ program: program.id, ...(create ?? {}) }}
        lockProgram
      />
      <TeachingUnitCreateModal open={edit != null} onClose={() => setEdit(null)} mode="edit" unit={edit} onCreated={refresh} lockProgram />
      <TeachingUnitDetailModal
        open={detail != null}
        onClose={() => setDetail(null)}
        unit={detail}
        tier={detail && coursesByUnit.get(detail.id)?.length ? 'offered' : 'catalog'}
        academicYearId={ref.yearId ? Number(ref.yearId) : null}
        canStructure={canEdit}
        modules={data.modules}
        unitsForOfferSelect={data.units}
        onOfferSaved={refresh}
      />
      <ConfirmModal
        open={remove != null}
        onClose={() => setRemove(null)}
        title={`Supprimer l’UE ${remove?.code ?? ''} ?`}
        message="L’UE est retirée de la maquette de cette année."
        confirmLabel="Supprimer"
        onConfirm={async () => {
          try {
            await deleteTeachingUnit(remove.id)
            dispatchToast({ type: 'success', message: 'UE supprimée.' })
            await refresh()
          } catch (err) {
            dispatchToast({ type: 'error', message: apiErrorMessage(err) })
            throw err
          }
        }}
      />
      <LevelDialog open={levelOpen} program={program} onClose={() => setLevelOpen(false)} onCreated={() => { setLevelOpen(false); void refresh() }} />
      <CurriculumActionDialog pending={pending} onClose={() => setPending(null)} onDone={() => { setPending(null); void refresh() }} />
      <CurriculumDiffDrawer open={diff} onClose={() => setDiff(false)} programIdentity={program.identity} />
    </div>
  )
}
