import { strengthLabel } from '@/lib/types';

/** Key-bitting strength meter — pure, usable in server and client components. */
export function StrengthMeter({ score, compact = false }: { score: number; compact?: boolean }) {
  const lv = score >= 80 ? 4 : score >= 60 ? 3 : score >= 40 ? 2 : 1;
  const on = Math.max(1, Math.round((score / 100) * 6));
  const tone = score >= 80 ? 'excellent' : score >= 60 ? 'strong' : score >= 40 ? 'fair' : 'weak';
  return (
    <div className="row" style={{ gap: 10 }}>
      <div className={`bitting lv${lv}`} style={{ width: compact ? 56 : 88 }} aria-hidden>
        {Array.from({ length: 6 }).map((_, i) => (
          <i key={i} className={i < on ? 'on' : ''} />
        ))}
      </div>
      {!compact && (
        <span className={`pill ${tone}`}>
          <span className="dot" />
          {strengthLabel(score)}
        </span>
      )}
    </div>
  );
}
