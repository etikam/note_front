import { useCallback, useEffect, useId, useMemo, useState } from 'react'
import { ArrowLeft, Download } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'

import { fetchCourseArchives, fetchCourseDetail } from '@/features/student/api/studentApi'
import { useStudentCourses, useStudentGrades } from '@/features/student/hooks/useStudentResources'
import { ENROLLMENT_STATUS_UI, STUDENT_BADGE } from '@/features/student/student.constants'
import { StudentEmptyState } from '@/features/student/ui/StudentEmptyState'
import { GradeNotesList, PENDING_GRADE_HINT, PendingGradeBadge } from '@/features/student/ui/StudentGradeCard'
import {
  NotationGradeStatusBadge,
  NotationPublicationBadges,
} from '@/features/teacherFacultyDashboard/pedagogy/notation/ui/NotationStatusBadges'
import { StudentPageHeader } from '@/features/student/ui/StudentPageHeader'
import { cn } from '@/shared/lib/cn'
import { dispatchToast } from '@/shared/notifications/toastBridge'
import { Spinner } from '@/shared/ui/Spinner'

const TABS = [
  { id: 'overview', label: 'Aperçu' },
  { id: 'grade', label: 'Ma note' },
  { id: 'archives', label: 'Supports' },
]

export function StudentCourseDetailPage() {
  const { courseId } = useParams()
  const tabsId = useId()
  const [tab, setTab] = useState('overview')
  const [course, setCourse] = useState(null)
  const [archives, setArchives] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const { data: gradesData } = useStudentGrades({ page_size: 200 })
  /** Le détail du cours ne porte pas l'inscription : elle vient de la liste des inscriptions de l'étudiant. */
  const { data: enrollmentsData } = useStudentCourses({ page_size: 200 })
  const myEnrollment = useMemo(
    () => (enrollmentsData?.results ?? []).find((e) => String(e.course_id) === String(courseId)),
    [enrollmentsData, courseId],
  )
  const myGrade = useMemo(
    () => (gradesData?.results ?? []).find((g) => String(g.course_id) === String(courseId)),
    [gradesData, courseId],
  )

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [courseRes, archivesRes] = await Promise.all([
        fetchCourseDetail(courseId),
        fetchCourseArchives(courseId),
      ])
      setCourse(courseRes)
      setArchives(Array.isArray(archivesRes) ? archivesRes : archivesRes?.results ?? [])
    } catch (err) {
      setError(err)
      dispatchToast({ type: 'error', message: err?.message ?? 'Cours inaccessible.' })
    } finally {
      setLoading(false)
    }
  }, [courseId])

  useEffect(() => {
    load()
  }, [load])

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" label="Chargement du cours" />
      </div>
    )
  }

  if (error || !course) {
    return (
      <StudentEmptyState
        title="Cours introuvable"
        description="Vous n'êtes peut-être pas inscrit à ce cours ou il n'existe pas."
      />
    )
  }

  const statusUi = myEnrollment ? ENROLLMENT_STATUS_UI[myEnrollment.status] : null

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <Link
        to="/student/courses"
        className="-mb-2 inline-flex min-h-[44px] w-fit items-center gap-2 text-sm font-semibold text-brand-700 dark:text-brand-200 sm:mb-0"
      >
        <ArrowLeft size={18} aria-hidden />
        Retour aux cours
      </Link>

      <StudentPageHeader
        title={`${course.code} — ${course.name}`}
        description={course.teaching_unit_name ?? course.teaching_unit?.name}
      />

      <div
        role="tablist"
        aria-label="Sections du cours"
        className="-mx-4 flex flex-nowrap gap-1 overflow-x-auto border-b border-[var(--app-border)] px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:gap-2 sm:px-0"
      >
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`${tabsId}-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`${tabsId}-panel-${t.id}`}
            onClick={() => setTab(t.id)}
            className={cn(
              'min-h-[44px] shrink-0 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold transition-colors sm:px-4',
              tab === t.id
                ? 'bg-brand-500/10 text-brand-800 dark:text-brand-200'
                : 'text-[var(--app-muted)] hover:text-[var(--app-fg)]',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' ? (
        <section
          id={`${tabsId}-panel-overview`}
          role="tabpanel"
          aria-labelledby={`${tabsId}-overview`}
          className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-elevated)] p-4 text-sm sm:p-6"
        >
          <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,14rem),1fr))] gap-x-6 gap-y-4">
            <div className="min-w-0">
              <dt className="text-[12px] font-medium text-[var(--app-muted)]">Unité d’enseignement</dt>
              <dd className="mt-0.5 font-medium [overflow-wrap:anywhere]">{course.teaching_unit_code ?? '—'}</dd>
            </div>
            <div className="min-w-0">
              <dt className="text-[12px] font-medium text-[var(--app-muted)]">Crédits</dt>
              <dd className="mt-0.5 font-medium tabular-nums">{course.credits ?? '—'}</dd>
            </div>
            <div className="min-w-0">
              <dt className="text-[12px] font-medium text-[var(--app-muted)]">Enseignant</dt>
              <dd className="mt-0.5 font-medium [overflow-wrap:anywhere]">{course.teacher_name ?? course.teacher?.full_name ?? '—'}</dd>
            </div>
            <div className="min-w-0">
              <dt className="text-[12px] font-medium text-[var(--app-muted)]">Inscription</dt>
              <dd className="mt-1">
                {statusUi ? (
                  <span className={cn(STUDENT_BADGE, statusUi.className)}>{statusUi.label}</span>
                ) : (
                  <span className="font-medium">{enrollmentsData ? 'Non inscrit' : '…'}</span>
                )}
              </dd>
            </div>
          </dl>
        </section>
      ) : null}

      {tab === 'grade' ? (
        <section id={`${tabsId}-panel-grade`} role="tabpanel" aria-labelledby={`${tabsId}-grade`}>
          {myGrade && !myGrade.published ? (
            <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-elevated)] p-4 sm:p-6">
              <PendingGradeBadge />
              <p className="mt-3 text-sm text-[var(--app-muted)]">{PENDING_GRADE_HINT}</p>
            </div>
          ) : myGrade ? (
            <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-elevated)] p-4 sm:p-6">
              <div className="mb-3 flex flex-wrap gap-2">
                <NotationGradeStatusBadge grade={myGrade} />
                <NotationPublicationBadges grade={myGrade} />
              </div>
              <p className="text-sm text-[var(--app-muted)]">Moyenne</p>
              <p className="mt-1 font-heading text-3xl font-bold tabular-nums sm:mt-2 sm:text-4xl">{myGrade.average ?? '—'}</p>
              <GradeNotesList grade={myGrade} className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4" />
            </div>
          ) : (
            <StudentEmptyState title="Pas encore de note" description="Aucune note saisie pour ce cours." />
          )}
        </section>
      ) : null}

      {tab === 'archives' ? (
        <section id={`${tabsId}-panel-archives`} role="tabpanel" aria-labelledby={`${tabsId}-archives`}>
          {archives.length === 0 ? (
            <StudentEmptyState title="Aucun support" description="Aucun document publié pour ce cours." />
          ) : (
            <ul className="space-y-3">
              {archives.map((file) => (
                <li
                  key={file.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--app-border)] bg-[var(--app-elevated)] px-4 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-medium [overflow-wrap:anywhere]">{file.title ?? file.original_name ?? 'Document'}</p>
                    <p className="text-xs text-[var(--app-muted)]">{file.status === 'published' ? 'Publié' : file.status}</p>
                  </div>
                  {file.file_url || file.url ? (
                    <a
                      href={file.file_url || file.url}
                      download
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 sm:w-auto"
                    >
                      <Download size={16} aria-hidden />
                      Télécharger
                    </a>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}
    </div>
  )
}
