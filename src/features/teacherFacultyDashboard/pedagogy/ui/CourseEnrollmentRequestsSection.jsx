import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { Check, ClipboardList, X } from 'lucide-react'

import { patchCourseEnrollment } from '@/features/teacherFacultyDashboard/pedagogy/pedagogyApi'
import { dispatchToast } from '@/shared/notifications/toastBridge'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/Button'

import { LevelCell, SearchField, SortTh, StudentCell, TH_STICKY, TablePanel, TableScroll } from './EnrollmentTableParts'
import { formatDateTime, matchesSearch, sortRows } from './enrollmentTable.utils'

const CHECKBOX = 'size-4 rounded border-zinc-300 accent-brand-600 dark:border-zinc-600'

function apiMessage(e, fallback) {
  const msg = e?.response?.data?.detail || e?.response?.data?.status?.[0]
  return typeof msg === 'string' && msg ? msg : fallback
}

/** Case « tout sélectionner » avec état intermédiaire quand une partie seulement est cochée. */
function SelectAllBox({ checked, indeterminate, disabled, onChange }) {
  const ref = useRef(null)
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate
  }, [indeterminate])
  return (
    <input
      ref={ref}
      type="checkbox"
      className={CHECKBOX}
      checked={checked}
      disabled={disabled}
      onChange={onChange}
      aria-label="Sélectionner toutes les demandes affichées"
    />
  )
}

/**
 * Onglet « Demandes d’inscriptions » : demandes en attente, à accepter ou refuser une par une,
 * par sélection ou toutes d’un coup. Sans le droit ``canApprove`` (enseignant du cours), lecture seule :
 * le traitement revient au directeur de programme ou à la direction.
 * @param {{ courseId: string, enrollments: Array<Record<string, unknown>>, canApprove?: boolean, onUpdated: () => void }} props
 */
