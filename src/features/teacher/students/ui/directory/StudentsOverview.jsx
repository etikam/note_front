import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowUpRight, Building2, Layers, Search, UserPlus, Users } from 'lucide-react'

import { useStudentsScopeStats } from '@/features/teacher/students/hooks/useStudentsScopeStats'
import { studentPaths } from '@/features/teacher/students/ui/directory/studentPaths'
import { cn } from '@/shared/lib/cn'
import { Button } from '@/shared/ui/Button'
import { EmptyState } from '@/shared/ui/EmptyState'
import { SectionCard } from '@/shared/ui/SectionCard'
import { Skeleton } from '@/shared/ui/Skeleton'

const plural = (n, one, many = `${one}s`) => `${n} ${n > 1 ? many : one}`
const pct = (part, total) => (total ? Math.round((100 * part) / total) : 0)
const shortLevel = (name) => String(name ?? '').replace(/^Licence\s*/i, 'L').replace(/^Master\s*/i, 'M')

/** Répartition par niveau : une barre par niveau, proportionnelle à l'effectif du programme. */
function LevelBars({ levels, total }) {
  if (!levels?.length) return <p className="text-[12px] text-[var(--app-muted)]">Aucun étudiant inscrit cette année.</p>
  const max = Math.max(...levels.map((l) => l.count), 1)
  return (
    <ul className="flex flex-col gap-1.5" aria-label="Répartition par niveau">
      {levels.map((l) => (
        <li key={l.level_id} className="grid grid-cols-[2.25rem_1fr_auto] items-center gap-2 text-[12px]">
          <span className="font-semibold text-[var(--app-fg-soft)]">{shortLevel(l.name)}</span>
          <span className="h-2 overflow-hidden rounded-full bg-[var(--app-subtle)]">
            <span className="block h-full rounded-full bg-brand-500" style={{ width: `${Math.max(4, (100 * l.count) / max)}%` }} />
          </span>
          <span className="tabular-nums text-[var(--app-muted)]">
            {l.count}
            <span className="ml-1 text-[10.5px]">({pct(l.count, total)} %)</span>
          </span>
        </li>
      ))}
    </ul>
  )
}

function CardShell({ to, children, className }) {
  return (
    <Link
      to={to}
      className={cn(
        'group relative flex min-w-0 flex-col rounded-2xl border border-[var(--app-border)] bg-[var(--app-elevated)] p-4 transition-colors hover:border-brand-400/60 hover:bg-[var(--app-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring-focus)] sm:p-5',
        className,
      )}
    >
      {children}
      <ArrowUpRight size={16} className="absolute right-4 top-4 text-[var(--app-muted)] opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
    </Link>
  )
}

function Figures({ count, female, extra }) {
  return (
    <p className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <span className="font-heading text-[26px] font-semibold leading-none tabular-nums">{count ?? '—'}</span>
      <span className="text-[12px] text-[var(--app-muted)]">
        {count == null ? 'étudiants' : count > 1 ? 'étudiants' : 'étudiant'}
        {count ? ` · ${pct(female, count)} % de femmes` : ''}
        {extra ? ` · ${extra}` : ''}
      </span>
    </p>
  )
}

/** Carte « tout voir » : la liste complète du périmètre, avec recherche et filtres. */
function AllCard({ to, title, count, description }) {
  return (
    <CardShell to={to} className="border-brand-600/25 bg-brand-50/50 dark:border-brand-400/25 dark:bg-brand-500/5">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white dark:bg-brand-500">
        <Users size={18} aria-hidden />
      </span>
      <h3 className="mt-3 font-heading text-[16px] font-semibold leading-snug">{title}</h3>
      <p className="mt-1 text-[12.5px] text-[var(--app-fg-soft)]">{description}</p>
      {count != null ? <p className="mt-auto pt-4 font-heading text-[26px] font-semibold leading-none tabular-nums">{count}</p> : null}
    </CardShell>
  )
}

function CodeChip({ children }) {
  return (
    <span className="rounded-md bg-brand-50 px-2 py-0.5 font-mono text-[12px] font-bold text-brand-800 ring-1 ring-inset ring-brand-600/15 dark:bg-brand-500/10 dark:text-brand-200">
      {children}
    </span>
  )
}

function QuickSearch({ departmentId, placeholder }) {
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  return (
    <form
      role="search"
      className="relative w-full sm:w-80"
      onSubmit={(e) => {
        e.preventDefault()
        if (q.trim()) navigate(studentPaths.search(q.trim(), departmentId))
      }}
    >
      <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--app-muted)]" aria-hidden />
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={placeholder}
        aria-label="Rechercher un étudiant"
        className="h-10 w-full rounded-xl border border-[var(--app-border)] bg-[var(--app-elevated)] pl-9 pr-3 text-base text-[var(--app-fg)] focus:outline-none focus:ring-2 focus:ring-[var(--ring-focus)] sm:text-[13px]"
      />
    </form>
  )
}

