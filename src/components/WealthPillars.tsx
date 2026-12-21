import type { CSSProperties } from 'react';
import type { PillarId, WealthScoreResult } from '@shared/types';

export const PILLAR_META: Record<PillarId, { label: string; helper: string }> = {
  liquidity: { label: 'Liquidity', helper: 'Emergency fund vs 6 months of expenses' },
  protection: { label: 'Protection', helper: 'Insurance cover vs 10× annual income' },
  diversification: { label: 'Diversification', helper: 'Balance across emergency cash, equity and debt' },
  debt: { label: 'Debt health', helper: 'Debt vs annual income' },
  consistency: { label: 'Consistency', helper: 'Average score from completed simulations' },
};

export const PILLAR_ORDER: PillarId[] = ['liquidity', 'protection', 'diversification', 'debt', 'consistency'];

export function WealthPillars({ score }: { score: WealthScoreResult }) {
  return (
    <ul className="space-y-3">
      {PILLAR_ORDER.map((id) => {
        const p = score.pillars[id];
        const meta = PILLAR_META[id];
        const barColor =
          p.score >= 70 ? 'bg-mint' : p.score >= 40 ? 'bg-amber-500' : 'bg-signal';
        return (
          <li key={id}>
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="font-medium text-ink">
                {meta.label}
                <span className="ml-1.5 text-xs font-normal text-ink/45">{Math.round(p.weight * 100)}%</span>
              </span>
              <span className="font-semibold text-ink">{p.score}/100</span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-ink/10" role="presentation">
              <div className={`h-full rounded-full ${barColor}`} style={{ width: `${p.score}%` }} />
            </div>
            <p className="mt-1 text-xs text-ink/55">{meta.helper}</p>
          </li>
        );
      })}
    </ul>
  );
}

export function scoreRingStyle(score: number): CSSProperties {
  const pct = Math.max(0, Math.min(100, score));
  return {
    background: `conic-gradient(#2e9b7a ${pct * 3.6}deg, rgba(16,35,27,0.10) 0deg)`,
  };
}
