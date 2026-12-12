import { useEffect, useState } from 'react'

import { useAccess } from '@/features/access/model/useAccess'
import { fetchStudentsStats } from '@/features/teacher/students/api/studentsApi'

/**
 * Statistiques étudiants d'un périmètre (``params`` : department / program), si l'utilisateur y a
 * droit ; ``params`` à ``null`` : rien n'est chargé.
 */
export function useStudentsScopeStats(params) {
  const access = useAccess()
  const allowed = access.can('stats.view')
  const key = params == null ? null : JSON.stringify(params)
  const [state, setState] = useState({ key: null, stats: null })
  useEffect(() => {
    if (!allowed || key == null) return undefined
    let cancelled = false
    fetchStudentsStats(JSON.parse(key), { skipErrorToast: true })
      .then((stats) => !cancelled && setState({ key, stats }))
      .catch(() => !cancelled && setState({ key, stats: null }))
    return () => {
      cancelled = true
    }
  }, [allowed, key])
  return { allowed, loading: allowed && key != null && state.key !== key, stats: key != null && state.key === key ? state.stats : null }
}
