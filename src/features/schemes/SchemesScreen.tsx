import { useMemo, useState, type Dispatch, type SetStateAction } from 'react';
import type { Language, LocalAppState, SchemesRequest, SchemesResponse, SchemeItem } from '@shared/types';
import { ApiError, requestSchemes } from '@/ai/apiClient';
import { buildSchemesScrub, type OutboundPreview } from '@/ai/buildRequests';
import { PageHero } from '@/components/ui/PageHero';
import fallbackRaw from '@shared/data/schemes.fallback.json';

const FALLBACK = fallbackRaw as { version: string; disclaimer: string; items: SchemeItem[] };

type Occupation = NonNullable<SchemesRequest['profile']['occupation']>;
type TaxRegime = NonNullable<SchemesRequest['profile']['taxRegime']>;

function offlineResponse(language: Language): SchemesResponse {
  return {
    items: FALLBACK.items.slice(0, 6),
    disclaimer: FALLBACK.disclaimer,
    meta: {
      provider: 'offline',
      grounded: false,
      language,
      fetchedAt: new Date().toISOString(),
      fallback: true,
      dataVerifiedAt: FALLBACK.version,
    },
  };
}

interface SchemesScreenProps {
  state: LocalAppState;
  setState: Dispatch<SetStateAction<LocalAppState>>;
  onOutbound: (preview: OutboundPreview) => void;
  onOpenTimeTravel?: () => void;
}

