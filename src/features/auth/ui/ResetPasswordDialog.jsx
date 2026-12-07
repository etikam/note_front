import { useState } from 'react'
import { AlertTriangle, Check, CheckCircle2, Copy, KeyRound, Mail, MessageCircle, MessageSquare, RotateCcw, Send } from 'lucide-react'

import { adminResetPassword, adminSendCredentials } from '@/features/auth/api/authApi'
import { cn } from '@/shared/lib/cn'
import { dispatchToast } from '@/shared/notifications/toastBridge'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'

/** Numéro pour wa.me / sms : chiffres seuls, indicatif guinéen ajouté aux numéros locaux à 9 chiffres. */
function internationalDigits(phone) {
  let digits = String(phone ?? '').replace(/\D+/g, '')
  if (digits.startsWith('00')) digits = digits.slice(2)
  if (digits.length === 9) digits = `224${digits}`
  return digits
}

function defaultMessage(result) {
  return [
    `Bonjour ${result.full_name},`,
    '',
    'Votre mot de passe sur la plateforme de notes du Centre Informatique a été réinitialisé.',
    '',
    `Matricule : ${result.matricule}`,
    `Mot de passe : ${result.password}`,
    `Connexion : ${result.login_url}`,
    '',
    'Après connexion, choisissez votre propre mot de passe dans « Mon profil ».',
  ].join('\n')
}

const DEFAULT_SUBJECT = 'Votre nouveau mot de passe'

const CHANNELS = [
  { id: 'email', label: 'E-mail', icon: Mail },
  { id: 'whatsapp', label: 'WhatsApp', icon: MessageCircle },
  { id: 'sms', label: 'SMS', icon: MessageSquare },
  { id: 'copy', label: 'Copier', icon: Copy },
]

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

const inputClass =
  'h-9 w-full rounded-lg border border-[var(--app-border)] bg-[var(--app-canvas)] px-3 text-base outline-none focus:border-brand-500 sm:text-[13px]'

/** Bandeau de réussite : matricule et mot de passe généré, copiable. */
function SuccessBanner({ result, hint }) {
  const [copiedPw, setCopiedPw] = useState(false)
  return (
    <div className="flex items-start gap-3 rounded-xl bg-green-50 p-3 text-[13px] dark:bg-green-500/10">
      <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-green-700 dark:text-green-300" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-green-900 dark:text-green-100">
          {result.account_created ? 'Compte créé et activé.' : 'Mot de passe réinitialisé.'}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="[overflow-wrap:anywhere]">Matricule <span className="font-mono font-semibold">{result.matricule}</span></span>
          <span className="flex items-center gap-1">
            Mot de passe <span className="select-all font-mono text-[15px] font-semibold tracking-wide">{result.password}</span>
            <button
              type="button"
              aria-label="Copier le mot de passe"
              onClick={async () => {
                if (await copy(result.password)) {
                  setCopiedPw(true)
                  setTimeout(() => setCopiedPw(false), 2000)
                }
              }}
              className="flex h-6 w-6 items-center justify-center rounded-md text-green-800 hover:bg-green-100 dark:text-green-200 dark:hover:bg-green-500/20"
            >
              {copiedPw ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />}
            </button>
          </span>
        </div>
        {hint ? <p className="mt-1 text-[12px] text-green-800/80 dark:text-green-200/80">{hint}</p> : null}
      </div>
    </div>
  )
}

