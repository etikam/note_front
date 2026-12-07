import { useCallback, useEffect, useRef, useState } from 'react'

import { patchCourseStudentGrade } from '@/features/teacherFacultyDashboard/pedagogy/pedagogyApi'
import { NotationNumberInput } from '@/features/teacherFacultyDashboard/pedagogy/notation/ui/NotationNumberInput'
import { NotationGradeStatusBadge } from '@/features/teacherFacultyDashboard/pedagogy/notation/ui/NotationStatusBadges'
import { dispatchToast } from '@/shared/notifications/toastBridge'

const NOTE_KEYS = ['note1', 'note2', 'note3', 'note4']

/** @returns {null|number|undefined} undefined = invalide (hors 0..barème) */
function toPayloadPart(v, scaleMax) {
  const t = String(v ?? '').trim().replace(',', '.')
  if (t === '') return null
  const n = Number(t)
  if (!Number.isFinite(n) || n < 0 || n > scaleMax) return undefined
  return Math.round(n * 100) / 100
}

function serverNote(g, key) {
  if (!g) return ''
  const v = g[key]
  return v != null ? String(v) : ''
}

function serverNotes(g) {
  return Object.fromEntries(NOTE_KEYS.map((k) => [k, serverNote(g, k)]))
}

/** « 7 » et « 7.00 » désignent la même note. */
function sameNote(a, b, scaleMax) {
  return String(a).trim() === String(b).trim() || toPayloadPart(a, scaleMax) === toPayloadPart(b, scaleMax)
}

/** True si une note de rattrapage est déjà enregistrée (reste éditable même si le statut n'est plus NEEDS_MAKEUP). */
function hasPersistedNote4(grade) {
  if (!grade) return false
  const v = grade.note4
  if (v == null) return false
  if (typeof v === 'string' && v.trim() === '') return false
  return true
}

/**
 * État d'une ligne de notation, partagé par la vue tableau et la vue cartes.
 * Les cases restent saisissables pendant un enregistrement : quand la réponse du serveur arrive,
 * seules les cases non modifiées entre-temps (ou égales à la valeur enregistrée) sont remplacées.
 */
function useNotationRow({ courseId, row, editable, scaleMax, onGradeSaved }) {
  const g = row.grade
  const [notes, setNotes] = useState(() => serverNotes(g))
  const [pending, setPending] = useState(0)
  const lastServer = useRef(serverNotes(g))

  useEffect(() => {
    const prev = lastServer.current
    const next = serverNotes(g)
    lastServer.current = next
    setNotes((local) => {
      const merged = { ...local }
      for (const k of NOTE_KEYS) {
        const untouched = sameNote(local[k], prev[k], scaleMax)
        if (untouched || sameNote(local[k], next[k], scaleMax)) merged[k] = next[k]
      }
      return merged
    })
  }, [g, scaleMax])

  const setNote = useCallback((key, value) => setNotes((local) => ({ ...local, [key]: value })), [])

  const flush = useCallback(async () => {
    if (!editable) return
    const body = {}
    for (const k of NOTE_KEYS) {
      if (sameNote(notes[k], lastServer.current[k], scaleMax)) continue
      const p = toPayloadPart(notes[k], scaleMax)
      if (p === undefined) {
        dispatchToast({ type: 'error', message: `Chaque note doit être entre 0 et ${scaleMax} (ou vide).` })
        return
      }
      body[k] = p
    }
    if (Object.keys(body).length === 0) return

    setPending((n) => n + 1)
    try {
      const data = await patchCourseStudentGrade(courseId, row.student_id, body)
      onGradeSaved(row.student_id, data)
    } catch (e) {
      dispatchToast({
        type: 'error',
        message: e?.response?.data?.detail ?? e?.message ?? 'Enregistrement impossible.',
      })
    } finally {
      setPending((n) => n - 1)
    }
  }, [courseId, editable, notes, onGradeSaved, row.student_id, scaleMax])

  const note4Editable = g?.status === 'NEEDS_MAKEUP' || hasPersistedNote4(g)
  const fields = NOTE_KEYS.map((key, i) => ({
    key,
    id: `${key}-${row.student_id}`,
    value: notes[key],
    disabled: !editable || (key === 'note4' && !note4Editable),
    onChange: (v) => setNote(key, v),
    weightIndex: i < 3 ? i : null,
  }))

  return { g, fields, flush, saving: pending > 0 }
}

