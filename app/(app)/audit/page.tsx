import Link from 'next/link';
import { recentAudit } from '@/lib/audit';
import { fmtDateTime, ago, initialsOf } from '@/lib/format';
import { Icon } from '@/components/Icon';
import { Resizable } from '@/components/Resizable';

type SP = { [k: string]: string | string[] | undefined };
const FILTERS = ['all', 'reveal', 'create', 'update', 'share', 'login'];
const actionTone: Record<string, string> = { reveal: 'shared', create: 'strong', delete: 'weak', update: 'fair', share: 'shared', login: 'muted', logout: 'muted', view: 'muted' };

export default async function AuditPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const only = (Array.isArray(sp.only) ? sp.only[0] : sp.only) ?? 'all';
  const rows = recentAudit(250, only === 'all' ? '' : only);

  return (
    <>
      <div className="page-head">
        <h2 className="page-h">Audit log</h2>
        <p className="page-sub">Append-only record of every action — who viewed, created, shared or rotated each credential.</p>
      </div>

      <div className="toolbar">
        <div className="seg">
          {FILTERS.map((f) => (
            <Link key={f} className={only === f ? 'on' : ''} href={f === 'all' ? '/audit' : `/audit?only=${f}`}>
              {f[0].toUpperCase() + f.slice(1)}
            </Link>
          ))}
        </div>
        <div className="grow" />
        <span className="chip">{rows.length} entries</span>
      </div>

      <div className="card">
        <Resizable>
          <table className="rt">
            <thead>
              <tr>
                <th style={{ width: 170 }}>Time</th>
                <th style={{ width: 170 }}>Actor</th>
                <th style={{ width: 120 }}>Action</th>
                <th>Credential</th>
                <th>Detail</th>
                <th style={{ width: 130 }}>IP</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td title={fmtDateTime(r.at)}>{fmtDateTime(r.at)}<span className="faint"> · {ago(r.at)}</span></td>
                  <td><div className="row"><span className="av" style={{ width: 24, height: 24, fontSize: 9 }}>{initialsOf(r.actor)}</span>{r.actor}</div></td>
                  <td><span className={`pill ${actionTone[r.action] ?? 'muted'}`}>{r.action}</span></td>
                  <td>{r.entry_title || '—'}</td>
                  <td className="muted">{r.detail}</td>
                  <td className="mono faint">{r.ip || '—'}</td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={6}><div className="empty"><span className="i"><Icon name="clock" size={20} /></span>No matching activity.</div></td></tr>}
            </tbody>
          </table>
        </Resizable>
      </div>
    </>
  );
}
