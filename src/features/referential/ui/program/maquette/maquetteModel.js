/**
 * Modèle de la maquette d'un programme : regroupement semestre → UE → cours, lecture des
 * volumes horaires / modalités d'évaluation rangés dans la description du cours, et filtres.
 */

export const SEMESTER_CREDITS = 30

const HOUR_KEYS = ['cm', 'td', 'tp', 'tpe']

/**
 * La description d'un cours chargé depuis une maquette suit le format écrit par
 * ``import_curriculum`` : « Volume horaire : CM 30 h · TD 15 h (75 h). », « Évaluation : … »,
 * « Objectifs : … », « Prérequis : … », séparés par une ligne vide. Tout le reste est rendu tel quel.
 */
export function parseCourseDescription(text) {
  const out = { hours: null, evaluation: null, objectives: '', prerequisites: '', notes: '' }
  if (!text) return out
  const rest = []
  for (const block of String(text).split(/\n\s*\n/)) {
    const part = block.trim()
    if (!part) continue
    let m
    if ((m = part.match(/^Volume horaire\s*:\s*(.*)$/is))) {
      const hours = { cm: 0, td: 0, tp: 0, tpe: 0 }
      for (const hit of m[1].matchAll(/\b(CM|TD|TPE|TP)\s+(\d+)\s*h/gi)) hours[hit[1].toLowerCase()] = Number(hit[2])
      out.hours = hours
    } else if ((m = part.match(/^[ÉE]valuation\s*:\s*(.*)$/is))) {
      const v = fold(m[1])
      out.evaluation = { cc: v.includes('continu'), tp: v.includes('pratique'), ct: v.includes('terminal') }
    } else if ((m = part.match(/^Objectifs\s*:\s*(.*)$/is))) {
      out.objectives = m[1].trim()
    } else if ((m = part.match(/^Pr[ée]requis\s*:\s*(.*)$/is))) {
      out.prerequisites = m[1].trim()
    } else {
      rest.push(part)
    }
  }
  out.notes = rest.join('\n\n')
  return out
}

export const hoursTotal = (hours) => (hours ? HOUR_KEYS.reduce((s, k) => s + (hours[k] || 0), 0) : 0)

/** Minuscules sans accents, même longueur que l'entrée (pour surligner au bon endroit). */
export function fold(value) {
  let s = ''
  for (const ch of String(value ?? '')) {
    const base = ch.normalize('NFD')[0] ?? ch
    s += base.length === ch.length ? base.toLowerCase() : ch.toLowerCase()
  }
  return s
}

export function semestersOfLevel(level) {
  if (String(level.cycle).toUpperCase() === 'LICENCE') return [2 * level.number - 1, 2 * level.number]
  return [1, 2]
}

/**
 * Construit la maquette affichable.
 * @returns {{ semesters: Array, unplaced: Array, byUnit: Map }}
 */
export function buildMaquette({ units, courses, levels }) {
  const coursesByUnit = new Map()
  for (const c of courses) {
    const info = parseCourseDescription(c.description)
    const row = { ...c, info }
    if (!coursesByUnit.has(c.teaching_unit)) coursesByUnit.set(c.teaching_unit, [])
    coursesByUnit.get(c.teaching_unit).push(row)
  }
  for (const list of coursesByUnit.values()) list.sort((a, b) => String(a.code).localeCompare(String(b.code), 'fr', { numeric: true }))

  const unitRow = (u) => {
    const list = coursesByUnit.get(u.id) ?? []
    const distributed = list.reduce((s, c) => s + Number(c.credits || 0), 0)
    const issue = !list.length ? 'empty' : distributed !== u.total_credits ? 'credits' : null
    return { ...u, courses: list, distributed, issue, unassigned: list.filter((c) => !c.teacher).length }
  }

  // Ordre de la maquette : numéro final du code (INF1103 → 1103), puis code.
  const unitOrder = (u) => Number(String(u.code).match(/(\d+)\s*$/)?.[1] ?? Number.MAX_SAFE_INTEGER)
  const byUnitOrder = (a, b) => unitOrder(a) - unitOrder(b) || String(a.code).localeCompare(String(b.code), 'fr', { numeric: true })

  const sortedLevels = [...levels].sort((a, b) => String(a.cycle).localeCompare(String(b.cycle)) || a.number - b.number)
  const semesters = []
  for (const level of sortedLevels) {
    for (const semester of semestersOfLevel(level)) {
      const list = units
        .filter((u) => u.level === level.id && u.semester === semester)
        .sort(byUnitOrder)
        .map(unitRow)
      const credits = list.reduce((s, u) => s + u.total_credits, 0)
      const allCourses = list.flatMap((u) => u.courses)
      semesters.push({
        key: `${level.id}-${semester}`,
        level,
        semester,
        units: list,
        credits,
        courseCount: allCourses.length,
        unassigned: allCourses.filter((c) => !c.teacher).length,
        issues: list.filter((u) => u.issue).length,
        moduleLabel: allCourses.find((c) => c.module_label)?.module_label ?? null,
        hours: allCourses.reduce((s, c) => s + hoursTotal(c.info.hours), 0),
      })
    }
  }
  const unplaced = units.filter((u) => !u.level || !u.semester).sort(byUnitOrder).map(unitRow)
  return { semesters, unplaced }
}

function courseHaystack(c) {
  return fold([c.code, c.name, c.teacher_name, c.info.objectives, c.info.prerequisites, c.info.notes].filter(Boolean).join(' '))
}

/**
 * Applique recherche et filtres. Une UE qui correspond à la recherche garde tous ses cours ;
 * sinon elle ne garde que ceux qui correspondent.
 * @param {{ q: string, semesters: Set<string>, unassigned: boolean, issues: boolean }} filters
 */
export function filterMaquette(maquette, { q, semesters, unassigned, issues }) {
  const needle = fold(q.trim())
  const matchUnit = (u) => {
    if (issues && !u.issue) return null
    let list = u.courses
    if (unassigned) list = list.filter((c) => !c.teacher)
    const unitHit = needle && fold(`${u.code} ${u.name} ${u.description ?? ''}`).includes(needle)
    if (needle && !unitHit) list = list.filter((c) => courseHaystack(c).includes(needle))
    if (needle && !unitHit && !list.length) return null
    if (unassigned && !list.length) return null
    return { ...u, visibleCourses: list }
  }
  const out = maquette.semesters
    .filter((s) => !semesters.size || semesters.has(s.key))
    .map((s) => ({ ...s, visibleUnits: s.units.map(matchUnit).filter(Boolean) }))
  const active = Boolean(needle || unassigned || issues)
  return {
    semesters: active ? out.filter((s) => s.visibleUnits.length) : out,
    unplaced: maquette.unplaced.map(matchUnit).filter(Boolean),
    active,
    counts: {
      units: out.reduce((n, s) => n + s.visibleUnits.length, 0),
      courses: out.reduce((n, s) => n + s.visibleUnits.reduce((m, u) => m + u.visibleCourses.length, 0), 0),
    },
  }
}