function Hero({ eyebrow, title, stats, statsAllowed, departmentId, canImport }) {
  const c = stats?.cohort
  const a = stats?.accounts
  const metrics = stats
    ? [
        ['Étudiants', c.total],
        ['Femmes', `${pct(c.female_count, c.total)} %`],
        ['Comptes à activer', a.pending_activation],
        ['Inscriptions en attente', stats.enrollments?.pending ?? 0],
      ]
    : null
  return (
    <section className="rounded-3xl border border-[var(--app-border)] bg-[var(--app-elevated)] p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[12px] font-semibold text-brand-700 dark:text-brand-300">{eyebrow}</p>
          <h2 className="mt-1 font-heading text-[22px] font-semibold leading-tight tracking-tight [overflow-wrap:anywhere] sm:text-[26px]">{title}</h2>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <QuickSearch departmentId={departmentId} placeholder="Nom, matricule, INE… puis Entrée" />
          {canImport ? (
            <Button as={Link} to="/teacher/students/import-export" size="sm" className="h-10">
              <UserPlus size={14} aria-hidden /> Ajouter
            </Button>
          ) : null}
        </div>
      </div>
      {statsAllowed ? (
        <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-[var(--app-border)] pt-5 sm:grid-cols-4">
          {(metrics ?? [['Étudiants'], ['Femmes'], ['Comptes à activer'], ['Inscriptions en attente']]).map(([label, v]) => (
            <div key={label} className="min-w-0">
              <dd className="font-heading text-[22px] font-semibold leading-none tabular-nums">
                {metrics ? v : <Skeleton className="h-6 w-12" />}
              </dd>
              <dt className="mt-1 text-[11.5px] text-[var(--app-muted)]">{label}</dt>
            </div>
          ))}
        </dl>
      ) : null}
    </section>
  )
}

/** Accueil de l'annuaire : un tableau de bord par département, ou la liste complète. */
export function StudentsHome({ options, canImport }) {
  const { stats, allowed } = useStudentsScopeStats({})
  const byDept = new Map((stats?.cohort?.by_department ?? []).map((d) => [d.department_id, d]))
  const byProgram = new Map((stats?.cohort?.by_program ?? []).map((p) => [p.program_id, p]))

  return (
    <div className="flex flex-col gap-6">
      <Hero eyebrow="Annuaire" title="Étudiants par département" stats={stats} statsAllowed={allowed} canImport={canImport} />
      {options.loading ? (
        <Skeleton className="h-48 w-full rounded-2xl" />
      ) : !options.departments.length ? (
        <SectionCard>
          <EmptyState icon={Building2} title="Aucun département" description="Aucun département de votre périmètre pour l’année consultée." />
        </SectionCard>
      ) : (
        <section>
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h3 className="font-heading text-[16px] font-semibold">Départements</h3>
            <p className="text-[12px] text-[var(--app-muted)]">Ouvrez un département pour voir ses programmes, ou affichez tous les étudiants.</p>
          </div>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-4">
            <AllCard
              to={studentPaths.all()}
              title="Tous les étudiants"
              description="La liste complète, avec recherche, filtres et export."
              count={stats?.cohort?.total}
            />
            {options.departments.map((d) => {
              const s = byDept.get(d.id)
              return (
                <CardShell key={d.id} to={studentPaths.department(d.id)}>
                  <div className="pr-6"><CodeChip>{d.code}</CodeChip></div>
                  <h4 className="mt-2.5 font-heading text-[15.5px] font-semibold leading-snug [overflow-wrap:anywhere]">{d.name}</h4>
                  <Figures count={allowed ? (s?.count ?? 0) : null} female={s?.female_count ?? 0} extra={plural(d.programs.length, 'programme')} />
                  <ul className="mt-4 flex flex-col gap-1 border-t border-[var(--app-border)] pt-3 text-[12.5px]">
                    {d.programs.map((p) => (
                      <li key={p.id} className="flex items-center justify-between gap-3">
                        <span className="min-w-0 truncate"><span className="font-mono font-semibold">{p.code}</span> <span className="text-[var(--app-muted)]">{p.name}</span></span>
                        {allowed ? <span className="shrink-0 tabular-nums font-semibold">{byProgram.get(p.id)?.count ?? 0}</span> : null}
                      </li>
                    ))}
                  </ul>
                </CardShell>
              )
            })}
          </div>
        </section>
      )}
    </div>
  )
}

/** Étage département : ses programmes avec la répartition par niveau, ou tout le département. */
export function StudentsDepartment({ department, canImport }) {
  const { stats, allowed } = useStudentsScopeStats({ department: department.id })
  const byProgram = new Map((stats?.cohort?.by_program ?? []).map((p) => [p.program_id, p]))

  return (
    <div className="flex flex-col gap-6">
      <Hero
        eyebrow={`Département ${department.code}`}
        title={department.name || department.code}
        stats={stats}
        statsAllowed={allowed}
        departmentId={department.id}
        canImport={canImport}
      />
      <section>
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h3 className="font-heading text-[16px] font-semibold">Programmes</h3>
          <p className="text-[12px] text-[var(--app-muted)]">Ouvrez un programme, ou affichez tout le département.</p>
        </div>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-4">
          <AllCard
            to={studentPaths.all(department.id)}
            title="Tout le département"
            description={`Tous les étudiants de ${department.code}, avec recherche, filtres et export.`}
            count={stats?.cohort?.total}
          />
          {department.programs.map((p) => {
            const s = byProgram.get(p.id)
            return (
              <CardShell key={p.id} to={studentPaths.program(p.id)}>
                <div className="flex items-center gap-2 pr-6">
                  <Layers size={15} className="text-[var(--app-muted)]" aria-hidden />
                  <CodeChip>{p.code}</CodeChip>
                </div>
                <h4 className="mt-2.5 font-heading text-[15.5px] font-semibold leading-snug [overflow-wrap:anywhere]">{p.name}</h4>
                <Figures count={allowed ? (s?.count ?? 0) : null} female={s?.female_count ?? 0} />
                {allowed ? (
                  <div className="mt-4 border-t border-[var(--app-border)] pt-3">
                    <LevelBars levels={s?.levels} total={s?.count ?? 0} />
                  </div>
                ) : null}
              </CardShell>
            )
          })}
        </div>
      </section>
    </div>
  )
}
