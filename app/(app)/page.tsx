import Link from 'next/link';
import { dashboardMetrics } from '@/lib/dashboard';
import { recentAudit } from '@/lib/audit';
import { openAlerts } from '@/lib/alerts';
import { ago, initialsOf } from '@/lib/format';
import { Icon } from '@/components/Icon';
import { CategoryChart } from '@/components/CategoryChart';

const toneColor: Record<string, string> = {
  weak: 'var(--weak)', fair: 'var(--fair)', strong: 'var(--strong)', excellent: 'var(--strong)',
};

export default function DashboardPage() {
  const m = dashboardMetrics();
  const recent = recentAudit(7);
  const weakAlerts = openAlerts().filter((a) => a.type === 'weak').slice(0, 4);
  const maxBucket = Math.max(1, ...m.strengthBuckets.map((b) => b.count));
  const pct = (n: number) => (m.totalEntries ? Math.round((n / m.totalEntries) * 100) : 0);

  return (
    <>
      <div className="page-head">
        <h2 className="page-h">Vault overview</h2>
        <p className="page-sub">Encryption coverage, password strength and team access across {m.totalEntries} stored credentials.</p>
      </div>

      <div className="bento">
        {/* Health ring hero */}
        <div className="card health col-5">
          <div className="ring" style={{ '--p': m.healthScore } as React.CSSProperties}>
            <div className="num serif">{m.healthScore}<small>/100</small></div>
          </div>
          <div>
            <div className="card-tag">Vault health</div>
            <div className="serif" style={{ fontSize: 26, margin: '4px 0 8px' }}>
              {m.healthScore >= 75 ? 'Well protected' : m.healthScore >= 50 ? 'Needs attention' : 'At risk'}
            </div>
            <p className="muted" style={{ margin: 0, fontSize: 13 }}>
              Average strength {m.avgStrength}/100 · {m.weakCount} weak · {m.staleCount} need rotation.
            </p>
          </div>
        </div>

        {/* Strength distribution — horizontal bars (distinct from pie/line) */}
        <div className="card col-7">
          <div className="card-head"><div className="card-title">Strength distribution</div><span className="card-tag">{m.totalEntries} entries</span></div>
          <div className="card-body">
            <div className="barstat">
              {m.strengthBuckets.map((b) => (
                <div className="bar-row" key={b.label}>
                  <span className="muted">{b.label}</span>
                  <span className="bar"><i style={{ width: `${(b.count / maxBucket) * 100}%`, background: toneColor[b.tone] }} /></span>
                  <span className="mono right" style={{ textAlign: 'right' }}>{b.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Stat tiles — serif numbers with inline tracks */}
        <StatTile k="Total credentials" v={m.totalEntries} d={`${m.employees} employees`} track={100} />
        <StatTile k="Shared" v={m.sharedEntries} d={`${pct(m.sharedEntries)}% of vault`} track={pct(m.sharedEntries)} />
        <StatTile k="Weak passwords" v={m.weakCount} d="below threshold" track={pct(m.weakCount)} tone="alarm" />
        <StatTile k="Open alerts" v={m.openAlerts} d="awaiting review" track={m.openAlerts ? 100 : 0} tone={m.openAlerts ? 'alarm' : 'good'} />

        {/* Category chart — bar (distinct from prior doughnut) */}
        <div className="card col-7">
          <div className="card-head"><div className="card-title">Credentials by category</div><span className="card-tag">bar</span></div>
          <div className="card-body">
            <CategoryChart labels={m.categories.map((c) => c.name)} values={m.categories.map((c) => c.count)} />
          </div>
        </div>

        {/* Who viewed — recent access */}
        <div className="card col-5">
          <div className="card-head"><div className="card-title">Recent access</div><Link className="btn ghost sm" href="/audit">All<Icon name="chevronR" size={14} /></Link></div>
          <div className="card-body" style={{ paddingTop: 6 }}>
            {recent.map((a) => (
              <div className="feed-row" key={a.id}>
                <span className="av">{initialsOf(a.actor)}</span>
                <div className="grow">
                  <div><b>{a.actor}</b> <span className="muted">{a.action}</span> {a.entry_title && <span>“{a.entry_title}”</span>}</div>
                </div>
                <span className="faint mono" style={{ fontSize: 11 }}>{ago(a.at)}</span>
              </div>
            ))}
            {recent.length === 0 && <div className="empty"><span className="i"><Icon name="clock" size={20} /></span>No access recorded yet.</div>}
          </div>
        </div>
      </div>

      {weakAlerts.length > 0 && (
        <div className="card pad" style={{ marginTop: 16 }}>
          <div className="spread" style={{ marginBottom: 12 }}>
            <div className="card-title">Weak passwords to fix</div>
            <Link className="btn ghost sm" href="/alerts">View alerts<Icon name="chevronR" size={14} /></Link>
          </div>
          {weakAlerts.map((a) => (
            <div className="notice weak" key={a.id} style={{ marginBottom: 8 }}><Icon name="alert" size={15} />{a.message}</div>
          ))}
        </div>
      )}
    </>
  );
}

function StatTile({ k, v, d, track, tone }: { k: string; v: number; d: string; track: number; tone?: 'alarm' | 'good' }) {
  return (
    <div className={`card stat col-3${tone ? ` ${tone}` : ''}`}>
      <div className="k">{k}</div>
      <div className="v">{v}</div>
      <div className="d">{d}</div>
      <div className="track"><i style={{ width: `${Math.min(100, track)}%`, background: tone === 'alarm' ? 'var(--weak)' : tone === 'good' ? 'var(--strong)' : 'var(--key)' }} /></div>
    </div>
  );
}
