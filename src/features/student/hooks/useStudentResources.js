import { useCallback, useEffect, useState } from 'react'

import {
  fetchEnrollmentCandidates,
  fetchStudentCourses,
  fetchStudentCohort,
  fetchStudentGrades,
  fetchStudentMe,
  fetchStudentProfile,
  fetchStudentStats,
} from '@/features/student/api/studentApi'

function useAsyncResource(loader, deps = [], enabled = true) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(enabled)
  const [error, setError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  const reload = useCallback(() => setReloadKey((k) => k + 1), [])

  useEffect(() => {
    if (!enabled) {
      setLoading(false)
      return undefined
    }
    let cancelled = false
    setLoading(true)
    setError(null)
    ;(async () => {
      try {
        const result = await loader()
        if (!cancelled) setData(result)
      } catch (err) {
        if (!cancelled) setError(err)
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, reloadKey])

  return { data, loading, error, reload }
}

export function useStudentMe() {
  return useAsyncResource(() => fetchStudentMe())
}

export function useStudentProfile(enabled = true) {
  return useAsyncResource(() => fetchStudentProfile(), [enabled], enabled)
}

export function useStudentStats() {
  return useAsyncResource(() => fetchStudentStats())
}

/** L'API plafonne à 100 lignes par page : on enchaîne les pages pour avoir la liste complète. */
const MAX_PAGES = 20

async function fetchAllPages(fetcher, params) {
  const pageSize = Math.min(Number(params?.page_size) || 100, 100)
  const results = []
  let count = 0
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const data = await fetcher({ ...params, page_size: pageSize, page })
    const rows = Array.isArray(data) ? data : data?.results ?? []
    results.push(...rows)
    count = Array.isArray(data) ? rows.length : data?.count ?? results.length
    if (Array.isArray(data) || !data?.next || rows.length === 0) break
  }
  return { count, results }
}

export function useStudentCourses(params) {
  const paramsKey = JSON.stringify(params ?? {})
  return useAsyncResource(() => fetchAllPages(fetchStudentCourses, params), [paramsKey])
}

export function useStudentGrades(params) {
  const paramsKey = JSON.stringify(params ?? {})
  return useAsyncResource(() => fetchAllPages(fetchStudentGrades, params), [paramsKey])
}

export function useStudentCohort(enabled = true) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(enabled)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!enabled) {
      setLoading(false)
      return undefined
    }
    let cancelled = false
    setLoading(true)
    ;(async () => {
      try {
        const result = await fetchStudentCohort()
        if (!cancelled) setData(result)
      } catch (err) {
        if (!cancelled) setError(err)
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [enabled])

  return { data, loading, error }
}

export function useEnrollmentCandidates(q, enabled) {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!enabled) return undefined
    let cancelled = false
    setLoading(true)
    ;(async () => {
      try {
        const res = await fetchEnrollmentCandidates({ q: q || undefined, page_size: 50 })
        if (!cancelled) setData(res?.results ?? [])
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [q, enabled])

  return { data, loading }
}
