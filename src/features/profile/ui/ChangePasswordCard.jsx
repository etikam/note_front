import { useState } from 'react'
import { CheckCircle2, Eye, EyeOff, KeyRound } from 'lucide-react'

import { changeMyPassword } from '@/features/auth/api/authApi'
import { dispatchToast } from '@/shared/notifications/toastBridge'
import { Button } from '@/shared/ui/Button'
import { Card } from '@/shared/ui/Card'
import { Dialog } from '@/shared/ui/Dialog'

const EMPTY = { current_password: '', new_password: '', new_password_confirm: '' }

/** Erreurs par champ renvoyées par l'API (enveloppe ``{ details: { champ: [...] } }``). */
function fieldErrorsOf(err) {
  const raw = err?.details?.details ?? err?.details ?? {}
  const out = {}
  for (const key of Object.keys(EMPTY)) {
    const v = raw[key]
    if (v) out[key] = (Array.isArray(v) ? v : [v]).map((m) => (typeof m === 'string' ? m : m?.string ?? String(m))).join(' ')
  }
  return out
}

function PasswordField({ id, label, value, onChange, error, autoComplete, visible, autoFocus }) {
  return (
    <label htmlFor={id} className="flex flex-col gap-1">
      <span className="text-[12.5px] font-medium text-zinc-700 dark:text-zinc-300">{label}</span>
      <input
        id={id}
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        autoFocus={autoFocus}
        aria-invalid={Boolean(error)}
        className="h-10 rounded-lg border border-zinc-300 bg-white px-3 text-base outline-none sm:text-sm focus:border-brand-500 aria-[invalid=true]:border-red-500 dark:border-[var(--app-border)] dark:bg-[var(--app-elevated)]"
      />
      {error ? <span className="text-[12px] text-red-700 dark:text-red-300">{error}</span> : null}
    </label>
  )
}

/** Modale : mot de passe actuel, puis le nouveau deux fois ; écran de succès à la fin. */
export function ChangePasswordDialog({ open, onClose }) {
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [visible, setVisible] = useState(false)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  const close = () => {
    setForm(EMPTY)
    setErrors({})
    setVisible(false)
    setDone(false)
    onClose()
  }
  const set = (key) => (value) => {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => ({ ...e, [key]: undefined }))
  }

  const submit = async (event) => {
    event?.preventDefault()
    const local = {}
    if (!form.current_password) local.current_password = 'Saisissez votre mot de passe actuel.'
    if (form.new_password.length < 8) local.new_password = 'Au moins 8 caractères.'
    if (form.new_password !== form.new_password_confirm) local.new_password_confirm = 'Les deux saisies ne correspondent pas.'
    if (Object.keys(local).length) {
      setErrors(local)
      return
    }
    setBusy(true)
    try {
      await changeMyPassword(form)
      setForm(EMPTY)
      setErrors({})
      setDone(true)
    } catch (err) {
      const fields = fieldErrorsOf(err)
      setErrors(fields)
      if (!Object.keys(fields).length) dispatchToast({ type: 'error', message: err?.message ?? 'Modification impossible.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={close}
      size="sm"
      icon={done ? CheckCircle2 : KeyRound}
      title={done ? 'Mot de passe modifié' : 'Changer mon mot de passe'}
      dismissible={!busy}
      footer={
        done ? (
          <div className="flex justify-end"><Button onClick={close}>Fermer</Button></div>
        ) : (
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="ghost" onClick={close} disabled={busy}>Annuler</Button>
            <Button onClick={submit} disabled={busy}>{busy ? 'Modification…' : 'Changer le mot de passe'}</Button>
          </div>
        )
      }
    >
      {done ? (
        <div className="flex flex-col items-center gap-3 py-4 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-300">
            <CheckCircle2 size={26} aria-hidden />
          </span>
          <p className="text-[13.5px]">Votre nouveau mot de passe est enregistré.</p>
          <p className="text-[12.5px] text-[var(--app-muted)]">Utilisez-le à votre prochaine connexion, sur tous vos appareils.</p>
        </div>
      ) : (
        <form onSubmit={submit} className="grid gap-3" noValidate>
          <PasswordField
            id="pw-current"
            label="Mot de passe actuel"
            value={form.current_password}
            onChange={set('current_password')}
            error={errors.current_password}
            autoComplete="current-password"
            visible={visible}
            autoFocus
          />
          <PasswordField
            id="pw-new"
            label="Nouveau mot de passe"
            value={form.new_password}
            onChange={set('new_password')}
            error={errors.new_password}
            autoComplete="new-password"
            visible={visible}
          />
          <PasswordField
            id="pw-confirm"
            label="Confirmer le nouveau mot de passe"
            value={form.new_password_confirm}
            onChange={set('new_password_confirm')}
            error={errors.new_password_confirm}
            autoComplete="new-password"
            visible={visible}
          />
          <div className="flex items-center justify-between gap-2">
            <p className="text-[12px] text-[var(--app-muted)]">Au moins 8 caractères, pas uniquement des chiffres.</p>
            <button
              type="button"
              onClick={() => setVisible((v) => !v)}
              className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-[12px] text-[var(--app-muted)] hover:bg-[var(--app-hover)]"
            >
              {visible ? <EyeOff size={14} aria-hidden /> : <Eye size={14} aria-hidden />} {visible ? 'Masquer' : 'Afficher'}
            </button>
          </div>
          <button type="submit" className="hidden" aria-hidden tabIndex={-1} />
        </form>
      )}
    </Dialog>
  )
}

/** Carte du profil : ouvre la modale de changement de mot de passe. */
export function ChangePasswordCard() {
  const [open, setOpen] = useState(false)
  return (
    <Card className="min-w-0 border-zinc-300/90 p-4 dark:border-[var(--app-border)] sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-[min(100%,18rem)] flex-1 items-center gap-2">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200">
            <KeyRound size={16} />
          </span>
          <div className="min-w-0">
            <h2 className="font-heading text-lg font-semibold text-zinc-900 dark:text-zinc-50">Mot de passe</h2>
            <p className="text-[12.5px] text-[var(--app-muted)]">Choisissez un mot de passe que vous êtes seul à connaître.</p>
          </div>
        </div>
        <Button variant="ghost" onClick={() => setOpen(true)} className="w-full sm:w-auto">
          <KeyRound size={14} aria-hidden /> Changer le mot de passe
        </Button>
      </div>
      <ChangePasswordDialog open={open} onClose={() => setOpen(false)} />
    </Card>
  )
}
