import { useCallback, useEffect, useId, useState } from 'react'
import { Download, Gauge, Maximize2, PlusSquare, Share, Smartphone, X } from 'lucide-react'

import { OPEN_INSTALL_EVENT, rememberDismissal, wasDismissedRecently } from '@/features/pwa/pwa'
import { usePwaInstall } from '@/features/pwa/usePwaInstall'
import { dispatchToast } from '@/shared/notifications/toastBridge'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/Button'

const SESSION_KEY = 'gestion_ci.pwa.prompted'
const AUTO_OPEN_DELAY_MS = 1500

const BENEFITS = [
  { icon: Maximize2, text: 'S’ouvre en un geste depuis l’écran d’accueil, en plein écran.' },
  { icon: Gauge, text: 'Démarre vite, même avec un réseau faible.' },
  { icon: Smartphone, text: 'Rien à télécharger sur un store : l’application est très légère.' },
]

function IosSteps() {
  const steps = [
    { icon: Share, text: <>Touchez <strong>Partager</strong> dans la barre du navigateur.</> },
    { icon: PlusSquare, text: <>Choisissez <strong>Sur l’écran d’accueil</strong>.</> },
    { icon: null, text: <>Touchez <strong>Ajouter</strong> : l’icône Centre Informatique apparaît sur votre écran.</> },
  ]
  return (
    <ol className="mt-4 space-y-2.5">
      {steps.map((step, i) => (
        <li key={i} className="flex items-start gap-3 text-[13.5px] leading-snug text-[var(--app-fg)]">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-500/10 text-[12px] font-bold tabular-nums text-brand-700 dark:text-brand-200">
            {i + 1}
          </span>
          <span className="min-w-0 pt-0.5">
            {step.text}
            {step.icon ? <step.icon size={15} className="ml-1.5 inline -translate-y-px text-brand-600 dark:text-brand-300" aria-hidden /> : null}
          </span>
        </li>
      ))}
    </ol>
  )
}

/**
 * Invitation à installer l'application, pour tous les comptes (étudiants, enseignants, direction).
 * ``isStudent`` adapte le texte et place la carte au-dessus de la navigation basse étudiante.
 * S'ouvre seule à l'arrivée (une fois par session, puis pas avant 14 jours si « Plus tard »),
 * ou à la demande via ``openInstallPrompt()``. Sur iOS, guide les trois gestes de Safari.
 */
export function InstallAppPrompt({ isStudent = false }) {
  const titleId = useId()
  const { state, install, canInstall } = usePwaInstall()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!canInstall || wasDismissedRecently()) return undefined
    try {
      if (window.sessionStorage.getItem(SESSION_KEY)) return undefined
    } catch {
      /* ignore */
    }
    const timer = window.setTimeout(() => {
      setOpen(true)
      try {
        window.sessionStorage.setItem(SESSION_KEY, '1')
      } catch {
        /* ignore */
      }
    }, AUTO_OPEN_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [canInstall])

  useEffect(() => {
    const onOpen = () => setOpen(true)
    window.addEventListener(OPEN_INSTALL_EVENT, onOpen)
    return () => window.removeEventListener(OPEN_INSTALL_EVENT, onOpen)
  }, [])

  const later = useCallback(() => {
    rememberDismissal()
    setOpen(false)
  }, [])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => e.key === 'Escape' && later()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, later])

  // Installée entre-temps (ou invite consommée) : on referme.
  useEffect(() => {
    if (open && !canInstall) setOpen(false)
  }, [open, canInstall])

  async function onInstall() {
    const outcome = await install()
    if (outcome === 'accepted') {
      dispatchToast({ type: 'success', message: 'L’application Centre Informatique est installée : retrouvez-la sur votre écran d’accueil.' })
      setOpen(false)
    } else {
      later()
    }
  }

  if (!open || !canInstall) return null
  const ios = state === 'ios'

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      className={cn(
        'ds-pop-in fixed inset-x-3 z-[100] mx-auto max-w-md lg:inset-x-auto lg:bottom-6 lg:right-6 lg:mx-0 lg:w-[23.5rem]',
        isStudent ? 'bottom-[calc(4.75rem+env(safe-area-inset-bottom))]' : 'bottom-[calc(0.75rem+env(safe-area-inset-bottom))]',
      )}
    >
      <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-elevated)] p-4 shadow-2xl sm:p-5">
        <div className="flex items-start gap-3">
          <img src="/icons/icon-192.png" alt="" width={48} height={48} className="size-12 shrink-0 rounded-xl" />
          <div className="min-w-0 flex-1 pt-0.5">
            <h2 id={titleId} className="font-heading text-[15.5px] font-semibold leading-tight text-[var(--app-fg)]">
              Installez l’application Centre Informatique
            </h2>
            <p className="mt-1 text-[13px] leading-snug text-[var(--app-muted)]">
              {isStudent
                ? 'Vos cours, vos notes et vos inscriptions, directement depuis l’écran d’accueil.'
                : 'Vos cours, la saisie et le suivi des notes, directement depuis l’écran d’accueil.'}
            </p>
          </div>
          <button
            type="button"
            onClick={later}
            aria-label="Fermer"
            className="-mr-1.5 -mt-1.5 flex size-9 shrink-0 items-center justify-center rounded-lg text-[var(--app-muted)] hover:bg-[var(--app-hover)] hover:text-[var(--app-fg)]"
          >
            <X size={17} aria-hidden />
          </button>
        </div>

        {ios ? (
          <IosSteps />
        ) : (
          <ul className="mt-4 space-y-2">
            {BENEFITS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-2.5 text-[13px] leading-snug text-[var(--app-fg-soft)]">
                <Icon size={15} className="mt-0.5 shrink-0 text-secondary-600 dark:text-secondary-400" aria-hidden />
                {text}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          {ios ? (
            <Button type="button" onClick={later} className="min-h-[44px] w-full sm:w-auto">
              J’ai compris
            </Button>
          ) : (
            <>
              <Button type="button" variant="ghost" onClick={later} className="min-h-[44px] w-full sm:w-auto">
                Plus tard
              </Button>
              <Button type="button" onClick={onInstall} className="min-h-[44px] w-full sm:w-auto">
                <Download size={16} aria-hidden />
                Installer
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
