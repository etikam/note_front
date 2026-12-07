export function StudentEmptyState({ title, description }) {
  return (
    <div className="rounded-2xl border border-dashed border-[var(--app-border)] bg-[var(--app-elevated)] px-4 py-10 text-center sm:px-6 sm:py-12">
      <p className="font-heading text-lg font-semibold text-[var(--app-fg)]">{title}</p>
      {description ? <p className="mx-auto mt-2 max-w-md text-sm text-[var(--app-muted)]">{description}</p> : null}
    </div>
  )
}
