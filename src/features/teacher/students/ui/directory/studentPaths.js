const BASE = '/teacher/students/list'

/** Adresses de l'annuaire : accueil → département → programme, ou « tous » à chaque étage. */
export const studentPaths = {
  home: BASE,
  all: (departmentId) => (departmentId ? `${BASE}?dept=${departmentId}&view=all` : `${BASE}?view=all`),
  department: (id) => `${BASE}?dept=${id}`,
  program: (id) => `${BASE}?program=${id}`,
  search: (q, departmentId) => `${studentPaths.all(departmentId)}&q=${encodeURIComponent(q)}`,
}
