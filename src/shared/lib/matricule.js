/**
 * Règle unique du matricule (identifiant de connexion) : mêmes bornes et mêmes messages que l'API
 * (notes-api/apps/accounts/matricule.py). Utilisée par la connexion et par tous les formulaires de fiche.
 */
export const MATRICULE_MIN_LENGTH = 6
export const MATRICULE_MAX_LENGTH = 50

const ALLOWED = /^[A-Za-z0-9](?:[A-Za-z0-9._/-]*[A-Za-z0-9])?$/

export const MATRICULE_HINT = `Au moins ${MATRICULE_MIN_LENGTH} caractères : lettres, chiffres, - _ . /`

/** Message d'erreur, ou chaîne vide si le matricule est valide (espaces de bord ignorés). */
export function matriculeError(value) {
  const v = String(value ?? '').trim()
  if (!v) return 'Le matricule est requis.'
  if (v.length < MATRICULE_MIN_LENGTH) return `Le matricule doit contenir au moins ${MATRICULE_MIN_LENGTH} caractères.`
  if (v.length > MATRICULE_MAX_LENGTH) return `Le matricule ne peut pas dépasser ${MATRICULE_MAX_LENGTH} caractères.`
  if (!ALLOWED.test(v)) return 'Le matricule ne contient que des lettres, des chiffres et les signes - _ . / (sans espace).'
  return ''
}
