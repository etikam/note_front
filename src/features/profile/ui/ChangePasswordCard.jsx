import { useState } from 'react'
import { Eye, EyeOff, KeyRound } from 'lucide-react'

import { changeMyPassword } from '@/features/auth/api/authApi'
import { dispatchToast } from '@/shared/notifications/toastBridge'
import { Button } from '@/shared/ui/Button'
import { Card } from '@/shared/ui/Card'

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

function PasswordField({ id, label, value, onChange, error, autoComplete, visible }) {
  return (
    <label htmlFor={id} className="flex flex-col gap-1">
      <span className="text-[12.5px] font-medium text-zinc-700 dark:text-zinc-300">{label}</span>
      <input
        id={id}
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        aria-invalid={Boolean(error)}
        className="h-10 rounded-lg border border-zinc-300 bg-white px-3 text-sm outline-none focus:border-brand-500 aria-[invalid=true]:border-red-500 dark:border-[var(--app-border)] dark:bg-[var(--app-elevated)]"
      />
      {error ? <span className="text-[12px] text-red-700 dark:text-red-300">{error}</span> : null}
    </label>
  )
}

/** Changer son mot de passe : l'actuel, puis le nouveau deux fois. */
export function ChangePasswordCard() {
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [visible, setVisible] = useState(false)
  const [busy, setBusy] = useState(false)
  const set = (key) => (value) => {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => ({ ...e, [key]: undefined }))
  }

  const submit = async (event) => {
    event.preventDefault()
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
      dispatchToast({ type: 'success', message: 'Mot de passe modifié.' })
    } catch (err) {
      const fields = fieldErrorsOf(err)
      setErrors(fields)
      if (!Object.keys(fields).length) dispatchToast({ type: 'error', message: err?.message ?? 'Modification impossible.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="border-zinc-300/90 p-5 dark:border-[var(--app-border)]">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-brand-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200">
            <KeyRound size={16} />
          </span>
          <h2 className="font-heading text-lg font-semibold text-zinc-900 dark:text-zinc-50">Mot de passe</h2>
        </div>
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[12px] text-[var(--app-muted)] hover:bg-[var(--app-hover)]"
        >
          {visible ? <EyeOff size={14} aria-hidden /> : <Eye size={14} aria-hidden />} {visible ? 'Masquer' : 'Afficher'}
        </button>
      </div>
      <form onSubmit={submit} className="grid gap-3" noValidate>
        <PasswordField
          id="pw-current"
          label="Mot de passe actuel"
          value={form.current_password}
          onChange={set('current_password')}
          error={errors.current_password}
          autoComplete="current-password"
          visible={visible}
        />
        <div className="grid gap-3 sm:grid-cols-2">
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
            label="Confirmer le nouveau"
            value={form.new_password_confirm}
            onChange={set('new_password_confirm')}
            error={errors.new_password_confirm}
            autoComplete="new-password"
            visible={visible}
          />
        </div>
        <p className="text-[12px] text-[var(--app-muted)]">Au moins 8 caractères, pas uniquement des chiffres ni un mot de passe trop courant.</p>
        <div className="flex justify-end">
          <Button type="submit" disabled={busy}>
            {busy ? 'Modification…' : 'Changer le mot de passe'}
          </Button>
        </div>
      </form>
    </Card>
  )
}
