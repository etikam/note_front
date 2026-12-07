import { cn } from '@/shared/lib/cn'

/** Puces de filtre : défilement horizontal sur téléphone, retour à la ligne dès que la place le permet. */
export function StudentFiltersBar({ children, className, 'aria-label': ariaLabel = 'Filtres' }) {
  return (
    <div
      className={cn(
        '-mx-4 flex flex-nowrap gap-2 overflow-x-auto px-4 pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
        'sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0',
        className,
      )}
      role="toolbar"
      aria-label={ariaLabel}
    >
      {children}
    </div>
  )
}

/** Séparateur entre deux groupes de filtres (ex. statut / année). */
export function StudentFiltersDivider() {
  return <span className="mx-1 my-2 w-px shrink-0 self-stretch bg-[var(--app-border)]" aria-hidden />
}

export function StudentFilterChip({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'min-h-[44px] shrink-0 rounded-full border px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors lg:min-h-9 lg:py-1.5',
        active
          ? 'border-brand-500/50 bg-brand-500/10 text-brand-800 dark:text-brand-200'
          : 'border-[var(--app-border)] bg-[var(--app-elevated)] text-[var(--app-muted)] hover:text-[var(--app-fg)]',
      )}
    >
      {children}
    </button>
  )
}
