import { CheckCircle2, Mail, MailCheck, MessageSquare, Send } from 'lucide-react'

import { sendButtonLabel, useSendCredentials } from '@/features/teacher/faculty/ui/useSendCredentials'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'

function ChannelCard({ selected, disabled, icon: Icon, title, detail, badge, onSelect }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={onSelect}
      className={cn(
        'flex items-start gap-3 rounded-xl border p-3 text-left transition-colors disabled:cursor-not-allowed',
        selected
          ? 'border-brand-500 bg-brand-50 ring-1 ring-brand-500 dark:bg-brand-500/10'
          : 'border-[var(--app-border)] enabled:hover:bg-[var(--app-hover)]',
        disabled && 'opacity-60',
      )}
    >
      <span
        className={cn(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
          selected ? 'bg-brand-600 text-white' : 'bg-zinc-100 text-zinc-600 dark:bg-white/5 dark:text-zinc-300',
        )}
      >
        <Icon size={17} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13.5px] font-semibold text-zinc-900 dark:text-zinc-50">
          {title}
          {badge ? (
            <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-600 dark:bg-white/10 dark:text-zinc-300">{badge}</span>
          ) : null}
        </span>
        <span className="mt-0.5 block truncate text-[12.5px] text-[var(--app-muted)]">{detail}</span>
      </span>
    </button>
  )
}

/** Question « Envoyer ses identifiants ? » avec les canaux (le SMS reste indisponible pour l'instant). */
export function CredentialsChoice({ teacher, state }) {
  const email = teacher?.email?.trim()
  return (
    <div className="flex flex-col gap-3">
      <div>
        <p className="text-[14px] font-semibold text-zinc-900 [overflow-wrap:anywhere] dark:text-zinc-50">
          Envoyer ses identifiants de connexion à {teacher?.first_name} {teacher?.last_name} ?
        </p>
        <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--app-muted)]">
          Son compte est déjà actif. Un mot de passe provisoire est généré et envoyé directement à l’enseignant,
          dans un e-mail à son nom. Vous ne le verrez pas ; il le changera à sa première connexion.
        </p>
      </div>
      <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Canal d’envoi">
        <ChannelCard
          icon={Mail}
          title="E-mail"
          detail={email || 'Aucune adresse sur la fiche'}
          disabled={!email || state.busy}
          selected={state.channel === 'email'}
          onSelect={() => state.setChannel('email')}
        />
        <ChannelCard icon={MessageSquare} title="SMS" badge="Bientôt" detail={teacher?.phone || 'Envoi par SMS pas encore disponible'} disabled selected={false} />
      </div>
      {state.error ? (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-[13px] text-red-700 dark:bg-red-500/10 dark:text-red-300" role="alert">
          {state.error}
        </p>
      ) : null}
    </div>
  )
}

/** Écran de confirmation après l'envoi. */
export function CredentialsSent({ result }) {
  return (
    <div className="flex flex-col items-center gap-3 py-4 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-300">
        <MailCheck size={24} aria-hidden />
      </span>
      <p className="text-[14px] font-semibold text-zinc-900 dark:text-zinc-50">Identifiants envoyés</p>
      <p className="max-w-sm text-[13px] leading-relaxed text-[var(--app-muted)]">
        Le compte <span className="font-mono font-semibold text-zinc-800 dark:text-zinc-200">{result.matricule}</span> est actif. Un e-mail avec
        le matricule et le mot de passe provisoire est parti vers <span className="font-medium text-zinc-800 [overflow-wrap:anywhere] dark:text-zinc-200">{result.email}</span>.
      </p>
    </div>
  )
}

/** Modale autonome (fiche enseignant sans compte). */
export function SendCredentialsDialog({ open, onClose, teacher, onSent }) {
  const state = useSendCredentials(teacher, onSent)
  const close = () => {
    if (state.busy) return
    state.reset()
    onClose()
  }
  return (
    <Dialog
      open={open}
      onClose={close}
      size="md"
      icon={state.result ? CheckCircle2 : Send}
      title={state.result ? 'C’est envoyé' : 'Envoyer les identifiants'}
      dismissible={!state.busy}
      footer={
        state.result ? (
          <Button onClick={close}>Fermer</Button>
        ) : (
          <>
            <Button variant="ghost" onClick={close} disabled={state.busy}>Annuler</Button>
            <Button onClick={state.send} disabled={!state.channel || state.busy}>
              <Send size={14} aria-hidden /> {sendButtonLabel(state)}
            </Button>
          </>
        )
      }
    >
      {state.result ? <CredentialsSent result={state.result} /> : <CredentialsChoice teacher={teacher} state={state} />}
    </Dialog>
  )
}