function fieldLabel(field, row) {
  return field.key === 'note4' ? `Rattrapage — ${row.last_name}` : `Note ${field.weightIndex + 1} — ${row.last_name}`
}

function fieldCaption(field, weights) {
  return field.key === 'note4' ? 'Rattr.' : `N${field.weightIndex + 1} · ${weights[field.weightIndex] ?? '—'} %`
}

function Average({ g, saving, className }) {
  if (saving) return <span className={className} aria-live="polite">…</span>
  return <span className={className}>{g?.average != null ? String(g.average) : '—'}</span>
}

/** ``editable`` : la fiche de notes du cours autorise la saisie (sinon lecture seule). */
export function NotationRow({ courseId, row, editable, scaleMax = 10, onGradeSaved }) {
  const { g, fields, flush, saving } = useNotationRow({ courseId, row, editable, scaleMax, onGradeSaved })

  return (
    <tr className="border-b border-zinc-100 dark:border-[var(--app-border)]">
      <td className="hidden whitespace-nowrap py-2 pl-4 pr-2 font-mono text-xs text-zinc-700 dark:text-zinc-300 sm:table-cell">
        {row.matricule}
      </td>
      <td className="sticky left-0 z-[1] min-w-[10rem] bg-[var(--app-elevated)] py-2 pl-2 pr-2 text-sm font-medium text-zinc-900 shadow-[1px_0_0_var(--app-border)] [overflow-wrap:anywhere] dark:text-zinc-50">
        {row.first_name} {row.last_name}
      </td>
      {fields.map((field) => (
        <td key={field.key} className="p-1.5">
          <NotationNumberInput
            id={field.id}
            label={fieldLabel(field, row)}
            value={field.value}
            disabled={field.disabled}
            onChange={field.onChange}
            onBlur={flush}
          />
        </td>
      ))}
      <td className="px-2 py-2 text-center text-sm tabular-nums text-zinc-800 dark:text-zinc-200">
        <Average g={g} saving={saving} />
      </td>
      <td className="min-w-[8rem] py-2 pl-2 pr-4">
        <NotationGradeStatusBadge grade={g} />
      </td>
    </tr>
  )
}

/** Vue téléphone : une carte par étudiant, les quatre cases sur une ligne, sans défilement horizontal. */
export function NotationCard({ courseId, row, editable, scaleMax = 10, weights, onGradeSaved }) {
  const { g, fields, flush, saving } = useNotationRow({ courseId, row, editable, scaleMax, onGradeSaved })

  return (
    <li className="px-4 py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-zinc-900 [overflow-wrap:anywhere] dark:text-zinc-50">
            {row.first_name} {row.last_name}
          </p>
          <p className="mt-0.5 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">{row.matricule}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
            Moy.{' '}
            <Average g={g} saving={saving} className="text-sm font-semibold tabular-nums text-zinc-900 dark:text-zinc-50" />
          </p>
          <NotationGradeStatusBadge grade={g} />
        </div>
      </div>
      <div className="mt-2.5 grid grid-cols-4 gap-2">
        {fields.map((field) => (
          <NotationNumberInput
            key={field.key}
            id={field.id}
            label={fieldLabel(field, row)}
            caption={fieldCaption(field, weights)}
            value={field.value}
            disabled={field.disabled}
            className="min-w-0 px-1"
            onChange={field.onChange}
            onBlur={flush}
          />
        ))}
      </div>
    </li>
  )
}
