import { useCallback, useEffect, useState } from 'react'

import { fetchStudentDetail } from '@/features/teacher/students/api/studentsApi'

/**
 * Fiche étudiant (détail API) pour la page dossier.
 */
export function useStudentDetail(studentId) {
  const id = Number(studentId)
  const validId = Number.isInteger(id) && id > 0

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [student, setStudent] = useState(null)

  /** ``silent`` : rafraîchit sans repasser par l'écran de chargement (qui démonterait les modales ouvertes). */
  const load = useCallback(async ({ silent = false } = {}) => {
    if (!validId) return
    if (!silent) setLoading(true)
    setError(null)
    try {
      const data = await fetchStudentDetail(id)
      setStudent(data)
    } catch (e) {
      if (!silent) {
        setError(e?.message ?? 'Chargement impossible.')
        setStudent(null)
      }
    } finally {
      if (!silent) setLoading(false)
    }
  }, [id, validId])
  const reload = useCallback(() => load({ silent: true }), [load])

  useEffect(() => {
    if (!validId) {
      setLoading(false)
      setStudent(null)
      setError(null)
      return
    }
    load()
  }, [validId, load])

  return {
    validId,
    loading,
    error,
    student,
    reload,
  }
}
