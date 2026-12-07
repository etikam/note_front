/**
 * Filtrage et regroupement des cours de l'étudiant (page « Mes cours »).
 *
 * Chaque ligne vient de ``/students/me/courses/`` et porte ``level_short`` (« L2 »), ``level_name``,
 * ``level_rank`` (L1 < L2 < … < M1…) et ``level_relation`` : ``current`` | ``previous`` | ``above`` | null.
 */

export const LEVEL_ALL = 'tous'
export const STATUS_ALL = 'tous'

const collator = new Intl.Collator('fr', { numeric: true, sensitivity: 'base' })

/**
 * Niveaux proposés dans le filtre : niveau actuel puis niveaux antérieurs (du plus récent au plus ancien).
 * Les niveaux supérieurs au niveau actuel ne sont jamais proposés.
 * @returns {Array<{ key: string, short: string, name: string, rank: number, current: boolean, count: number }>}
 */
export function levelOptions(rows) {
  const byKey = new Map()
  for (const row of rows) {
    if (!row.level_short || (row.level_relation !== 'current' && row.level_relation !== 'previous')) continue
    const option = byKey.get(row.level_short) ?? {
      key: row.level_short,
      short: row.level_short,
      name: row.level_name || row.level_short,
      rank: row.level_rank ?? 0,
      current: row.level_relation === 'current',
      count: 0,
    }
    option.count += 1
    byKey.set(row.level_short, option)
  }
  return [...byKey.values()].sort((a, b) => b.rank - a.rank)
}

/** Niveau sélectionné par défaut : le niveau actuel s'il a des cours, sinon tous. */
export function defaultLevel(options) {
  return options.find((o) => o.current)?.key ?? LEVEL_ALL
}

function matchesSearch(row, term) {
  if (!term) return true
  return [row.course_code, row.course_name, row.teaching_unit_code, row.teaching_unit_name, row.teacher_name]
    .filter(Boolean)
    .some((value) => String(value).toLowerCase().includes(term))
}

export function filterCourses(rows, { level = LEVEL_ALL, status = STATUS_ALL, search = '' } = {}) {
  const term = search.trim().toLowerCase()
  return rows.filter(
    (row) =>
      (level === LEVEL_ALL || row.level_short === level) &&
      (status === STATUS_ALL || row.status === status) &&
      matchesSearch(row, term),
  )
}

export function countByStatus(rows) {
  const counts = { approved: 0, pending: 0, rejected: 0 }
  for (const row of rows) if (row.status in counts) counts[row.status] += 1
  return counts
}

function creditsOf(rows) {
  return rows.reduce((sum, row) => sum + (row.status === 'approved' ? Number(row.credits) || 0 : 0), 0)
}

function sortCourses(a, b) {
  return (
    collator.compare(a.teaching_unit_code ?? '', b.teaching_unit_code ?? '') ||
    collator.compare(a.course_name ?? '', b.course_name ?? '')
  )
}

/**
 * Regroupe par niveau (actuel d'abord), puis par période (année la plus récente d'abord, semestre croissant).
 * @returns {Array<{ key, short, name, relation, rank, count, credits, periods: Array<{ key, semester, year, rows, credits }> }>}
 */
export function groupCourses(rows) {
  const levels = new Map()
  for (const row of rows) {
    const key = row.level_short ?? '—'
    if (!levels.has(key)) {
      levels.set(key, {
        key,
        short: row.level_short,
        name: row.level_name || 'Niveau non renseigné',
        relation: row.level_relation,
        rank: row.level_rank ?? -1,
        rows: [],
      })
    }
    levels.get(key).rows.push(row)
  }

  return [...levels.values()]
    .sort((a, b) => b.rank - a.rank)
    .map((level) => {
      const periods = new Map()
      for (const row of level.rows) {
        const key = `${row.academic_year ?? ''}|${row.semester_number ?? ''}`
        if (!periods.has(key)) periods.set(key, { key: `${level.key}|${key}`, semester: row.semester_number, year: row.academic_year, rows: [] })
        periods.get(key).rows.push(row)
      }
      const sortedPeriods = [...periods.values()]
        .sort((a, b) => collator.compare(b.year ?? '', a.year ?? '') || (a.semester ?? 99) - (b.semester ?? 99))
        .map((period) => ({ ...period, rows: [...period.rows].sort(sortCourses), credits: creditsOf(period.rows) }))
      return { ...level, count: level.rows.length, credits: creditsOf(level.rows), periods: sortedPeriods }
    })
}