export function CourseEnrollmentRequestsSection({ courseId, enrollments = [], canApprove = false, onUpdated }) {
  const pending = useMemo(() => enrollments.filter((e) => e.status === 'pending'), [enrollments])
  const [q, setQ] = useState('')
  const [ordering, setOrdering] = useState('enrolled_at')
  const [selected, setSelected] = useState(() => new Set())
  const [busyId, setBusyId] = useState(null)
  const [bulkBusy, setBulkBusy] = useState(false)
  const [rejectTarget, setRejectTarget] = useState(null)
  const [rejectComment, setRejectComment] = useState('')
  const [rejectSubmitting, setRejectSubmitting] = useState(false)
  const rejectTitleId = useId()
  const rejectDescId = useId()

  const showCohort = useMemo(() => pending.some((r) => r.cohorte_label), [pending])

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase()
    return sortRows(pending.filter((row) => matchesSearch(row, term)), ordering)
  }, [pending, q, ordering])

  /** Sélection limitée aux demandes encore en attente (une demande traitée en sort d’elle-même). */
  const selectedRows = useMemo(() => pending.filter((r) => selected.has(r.id)), [pending, selected])
  const visibleSelected = rows.filter((r) => selected.has(r.id)).length
  const allVisibleSelected = rows.length > 0 && visibleSelected === rows.length

  const toggleOne = useCallback((id) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const toggleVisible = useCallback(() => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (allVisibleSelected) rows.forEach((r) => next.delete(r.id))
      else rows.forEach((r) => next.add(r.id))
      return next
    })
  }, [rows, allVisibleSelected])

  useEffect(() => {
    if (!rejectTarget) return
    const onKey = (e) => {
      if (e.key === 'Escape' && !rejectSubmitting) setRejectTarget(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [rejectTarget, rejectSubmitting])

  const handleApprove = useCallback(
    async (row) => {
      setBusyId(row.id)
      try {
        await patchCourseEnrollment(courseId, row.id, { status: 'approved' })
        dispatchToast({ type: 'success', message: `Inscription de ${row.first_name} ${row.last_name} acceptée.` })
        onUpdated?.()
      } catch (e) {
        dispatchToast({ type: 'error', message: apiMessage(e, "Impossible de mettre à jour l'inscription.") })
      } finally {
        setBusyId(null)
      }
    },
    [courseId, onUpdated],
  )

  /** Accepte une liste de demandes ; continue après un échec et fait le bilan à la fin. */
  const approveMany = useCallback(
    async (list) => {
      if (list.length === 0) return
      setBulkBusy(true)
      let ok = 0
      let lastError = null
      for (const row of list) {
        try {
          await patchCourseEnrollment(courseId, row.id, { status: 'approved' })
          ok += 1
        } catch (e) {
          lastError = e
        }
      }
      setBulkBusy(false)
      setSelected(new Set())
      const failed = list.length - ok
      if (failed === 0) {
        dispatchToast({ type: 'success', message: `${ok} inscription${ok > 1 ? 's' : ''} acceptée${ok > 1 ? 's' : ''}.` })
      } else {
        dispatchToast({
          type: 'error',
          message: `${ok} acceptée(s), ${failed} en échec : ${apiMessage(lastError, 'erreur du serveur.')}`,
        })
      }
      onUpdated?.()
    },
    [courseId, onUpdated],
  )

  const openReject = useCallback((row) => {
    setRejectTarget(row)
    setRejectComment('')
  }, [])

  const confirmReject = useCallback(async () => {
    if (!rejectTarget) return
    setRejectSubmitting(true)
    try {
      await patchCourseEnrollment(courseId, rejectTarget.id, {
        status: 'rejected',
        comments: rejectComment.trim(),
      })
      dispatchToast({ type: 'success', message: 'Demande refusée.' })
      setRejectTarget(null)
      setRejectComment('')
      onUpdated?.()
    } catch (e) {
      dispatchToast({ type: 'error', message: apiMessage(e, 'Impossible de refuser cette demande.') })
    } finally {
      setRejectSubmitting(false)
    }
  }, [rejectTarget, rejectComment, courseId, onUpdated])

  if (pending.length === 0) {
    return (
      <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-elevated)] px-4 py-12 text-center sm:px-6 sm:py-16">
        <div className="mx-auto flex max-w-md flex-col items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-200">
            <ClipboardList size={24} strokeWidth={1.75} aria-hidden />
          </span>
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">Aucune demande en attente</h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Lorsque des étudiants demandent à rejoindre ce cours, leurs demandes apparaissent ici pour validation.
          </p>
        </div>
      </div>
    )
  }

  const sortProps = { ordering, onChange: setOrdering }
  const busy = bulkBusy || rejectSubmitting

  return (
    <>
      <TablePanel
        icon={ClipboardList}
        title="Demandes à traiter"
        count={pending.length}
        subtitle={
          q
            ? `${rows.length} sur ${pending.length} correspondent à la recherche`
            : canApprove
              ? 'En attente de validation · les plus anciennes en premier'
              : 'Consultation seule : la validation revient au directeur de programme ou à la direction'
        }
        actions={
          !canApprove ? null : selectedRows.length > 0 ? (
            <>
              <Button type="button" variant="ghost" disabled={busy} onClick={() => setSelected(new Set())}>
                Désélectionner
              </Button>
              <Button type="button" variant="primary" disabled={busy} onClick={() => approveMany(selectedRows)} className="gap-1.5">
                <Check size={15} aria-hidden />
                {bulkBusy ? 'Traitement…' : `Accepter la sélection (${selectedRows.length})`}
              </Button>
            </>
          ) : (
            <Button type="button" variant="primary" disabled={busy} onClick={() => approveMany(pending)} className="gap-1.5">
              <Check size={15} aria-hidden />
              {bulkBusy ? 'Traitement…' : `Tout accepter (${pending.length})`}
            </Button>
          )
        }
        filters={
          pending.length > 5 ? (
            <div className="flex flex-wrap items-end gap-3">
              <SearchField id="course-requests-search" value={q} onChange={setQ} />
              {q ? (
                <Button type="button" variant="ghost" onClick={() => setQ('')} className="h-10 shrink-0 px-4 text-sm">
                  Effacer
                </Button>
              ) : null}
            </div>
          ) : null
        }
      >
        {rows.length === 0 ? (
          <div className="px-4 py-16 text-center text-sm text-zinc-500 dark:text-zinc-400">Aucune demande ne correspond à cette recherche.</div>
        ) : (
          <TableScroll>
            <table className="w-full min-w-[40rem] text-left text-[13px] leading-snug">
              <thead>
                <tr>
                  {canApprove ? (
                    <th scope="col" className={cn(TH_STICKY, 'w-10 pl-4 pr-1')}>
                      <SelectAllBox
                        checked={allVisibleSelected}
                        indeterminate={visibleSelected > 0 && !allVisibleSelected}
                        disabled={busy}
                        onChange={toggleVisible}
                      />
                    </th>
                  ) : null}
                  <SortTh label="Étudiant" field="last_name" {...sortProps} className={canApprove ? undefined : 'pl-4'} />
                  <SortTh label="Matricule" field="matricule" {...sortProps} />
                  <SortTh label="Niveau" field="level" {...sortProps} />
                  {showCohort ? <SortTh label="Cohorte" field="cohorte" {...sortProps} /> : null}
                  <SortTh label="Demandé le" field="enrolled_at" {...sortProps} />
                  {canApprove ? (
                    <th scope="col" className={cn(TH_STICKY, 'pr-4 text-right')}>
                      Décision
                    </th>
                  ) : null}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--app-border)]">
                {rows.map((row) => {
                  const isSelected = selected.has(row.id)
                  const disabled = busy || busyId === row.id
                  return (
                    <tr
                      key={row.id}
                      className={cn(
                        'transition-colors hover:bg-[var(--app-hover)]',
                        isSelected && 'bg-brand-50/60 dark:bg-brand-500/[0.07]',
                      )}
                    >
                      {canApprove ? (
                        <td className="py-2.5 pl-4 pr-1 align-middle">
                          <input
                            type="checkbox"
                            className={CHECKBOX}
                            checked={isSelected}
                            disabled={busy}
                            onChange={() => toggleOne(row.id)}
                            aria-label={`Sélectionner ${row.first_name} ${row.last_name}`}
                          />
                        </td>
                      ) : null}
                      <td className={cn('py-2.5 pr-3 align-middle', canApprove ? 'pl-3' : 'pl-4')}>
                        <StudentCell row={row} />
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 align-middle font-mono text-[12px] tabular-nums text-zinc-700 dark:text-zinc-200">
                        {row.matricule || '—'}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 align-middle text-[12.5px] text-zinc-700 dark:text-zinc-300">
                        <LevelCell row={row} />
                      </td>
                      {showCohort ? (
                        <td className="max-w-[12rem] truncate px-3 py-2.5 align-middle text-[12.5px] text-zinc-600 dark:text-zinc-300" title={row.cohorte_label || ''}>
                          {row.cohorte_label || '—'}
                        </td>
                      ) : null}
                      <td className="whitespace-nowrap px-3 py-2.5 align-middle text-[12.5px] tabular-nums text-zinc-500 dark:text-zinc-400">
                        {formatDateTime(row.enrolled_at)}
                      </td>
                      {canApprove ? (
                        <td className="whitespace-nowrap py-2 pr-4 text-right align-middle">
                          <div className="inline-flex gap-1.5">
                            <Button
                              type="button"
                              size="sm"
                              variant="primary"
                              disabled={disabled}
                              onClick={() => handleApprove(row)}
                              className="gap-1"
                            >
                              <Check size={14} aria-hidden />
                              {busyId === row.id ? '…' : 'Accepter'}
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              disabled={disabled}
                              onClick={() => openReject(row)}
                              className="gap-1 text-red-700 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-500/10"
                            >
                              <X size={14} aria-hidden />
                              Refuser
                            </Button>
                          </div>
                        </td>
                      ) : null}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </TableScroll>
        )}
      </TablePanel>

      {rejectTarget ? (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-zinc-950/55 p-4 dark:bg-black/75"
          role="presentation"
          onClick={() => !rejectSubmitting && setRejectTarget(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={rejectTitleId}
            aria-describedby={rejectDescId}
            className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[var(--app-border)] bg-[var(--app-elevated)] shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="border-b border-[var(--app-border)] px-4 py-4 sm:px-5">
              <h2 id={rejectTitleId} className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
                Refuser l’inscription
              </h2>
              <p id={rejectDescId} className="mt-2 text-sm text-zinc-600 [overflow-wrap:anywhere] dark:text-zinc-400">
                Refuser la demande de{' '}
                <strong className="text-zinc-900 dark:text-zinc-100">
                  {rejectTarget.last_name?.toUpperCase()} {rejectTarget.first_name}
                </strong>{' '}
                ({rejectTarget.matricule}) ?
              </p>
              <label className="mt-4 block text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Motif (optionnel)
                <textarea
                  value={rejectComment}
                  onChange={(e) => setRejectComment(e.target.value)}
                  rows={3}
                  disabled={rejectSubmitting}
                  className={cn(
                    'mt-1.5 w-full rounded-xl border border-zinc-200 px-3 py-2 text-base sm:text-sm',
                    'dark:border-[var(--app-border)] dark:bg-[color-mix(in_srgb,var(--app-elevated)_95%,black)]',
                  )}
                  placeholder="Commentaire enregistré sur la demande…"
                />
              </label>
            </div>
            <div className="flex flex-wrap justify-end gap-2 px-4 py-3 sm:px-5">
              <Button type="button" variant="ghost" disabled={rejectSubmitting} onClick={() => setRejectTarget(null)}>
                Annuler
              </Button>
              <Button type="button" variant="danger" disabled={rejectSubmitting} onClick={confirmReject}>
                {rejectSubmitting ? 'En cours…' : 'Refuser'}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}