/** Modale de succès : mot de passe généré + envoi par le canal choisi, avec un message modifiable. */
function SendStep({ person, result }) {
  const hasEmail = Boolean(result.email)
  const [channel, setChannel] = useState(null)
  const [message, setMessage] = useState(() => defaultMessage(result))
  const [subject, setSubject] = useState(DEFAULT_SUBJECT)
  const [phone, setPhone] = useState(result.phone || '')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState([])

  const digits = internationalDigits(phone)
  const missingPassword = !message.includes(result.password)
  const canSend = Boolean(channel) && message.trim() && (channel === 'email' ? hasEmail : channel === 'copy' ? true : digits.length >= 8)
  const mark = (label) => setSent((list) => (list.includes(label) ? list : [...list, label]))

  const send = async () => {
    if (channel === 'email') {
      setBusy(true)
      try {
        await adminSendCredentials({ [person.kind]: person.id, subject, message })
        mark(`E-mail envoyé à ${result.email}`)
        dispatchToast({ type: 'success', message: `E-mail envoyé à ${result.email}.` })
      } catch (err) {
        dispatchToast({ type: 'error', message: err?.message ?? 'Envoi impossible : essayez un autre canal.' })
      } finally {
        setBusy(false)
      }
    } else if (channel === 'whatsapp') {
      window.open(`https://wa.me/${digits}?text=${encodeURIComponent(message)}`, '_blank', 'noopener')
      mark(`WhatsApp ouvert pour le +${digits}`)
    } else if (channel === 'sms') {
      window.location.href = `sms:+${digits}?body=${encodeURIComponent(message)}`
      mark(`SMS préparé pour le +${digits}`)
    } else if (await copy(message)) {
      mark('Message copié')
      dispatchToast({ type: 'success', message: 'Message copié.' })
    } else {
      dispatchToast({ type: 'error', message: 'Copie impossible : sélectionnez le texte à la main.' })
    }
  }

  const sendLabel = { email: 'Envoyer l’e-mail', whatsapp: 'Ouvrir WhatsApp', sms: 'Ouvrir les SMS', copy: 'Copier le message' }[channel] ?? 'Choisissez un canal'

  return (
    <div className="flex flex-col gap-4 text-[13px]">
      <SuccessBanner result={result} hint="Il ne sera plus affiché après fermeture." />

      <div className="flex flex-col gap-2">
        <span className="text-[12.5px] font-semibold">Envoyer le nouveau mot de passe par</span>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4" role="radiogroup" aria-label="Canal d’envoi">
          {CHANNELS.map(({ id, label, icon: Icon }) => {
            const disabled = id === 'email' && !hasEmail
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={channel === id}
                disabled={disabled}
                title={disabled ? 'Aucune adresse e-mail sur la fiche' : undefined}
                onClick={() => setChannel(id)}
                className={cn(
                  'flex h-10 items-center justify-center gap-1.5 rounded-lg border text-[12.5px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40',
                  channel === id
                    ? 'border-brand-500 bg-brand-50 text-brand-800 ring-1 ring-brand-500 dark:bg-brand-500/10 dark:text-brand-100'
                    : 'border-[var(--app-border)] hover:bg-[var(--app-hover)]',
                )}
              >
                <Icon size={14} aria-hidden /> {label}
              </button>
            )
          })}
        </div>
      </div>

      {channel === 'email' ? (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <label className="flex flex-col gap-1">
            <span className="text-[12px] text-[var(--app-muted)]">Destinataire</span>
            <span className="block h-9 truncate rounded-lg bg-[var(--app-subtle)] px-3 leading-9">{result.email}</span>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[12px] text-[var(--app-muted)]">Objet</span>
            <input value={subject} onChange={(e) => setSubject(e.target.value)} className={inputClass} maxLength={150} />
          </label>
        </div>
      ) : channel === 'whatsapp' || channel === 'sms' ? (
        <label className="flex flex-col gap-1">
          <span className="text-[12px] text-[var(--app-muted)]">Numéro {result.phone ? '(de la fiche, modifiable)' : '(aucun sur la fiche : saisissez-le)'}</span>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+224 6XX XX XX XX" inputMode="tel" className={inputClass} />
        </label>
      ) : null}

      <label className="flex flex-col gap-1">
        <span className="flex items-center justify-between gap-2 text-[12px] text-[var(--app-muted)]">
          Message
          <button
            type="button"
            onClick={() => {
              setMessage(defaultMessage(result))
              setSubject(DEFAULT_SUBJECT)
            }}
            className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 hover:bg-[var(--app-hover)] hover:text-[var(--app-fg)]"
          >
            <RotateCcw size={12} aria-hidden /> Message d’origine
          </button>
        </span>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={9}
          className="w-full resize-y rounded-lg border border-[var(--app-border)] bg-[var(--app-canvas)] px-3 py-2 text-base leading-relaxed outline-none focus:border-brand-500 sm:text-[13px]"
        />
        {missingPassword ? (
          <span className="flex items-center gap-1 text-[12px] text-secondary-700 dark:text-secondary-300">
            <AlertTriangle size={12} aria-hidden /> Le message ne contient plus le mot de passe.
          </span>
        ) : null}
      </label>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <ul className="flex flex-col gap-0.5 text-[12px] text-green-800 dark:text-green-300">
          {sent.map((s) => (
            <li key={s} className="flex items-center gap-1"><Check size={12} aria-hidden /> {s}</li>
          ))}
        </ul>
        <Button onClick={send} disabled={!canSend || busy}>
          <Send size={14} aria-hidden /> {busy ? 'Envoi…' : sendLabel}
        </Button>
      </div>
    </div>
  )
}