export function SchemesScreen({ state, setState, onOutbound, onOpenTimeTravel }: SchemesScreenProps) {
  const language = state.settings.language;
  const [occupation, setOccupation] = useState<Occupation | ''>('');
  const [taxRegime, setTaxRegime] = useState<TaxRegime>('unsure');
  const [query, setQuery] = useState('');
  const [ageBand, setAgeBand] = useState(state.profile.ageBand ?? '25-34');
  const [incomeBand, setIncomeBand] = useState<'under-25k'|'25k-50k'|'50k-1l'|'1l-2l'|'2l-plus'>('50k-1l');
  const [response, setResponse] = useState<SchemesResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const preview = useMemo(
    () =>
      buildSchemesScrub(state.profile, language, {
        occupation: occupation || undefined,
        taxRegime,
        ageBand,
        incomeBand,
        query: query.trim() || undefined,
      }),
    [state.profile, language, occupation, taxRegime, ageBand, incomeBand, query],
  );

  const search = async () => {
    setError('');
    setLoading(true);
    setResponse(null);
    const scrub = buildSchemesScrub(state.profile, language, {
      occupation: occupation || undefined,
      taxRegime,
      ageBand,
      incomeBand,
      query: query.trim() || undefined,
    });
    onOutbound({
      label: 'POST /api/schemes',
      payload: scrub.value,
      report: scrub.report,
      at: new Date().toISOString(),
      mode: 'sent',
    });
    try {
      const res = await requestSchemes(scrub.value);
      setResponse(res);
    } catch (err) {
      // Network/API failure: use the bundled offline list so the tool still works.
      setResponse(offlineResponse(language));
      if (err instanceof ApiError && err.status === 400) {
        setError('That request was rejected. Try removing personal details or shortening the search.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHero
        eyebrow="Gov Scheme & Tax Hunter"
        title="Find schemes worth checking"
        description="Uses Google Search grounding when Gemini is available, with a bundled offline fallback list. Results are starting points for research — always confirm on the official source."
        right={
          <div className="rounded-2xl border border-white/15 bg-white/10 px-5 py-3.5 text-left backdrop-blur-md lg:text-right">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-200">Offline List</p>
            <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-white">{FALLBACK.items.length} schemes</p>
            <p className="mt-0.5 text-xs font-medium text-white/65">Verified {FALLBACK.version}</p>
          </div>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
        <section className="space-y-4 rounded-2xl bg-white p-5 shadow-card" aria-label="Scheme preferences">
          <div className="space-y-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-wide text-ink/45">Age band</span>
              <div className="mt-1.5 flex flex-wrap gap-2">{(['18-24','25-34','35-44','45-59','60+'] as const).map((age) => <button key={age} type="button" onClick={() => setAgeBand(age)} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${ageBand===age?'bg-ink text-white':'border border-ink/15 bg-white text-ink'}`}>{age}</button>)}</div>
            </div>
            <label className="block text-sm"><span className="font-medium text-ink">Income tier</span><select value={incomeBand} onChange={(e) => setIncomeBand(e.target.value as typeof incomeBand)} className="mt-1.5 w-full rounded-xl border border-ink/15 bg-white px-3 py-2 text-sm"><option value="under-25k">Under ₹25k/month</option><option value="25k-50k">₹25k–₹50k/month</option><option value="50k-1l">₹50k–₹1L/month</option><option value="1l-2l">₹1L–₹2L/month</option><option value="2l-plus">Above ₹2L/month</option></select></label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            <label className="block text-sm">
              <span className="font-medium text-ink">Work situation</span>
              <select
                value={occupation}
                onChange={(e) => setOccupation(e.target.value as Occupation | '')}
                className="mt-1.5 w-full rounded-xl border border-ink/15 bg-white px-3 py-2 text-sm outline-none focus:border-mint focus:ring-2 focus:ring-mint/25"
              >
                <option value="">Prefer not to say</option>
                <option value="salaried">Salaried</option>
                <option value="self-employed">Self-employed</option>
                <option value="student">Student</option>
                <option value="retired">Retired</option>
                <option value="other">Other</option>
              </select>
            </label>
            <label className="block text-sm">
              <span className="font-medium text-ink">Tax regime you use</span>
              <select
                value={taxRegime}
                onChange={(e) => setTaxRegime(e.target.value as TaxRegime)}
                className="mt-1.5 w-full rounded-xl border border-ink/15 bg-white px-3 py-2 text-sm outline-none focus:border-mint focus:ring-2 focus:ring-mint/25"
              >
                <option value="unsure">Not sure</option>
                <option value="old">Old regime</option>
                <option value="new">New regime</option>
              </select>
            </label>
          </div>

          <label className="block text-sm">
            <span className="font-medium text-ink">Anything specific? (optional)</span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value.slice(0, 120))}
              maxLength={120}
              placeholder="e.g. pension, girl child savings, health cover"
              className="mt-1.5 w-full rounded-xl border border-ink/15 bg-sand/50 px-3 py-2.5 text-sm outline-none focus:border-mint focus:bg-white focus:ring-2 focus:ring-mint/25"
            />
            <span className="mt-1 block text-xs text-ink/50">Do not type names, phone numbers, PAN or account details.</span>
          </label>

          <div className="rounded-xl border border-ink/10 bg-sand/70 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-ink/50">What leaves your device</span>
              <span className="text-[11px] text-ink/45">{language}</span>
            </div>
            <pre className="mt-2 max-h-36 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-ink p-3 text-[11px] leading-relaxed text-emerald-100">
{JSON.stringify(preview.value, null, 2)}
            </pre>
            <p className="mt-2 text-[11px] leading-relaxed text-ink/55">
              Your age band and income band come from your local profile. Exact amounts, nickname and city are never sent.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={search}
              disabled={loading}
              className="rounded-xl bg-mint px-5 py-2.5 text-sm font-bold text-white transition hover:bg-mint/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? 'Searching…' : 'Find schemes & tax tips'}
            </button>
            <button
              type="button"
              onClick={() => {
                setError('');
                setResponse(offlineResponse(language));
              }}
              disabled={loading}
              className="rounded-xl border border-ink/15 bg-white px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-sand disabled:opacity-50"
            >
              Browse offline list
            </button>
          </div>
          <p className="text-xs leading-relaxed text-ink/50">
            Offline list verified {FALLBACK.version}. Rules and limits change; check the official link before acting.
          </p>
        </section>

        <section aria-label="Scheme results" aria-live="polite" className="space-y-3">
          {loading && (
            <div className="space-y-3" aria-label="Loading results">
              {[0, 1, 2].map((i) => (
                <div key={i} className="rounded-2xl bg-white p-5 shadow-card">
                  <div className="h-4 w-1/3 animate-pulse rounded bg-ink/10" />
                  <div className="mt-3 h-3 w-11/12 animate-pulse rounded bg-ink/10" />
                  <div className="mt-2 h-3 w-3/4 animate-pulse rounded bg-ink/10" />
                </div>
              ))}
            </div>
          )}

          {!loading && !response && (
            <div className="rounded-2xl border border-dashed border-ink/20 bg-white/60 px-5 py-10 text-center">
              <div className="text-3xl" aria-hidden="true">🏛️</div>
              <h2 className="mt-2 font-bold text-ink">Start with the basics</h2>
              <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-ink/60">
                Choose your work situation and tax regime, then search. You can also browse the bundled offline list
                without sending anything.
              </p>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-signal/30 bg-signal/10 px-4 py-3 text-sm text-ink" role="alert">{error}</div>
          )}

          {response && !loading && (
            <>
              <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-white px-4 py-3 shadow-card">
                <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ${
                  response.meta.provider === 'gemini' ? 'bg-mint/15 text-mint' : 'bg-amber-100 text-amber-800'
                }`}>
                  {response.meta.provider === 'gemini' ? 'Gemini + Google Search' : 'Offline fallback'}
                </span>
                <span className="text-xs text-ink/55">
                  {response.meta.grounded ? 'Grounded in search sources' : 'Bundled list — no live search used'}
                  {response.meta.dataVerifiedAt ? ` · list verified ${response.meta.dataVerifiedAt}` : ''}
                </span>
              </div>

              {response.meta.provider === 'offline' && (
                <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900">
                  Showing the offline fallback list. It may not reflect the latest rules, and entries are in English. Use the
                  official links to confirm details.
                </p>
              )}

              {response.items.length === 0 && (
                <div className="rounded-2xl bg-white p-6 text-center text-sm text-ink/60 shadow-card">
                  No grounded results came back. Try the offline list or rephrase your search.
                </div>
              )}

              {response.items.map((item) => (
                <article key={item.id} className="rounded-2xl bg-white p-5 shadow-card">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h2 className="text-lg font-bold leading-snug text-ink">{item.name}</h2>
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ${
                      item.kind === 'tax' ? 'bg-ink/10 text-ink/70' : 'bg-mint/15 text-mint'
                    }`}>
                      {item.kind === 'tax' ? 'Tax' : 'Scheme'}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-ink/75">{item.summary}</p>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div>
                      <h3 className="text-xs font-semibold uppercase tracking-wide text-ink/45">What you may get</h3>
                      <ul className="mt-1.5 space-y-1.5 text-sm text-ink/80">
                        {item.benefitPoints.map((b) => (
                          <li key={b} className="flex gap-2"><span aria-hidden="true" className="text-mint">•</span><span>{b}</span></li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h3 className="text-xs font-semibold uppercase tracking-wide text-ink/45">Who may qualify</h3>
                      <ul className="mt-1.5 space-y-1.5 text-sm text-ink/80">
                        {item.eligibilityPoints.map((b) => (
                          <li key={b} className="flex gap-2"><span aria-hidden="true" className="text-ink/35">•</span><span>{b}</span></li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenTimeTravel?.()}
                    className="mr-3 mt-4 inline-flex rounded-lg border border-mint/40 bg-mint/10 px-3 py-1.5 text-xs font-bold text-mint"
                  >
                    Plug 7.5% Rate into Sim
                  </button>
                  <a
                    href={item.source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-mint underline-offset-2 hover:underline"
                  >
                    {item.source.title} <span aria-hidden="true">↗</span>
                  </a>
                </article>
              ))}

              <p className="rounded-xl border border-ink/10 bg-white/70 px-4 py-3 text-xs leading-relaxed text-ink/60">
                {response.disclaimer}
              </p>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
