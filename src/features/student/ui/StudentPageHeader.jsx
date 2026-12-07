export function StudentPageHeader({ eyebrow = 'Espace étudiant', title, description, action }) {
  return (
    <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-elevated)] shadow-sm">
      {/* L'action passe sous le titre dès que la place manque (mobile, tablette, barre latérale ouverte). */}
      <div className="flex flex-wrap items-start justify-between gap-4 p-4 sm:p-6">
        <div className="min-w-[min(100%,18rem)] flex-1">
          <p className="text-[12px] font-semibold text-[var(--app-muted)]">{eyebrow}</p>
          <h1 className="mt-1 font-heading text-xl font-semibold tracking-tight text-[var(--app-fg)] [overflow-wrap:anywhere] sm:text-3xl">
            {title}
          </h1>
          {description ? (
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--app-muted)]">{description}</p>
          ) : null}
        </div>
        {action ? <div className="w-full sm:w-auto sm:shrink-0 [&>*]:w-full sm:[&>*]:w-auto">{action}</div> : null}
      </div>
    </div>
  )
}
