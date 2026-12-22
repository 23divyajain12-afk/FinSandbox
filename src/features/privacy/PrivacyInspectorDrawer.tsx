import { useMemo } from 'react';
import type { LocalAppState, WealthScoreResult } from '@shared/types';
import { Drawer } from '@/components/ui/Drawer';
import { buildMentorScrub, type OutboundPreview } from '@/ai/buildRequests';

interface PrivacyInspectorDrawerProps {
  open: boolean;
  onClose: () => void;
  state: LocalAppState;
  score: WealthScoreResult;
  mentorDraft: string;
  lastOutbound: OutboundPreview | null;
  onClearLog: () => void;
}

export function PrivacyInspectorDrawer({ open, onClose, state, score, mentorDraft, lastOutbound, onClearLog }: PrivacyInspectorDrawerProps) {
  const rawState = useMemo(
    () =>
      JSON.stringify(
        {
          profile: state.profile,
          settings: state.settings,
          sims: state.sims,
          snapshots: state.snapshots,
          nudgesDone: state.nudgesDone,
          anonHandle: state.anonHandle,
        },
        null,
        2,
      ),
    [state],
  );

  const preview = useMemo(
    () =>
      buildMentorScrub(
        state.profile,
        state.settings.language,
        mentorDraft || 'Example: How should I think about my emergency fund?',
        score,
      ),
    [state.profile, state.settings.language, mentorDraft, score],
  );

  const outbound: OutboundPreview =
    lastOutbound ??
    {
      label: 'POST /api/mentor (preview)',
      payload: preview.value,
      report: preview.report,
      at: '',
      mode: 'preview',
    };

  const report = outbound.report ?? preview.report;
  const redactionEntries = Object.entries(report.redactions).filter(([, count]) => (count ?? 0) > 0);

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Privacy Inspector"
      subtitle="Raw local state vs. the exact scrubbed JSON that can leave your device"
    >
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ink/50">Live privacy comparison</p>
          <button type="button" onClick={onClearLog} className="rounded-full border border-ink/15 bg-white px-3 py-1.5 text-xs font-semibold text-ink">Clear Log</button>
        </div>
        <div className="rounded-xl border border-mint/30 bg-mint/10 px-4 py-3 text-xs leading-relaxed text-ink">
          <span className="font-semibold">Nothing here is sent by this panel.</span> The left/upper block is what stays in
          this browser’s localStorage. The lower block is built by the allowlist scrubber. Opening this drawer makes no
          network request.
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
        <section aria-label="Raw local state">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-ink">On this device (raw)</h3>
            <span className="rounded-full bg-ink px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">Never sent</span>
          </div>
          <p className="mb-2 text-xs leading-relaxed text-ink/55">
            Stored only in your browser. Includes optional nickname, city, exact rupee amounts, snapshots and your
            anonymous handle. You can clear it any time from Settings.
          </p>
          <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-white p-3.5 text-[11px] leading-relaxed text-ink/80 shadow-card">
{rawState}
          </pre>
        </section>

        <section aria-label="Scrubbed outbound JSON">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-ink">Leaves this device (scrubbed)</h3>
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
              outbound.mode === 'sent' ? 'bg-mint text-white' : 'bg-amber-100 text-amber-800'
            }`}>
              {outbound.mode === 'sent' ? 'Last sent' : 'Preview only'}
            </span>
          </div>
          <p className="mb-2 text-xs leading-relaxed text-ink/55">
            {outbound.mode === 'sent'
              ? `The most recent request payload built on this device (${new Date(outbound.at).toLocaleTimeString('en-IN')}).`
              : 'This is what would be sent for the current mentor draft. Nothing has been sent yet.'}
          </p>
          <pre className="max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-ink p-3.5 text-[11px] leading-relaxed text-emerald-100">
{JSON.stringify({ endpoint: outbound.label, body: outbound.payload }, null, 2)}
          </pre>
        </section>
        </div>

        <section aria-label="Scrub report" className="rounded-xl border border-ink/10 bg-white p-4 shadow-card">
          <h3 className="text-sm font-bold text-ink">Scrub report</h3>
          <dl className="mt-3 space-y-2.5 text-xs">
            <div className="flex gap-3">
              <dt className="w-28 shrink-0 text-ink/50">Dropped fields</dt>
              <dd className="text-ink/80">
                {report.droppedFields.length > 0 ? report.droppedFields.join(', ') : 'None in this payload (allowlist only)'}
              </dd>
            </div>
            <div className="flex gap-3">
              <dt className="w-28 shrink-0 text-ink/50">Generalised</dt>
              <dd className="text-ink/80">
                {report.generalizedFields.length > 0 ? report.generalizedFields.join(', ') : 'Exact amounts become bands (income, surplus, emergency months)'}
              </dd>
            </div>
            <div className="flex gap-3">
              <dt className="w-28 shrink-0 text-ink/50">Redactions</dt>
              <dd className="text-ink/80">
                {redactionEntries.length > 0
                  ? redactionEntries.map(([kind, count]) => `${kind} × ${count}`).join(', ')
                  : 'No phone, email, PAN, Aadhaar, UPI, account, IFSC or OTP patterns found'}
              </dd>
            </div>
          </dl>
          <p className="mt-3 text-[11px] leading-relaxed text-ink/50">
            Pattern redaction plus field allowlisting is a strong safety layer, not a guarantee that free text is anonymous.
            Avoid typing names, addresses or identifiers into any question.
          </p>
        </section>

        <section aria-label="Leaderboard payload" className="rounded-xl border border-ink/10 bg-white/70 p-4 text-xs leading-relaxed text-ink/65">
          <h3 className="text-sm font-bold text-ink">Leaderboard requests are separate</h3>
          <p className="mt-1.5">
            When you submit a score, the payload is exactly three fields — nothing from your profile:
          </p>
          <pre className="mt-2 overflow-auto rounded-lg bg-sand p-3 text-[11px] text-ink/80">
{JSON.stringify({ anon_handle: state.anonHandle || 'MintFox_42', challenge_id: 'crash-panic-v1', sim_score: 82 }, null, 2)}
          </pre>
        </section>
      </div>
    </Drawer>
  );
}
