import type { ReactNode } from 'react';

interface PageHeroProps {
  eyebrow: string;
  title: string;
  description?: string;
  right?: ReactNode;
}

export function PageHero({ eyebrow, title, description, right }: PageHeroProps) {
  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0b231b] via-[#0f3025] to-[#124232] px-6 py-7 text-white shadow-card sm:px-8 sm:py-8">
      <div aria-hidden="true" className="hero-grid pointer-events-none absolute inset-0 opacity-65" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full bg-emerald-400/25 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 left-1/4 h-56 w-56 rounded-full bg-signal/25 blur-3xl" />

      <div className={`relative ${right ? 'grid gap-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center' : ''}`}>
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-300/25 bg-emerald-400/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-200">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
            {eyebrow}
          </span>
          <h1 className="mt-3 max-w-2xl font-display text-2xl font-extrabold leading-[1.14] tracking-tight sm:text-3xl">
            {title}
          </h1>
          {description && (
            <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-white/75">
              {description}
            </p>
          )}
        </div>
        {right && <div className="relative">{right}</div>}
      </div>
    </section>
  );
}
