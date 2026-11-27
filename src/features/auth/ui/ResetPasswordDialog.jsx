import { useState } from 'react'
import { Check, Copy, KeyRound, Mail, MessageCircle, MessageSquare } from 'lucide-react'

import { adminResetPassword } from '@/features/auth/api/authApi'
import { dispatchToast } from '@/shared/notifications/toastBridge'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'

/** Numéro pour wa.me : chiffres seuls, indicatif guinéen ajouté aux numéros locaux à 9 chiffres. */
function internationalDigits(phone) {
  let digits = String(phone ?? '').replace(/\D+/g, '')
  if (digits.startsWith('00')) digits = digits.slice(2)
  if (digits.length === 9) digits = `224${digits}`
  return digits
}

function messageFor(result) {
  return [
    `Bonjour ${result.full_name},`,
    'Votre mot de passe sur la plateforme de notes du Centre Informatique a été réinitialisé.',
    `Matricule : ${result.matricule}`,
    `Mot de passe : ${result.password}`,
    `Connexion : ${result.login_url}`,
    'Après connexion, choisissez votre propre mot de passe dans « Mon profil ».',
  ].join('\n')
}

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

/**
 * Réinitialise le mot de passe d'un enseignant ou d'un étudiant et aide à le transmettre :
 * e-mail envoyé par la plateforme, ou WhatsApp / SMS ouverts sur l'appareil de l'administrateur.
 * @param {{ open: boolean, onClose: () => void, onDone?: () => void,
 *   person: { kind: 'teacher' | 'student', id: number, name: string, email?: string, phone?: string, hasAccount: boolean } | null }} props
 */
export function ResetPasswordDialog({ open, onClose, onDone, person }) {
  const [sendEmail, setSendEmail] = useState(true)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const [copied, setCopied] = useState('')

  const close = () => {
    setResult(null)
    setCopied('')
    setSendEmail(true)
    onClose()
  }

  const run = async () => {
    setBusy(true)
    try {
      const data = await adminResetPassword({ [person.kind]: person.id, send_email: Boolean(person.email) && sendEmail })
      setResult(data)
      onDone?.()
    } catch (err) {
      dispatchToast({ type: 'error', message: err?.message ?? 'Réinitialisation impossible.' })
    } finally {
      setBusy(false)
    }
  }

  const doCopy = async (key, text) => {
    if (await copy(text)) {
      setCopied(key)
      setTimeout(() => setCopied(''), 2000)
    } else {
      dispatchToast({ type: 'error', message: 'Copie impossible : sélectionnez le texte à la main.' })
    }
  }

  if (!person) return null
  const message = result ? messageFor(result) : ''
  const phoneDigits = internationalDigits(result?.phone)

  return (
    <Dialog
      open={open}
      onClose={close}
      size="md"
      icon={KeyRound}
      title={result ? 'Nouveau mot de passe' : 'Réinitialiser le mot de passe'}
      description={person.name}
      dismissible={!busy}
      footer={
        result ? (
          <div className="flex justify-end">
            <Button onClick={close}>Terminé</Button>
          </div>
        ) : (
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={close} disabled={busy}>Annuler</Button>
            <Button onClick={run} disabled={busy}>{busy ? 'Réinitialisation…' : 'Générer un nouveau mot de passe'}</Button>
          </div>
        )
      }
    >
      {!result ? (
        <div className="flex flex-col gap-3 text-[13px]">
          <p>
            Un mot de passe aléatoire va remplacer l’actuel : l’ancien ne fonctionnera plus.
            {person.hasAccount ? '' : ' Cette personne n’a pas encore de compte : il sera créé et activé.'}
          </p>
          {person.email ? (
            <label className="flex items-start gap-2 rounded-lg border border-[var(--app-border)] p-3">
              <input type="checkbox" checked={sendEmail} onChange={(e) => setSendEmail(e.target.checked)} className="mt-0.5" />
              <span>
                Envoyer aussi le mot de passe par e-mail à <strong>{person.email}</strong>
              </span>
            </label>
          ) : (
            <p className="rounded-lg bg-[var(--app-subtle)] px-3 py-2 text-[var(--app-muted)]">
              Aucune adresse e-mail sur la fiche : vous pourrez transmettre le mot de passe par WhatsApp, SMS ou à la main.
            </p>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-4 text-[13px]">
          <div className="rounded-xl border border-[var(--app-border)] bg-[var(--app-subtle)]/60 p-3">
            <div className="grid grid-cols-[6.5rem_1fr] gap-y-1">
              <span className="text-[var(--app-muted)]">Matricule</span>
              <span className="font-mono">{result.matricule}</span>
              <span className="text-[var(--app-muted)]">Mot de passe</span>
              <span className="flex items-center gap-2">
                <span className="select-all font-mono text-[16px] font-semibold tracking-wide">{result.password}</span>
                <button
                  type="button"
                  onClick={() => doCopy('pw', result.password)}
                  aria-label="Copier le mot de passe"
                  className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--app-muted)] hover:bg-[var(--app-hover)]"
                >
                  {copied === 'pw' ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
                </button>
              </span>
            </div>
            <p className="mt-2 text-[12px] text-secondary-700 dark:text-secondary-300">
              Il ne sera plus affiché après fermeture : transmettez-le maintenant.
              {result.account_created ? ' Le compte vient d’être créé et activé.' : ''}
            </p>
          </div>

          {result.email ? (
            <p className="flex items-center gap-2">
              <Mail size={14} aria-hidden className="shrink-0" />
              {result.email_sent
                ? <>E-mail envoyé à <strong>{result.email}</strong>.</>
                : result.email_error
                  ? <span className="text-red-700 dark:text-red-300">{result.email_error}</span>
                  : <>E-mail non envoyé (non demandé).</>}
            </p>
          ) : null}

          <div className="flex flex-wrap gap-2">
            {phoneDigits ? (
              <>
                <Button
                  as="a"
                  href={`https://wa.me/${phoneDigits}?text=${encodeURIComponent(message)}`}
                  target="_blank"
                  rel="noreferrer"
                  variant="ghost"
                  size="sm"
                >
                  <MessageCircle size={14} aria-hidden /> WhatsApp
                </Button>
                <Button as="a" href={`sms:+${phoneDigits}?body=${encodeURIComponent(message)}`} variant="ghost" size="sm">
                  <MessageSquare size={14} aria-hidden /> SMS
                </Button>
              </>
            ) : (
              <span className="self-center text-[12px] text-[var(--app-muted)]">Pas de téléphone sur la fiche.</span>
            )}
            <Button variant="ghost" size="sm" onClick={() => doCopy('msg', message)}>
              {copied === 'msg' ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />} Copier le message
            </Button>
          </div>
          {phoneDigits ? (
            <p className="-mt-2 text-[11.5px] text-[var(--app-muted)]">
              WhatsApp et SMS s’ouvrent sur votre appareil avec le message prêt, pour le {result.phone}.
            </p>
          ) : null}
        </div>
      )}
    </Dialog>
  )
}
