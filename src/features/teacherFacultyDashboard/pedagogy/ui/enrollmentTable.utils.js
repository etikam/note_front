/** Outils communs aux tableaux « Inscrits » et « Demandes d’inscriptions » d’un cours. */

export function initials(first, last) {
  const a = `${first?.[0] ?? ''}${last?.[0] ?? ''}`.trim()
  return a ? a.toUpperCase() : '?'
}

/** Clic sur un en-tête : croissant, puis décroissant, puis de nouveau croissant. */
export function nextOrdering(current, field) {
  if (current === field) return `-${field}`
  return field
}

function sortKey(row, field) {
  switch (field) {
    case 'last_name':
      return `${(row.last_name || '').toLowerCase()}\t${(row.first_name || '').toLowerCase()}`
    case 'matricule':
      return (row.matricule || '').toLowerCase()
    case 'ine':
      return (row.INE || '').toLowerCase()
    case 'student_status':
      return (row.student_status || '').toLowerCase()
    case 'cohorte':
      return (row.cohorte_label || '').toLowerCase()
    case 'level':
      return `${(row.level_compact || row.level_name || '').toLowerCase()}\t${(row.department_code || '').toLowerCase()}`
    case 'enrolled_at':
      return row.enrolled_at ? new Date(row.enrolled_at).getTime() : 0
    case 'approved_at':
      return new Date(row.approved_at || row.enrolled_at || 0).getTime()
    default:
      return ''
  }
}

function compareRows(a, b, field, desc) {
  if (field === 'cohorte') {
    const la = (a.cohorte_label || '').trim()
    const lb = (b.cohorte_label || '').trim()
    if (!la && lb) return 1 // « sans cohorte » toujours en fin de liste
    if (la && !lb) return -1
  }
  const va = sortKey(a, field)
  const vb = sortKey(b, field)
  const cmp =
    typeof va === 'number' && typeof vb === 'number'
      ? va - vb
      : String(va).localeCompare(String(vb), 'fr', { sensitivity: 'base' })
  if (cmp !== 0) return desc ? -cmp : cmp
  return `${a.matricule || ''}`.localeCompare(`${b.matricule || ''}`, 'fr', { sensitivity: 'base' })
}

/** Trie une copie des lignes selon ``ordering`` (``champ`` ou ``-champ``). */
export function sortRows(rows, ordering) {
  const desc = ordering.startsWith('-')
  const field = desc ? ordering.slice(1) : ordering
  return [...rows].sort((a, b) => compareRows(a, b, field, desc))
}

/** Recherche plein texte : la phrase entière, ou chacun de ses mots. */
export function matchesSearch(row, term) {
  if (!term) return true
  const haystack = [
    row.matricule,
    row.first_name,
    row.last_name,
    row.INE,
    row.email,
    row.cohorte_label,
    row.level_compact,
    row.level_name,
    row.department_code,
  ]
    .filter((x) => x != null && x !== '')
    .join(' ')
    .toLowerCase()
  if (haystack.includes(term)) return true
  return term.split(/\s+/).filter(Boolean).every((w) => haystack.includes(w))
}

export function formatShortDate(value) {
  return value ? new Date(value).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'
}

export function formatDateTime(value) {
  return value ? new Date(value).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : '—'
}