/**
 * Réinitialise le mot de passe d'un enseignant ou d'un étudiant, puis aide à le transmettre.
 * @param {{ open: boolean, onClose: () => void, onDone?: () => void,
 *   person: { kind: 'teacher' | 'student', id: number, name: string, email?: string, phone?: string, hasAccount: boolean } | null }} props
 */
export function ResetPasswordDialog({ open, onClose, onDone, person }) {
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const [step, setStep] = useState('confirm') // confirm → success → send

  const close = () => {
    setResult(null)
    setStep('confirm')
    onClose()
  }

  const run = async () => {
    setBusy(true)
    try {
      setResult(await adminResetPassword({ [person.kind]: person.id }))
      setStep('success')
      onDone?.()
    } catch (err) {
      dispatchToast({ type: 'error', message: err?.message ?? 'Réinitialisation impossible.' })
    } finally {
      setBusy(false)
    }
  }

  if (!person) return null
  const footer = {
    confirm: (
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={close} disabled={busy}>Annuler</Button>
        <Button onClick={run} disabled={busy}>{busy ? 'Réinitialisation…' : 'Réinitialiser'}</Button>
      </div>
    ),
    success: (
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="ghost" onClick={close}>Non, ne pas envoyer</Button>
        <Button onClick={() => setStep('send')}><Send size={14} aria-hidden /> Oui, envoyer le mot de passe</Button>
      </div>
    ),
    send: (
      <div className="flex justify-between gap-2">
        <Button variant="ghost" onClick={() => setStep('success')}>Retour</Button>
        <Button variant="ghost" onClick={close}>Fermer</Button>
      </div>
    ),
  }[step]

  return (
    <Dialog
      open={open}
      onClose={close}
      size={step === 'send' ? 'lg' : 'md'}
      icon={step === 'confirm' ? KeyRound : CheckCircle2}
      title={step === 'confirm' ? 'Réinitialiser le mot de passe' : step === 'success' ? 'Réinitialisation réussie' : 'Envoyer le nouveau mot de passe'}
      description={person.name}
      dismissible={!busy}
      footer={footer}
    >
      {step === 'send' && result ? (
        <SendStep person={person} result={result} />
      ) : step === 'success' && result ? (
        <div className="flex flex-col gap-4 text-[13px]">
          <SuccessBanner result={result} hint="Il ne sera plus affiché après fermeture de cette fenêtre." />
          <div className="rounded-xl border border-[var(--app-border)] p-3">
            <p className="font-semibold">Faut-il envoyer ce mot de passe à {result.full_name} ?</p>
            <p className="mt-1 text-[12.5px] text-[var(--app-muted)]">
              Oui : vous choisirez le canal (e-mail, WhatsApp, SMS) et pourrez relire et modifier le message avant l’envoi.
              Non : rien n’est envoyé, vous le transmettez vous-même.
            </p>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-2 text-[13px]">
          <p>Un mot de passe aléatoire va remplacer l’actuel : l’ancien ne fonctionnera plus.</p>
          {person.hasAccount ? null : (
            <p className="rounded-lg bg-[var(--app-subtle)] px-3 py-2">Cette personne n’a pas encore de compte : il sera créé et activé.</p>
          )}
          <p className="text-[12.5px] text-[var(--app-muted)]">Rien n’est envoyé automatiquement : on vous demandera ensuite s’il faut transmettre le mot de passe.</p>
        </div>
      )}
    </Dialog>
  )
}
