import Link from 'next/link';
import { listEntries, getEntry, sharesFor, shareCountMap } from '@/lib/entries';
import { listEmployees, employeeMap } from '@/lib/employees';
import { CATEGORIES } from '@/lib/types';
import { fmtDateTime } from '@/lib/format';
import { deleteEntryAction, shareAction, unshareAction } from '@/app/actions';
import { Icon } from '@/components/Icon';
import { RevealField } from '@/components/RevealField';
import { EntryForm } from '@/components/EntryForm';
import { StrengthMeter } from '@/components/StrengthMeter';
import { DangerForm } from '@/components/DangerForm';
import { CopyText } from '@/components/CopyText';

type SP = { [k: string]: string | string[] | undefined };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';

export default async function VaultPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const q = one(sp.q);
  const category = one(sp.category) || 'All';
  const id = one(sp.id);
  const isNew = one(sp.new) === '1';
  const isEdit = one(sp.edit) === '1';

  const entries = listEntries(q, category);
  const employees = listEmployees();
  const empMap = employeeMap();
  const counts = shareCountMap();
  const selected = id ? getEntry(id) : undefined;

  const base = (extra: Record<string, string>) => {
    const p = new URLSearchParams();
    if (q) p.set('q', q);
    if (category !== 'All') p.set('category', category);
    for (const [k, v] of Object.entries(extra)) if (v) p.set(k, v);
    const s = p.toString();
    return `/vault${s ? `?${s}` : ''}`;
  };

  return (
    <>
      <div className="page-head spread wrap">
        <div>
          <h2 className="page-h">Vault</h2>
          <p className="page-sub">{entries.length} encrypted credentials. Click an entry to reveal, share or rotate it.</p>
        </div>
        <Link className="btn key" href="/vault?new=1"><Icon name="plus" size={15} />New credential</Link>
      </div>

      <div className="toolbar">
        <form className="grow" style={{ maxWidth: 360 }}>
          <div className="pw-wrap">
            <input className="input" name="q" defaultValue={q} placeholder="Search title, username or URL…" />
            {category !== 'All' && <input type="hidden" name="category" value={category} />}
          </div>
        </form>
        <div className="seg">
          <Link className={category === 'All' ? 'on' : ''} href={base({ category: '' })}>All</Link>
          {CATEGORIES.map((c) => (
            <Link key={c} className={category === c ? 'on' : ''} href={base({ category: c })}>{c}</Link>
          ))}
        </div>
      </div>

      <div className="vault">
        <div className="card entry-list">
          {entries.map((e) => (
            <Link key={e.id} href={base({ id: e.id })} className={`entry-row${e.id === id && !isNew ? ' on' : ''}`}>
              <span className="entry-ico">{e.title[0]?.toUpperCase() ?? '•'}</span>
              <div className="entry-meta grow">
                <b>{e.title}</b>
                <small>{e.username || e.url || e.category}</small>
              </div>
              <StrengthMeter score={e.strength} compact />
              {counts.get(e.id) ? <span className="pill shared"><Icon name="share" size={12} />{counts.get(e.id)}</span> : null}
            </Link>
          ))}
          {entries.length === 0 && <div className="empty"><span className="i"><Icon name="vault" size={20} /></span>No credentials match.</div>}
        </div>

        <div className="card pad">
          {isNew ? (
            <>
              <div className="card-title" style={{ marginBottom: 16 }}>New credential</div>
              <EntryForm employees={employees} />
            </>
          ) : selected && isEdit ? (
            <>
              <div className="spread" style={{ marginBottom: 16 }}>
                <div className="card-title">Edit credential</div>
                <Link className="btn ghost sm" href={base({ id: selected.id })}>Cancel</Link>
              </div>
              <EntryForm entry={selected} employees={employees} />
            </>
          ) : selected ? (
            <Detail entry={selected} ownerName={empMap.get(selected.owner_id)?.name} editHref={base({ id: selected.id, edit: '1' })} employees={employees} empMap={empMap} />
          ) : (
            <div className="empty"><span className="i"><Icon name="key" size={22} /></span>Select a credential to view its details, or add a new one.</div>
          )}
        </div>
      </div>
    </>
  );
}

function Detail({
  entry, ownerName, editHref, employees, empMap,
}: {
  entry: import('@/lib/types').VaultEntry;
  ownerName?: string;
  editHref: string;
  employees: import('@/lib/types').Employee[];
  empMap: Map<string, import('@/lib/types').Employee>;
}) {
  const shares = sharesFor(entry.id);
  const sharedIds = new Set(shares.map((s) => s.employee_id));
  const available = employees.filter((e) => !sharedIds.has(e.id));

  return (
    <>
      <div className="spread" style={{ marginBottom: 14 }}>
        <div>
          <div className="serif" style={{ fontSize: 24 }}>{entry.title}</div>
          <div className="row" style={{ gap: 8, marginTop: 6 }}>
            <span className="cat">{entry.category}</span>
            <StrengthMeter score={entry.strength} />
          </div>
        </div>
        <div className="row">
          <Link className="btn sm" href={editHref}><Icon name="edit" size={14} />Edit</Link>
          <DangerForm action={deleteEntryAction} confirm={{ title: 'Delete this credential?', body: `“${entry.title}” and all its shares will be permanently removed.`, ok: 'Delete' }}>
            <input type="hidden" name="id" value={entry.id} />
            <button className="btn danger sm" type="submit"><Icon name="trash" size={14} /></button>
          </DangerForm>
        </div>
      </div>

      <div className="field"><label>Password <span className="faint">— revealing is audited</span></label><RevealField entryId={entry.id} /></div>

      <div style={{ marginTop: 4 }}>
        {entry.username && (
          <div className="kv"><span className="lbl">Username</span><span className="row"><span className="mono">{entry.username}</span><CopyText value={entry.username} label="" className="btn ghost sm" /></span></div>
        )}
        {entry.url && <div className="kv"><span className="lbl">URL</span><a className="mono" href={entry.url.startsWith('http') ? entry.url : `https://${entry.url}`} target="_blank" rel="noreferrer">{entry.url}</a></div>}
        <div className="kv"><span className="lbl">Owner</span><span>{ownerName ?? 'Unassigned'}</span></div>
        <div className="kv"><span className="lbl">Last rotated</span><span className="mono">{fmtDateTime(entry.rotated_at)}</span></div>
        {entry.notes && <div className="kv"><span className="lbl">Notes</span><span className="muted">{entry.notes}</span></div>}
      </div>

      <div className="rule" />
      <div className="card-title" style={{ marginBottom: 10 }}>Shared with</div>
      {shares.length === 0 && <p className="muted" style={{ marginTop: 0 }}>Not shared with anyone yet.</p>}
      {shares.map((s) => (
        <div className="kv" key={s.id}>
          <span className="row"><span className="av">{(empMap.get(s.employee_id)?.name ?? '?').split(' ').map((p) => p[0]).slice(0, 2).join('')}</span>{empMap.get(s.employee_id)?.name ?? 'Unknown'}</span>
          <span className="row">
            <span className={`pill ${s.can_reveal ? 'shared' : 'muted'}`}>{s.can_reveal ? 'Can reveal' : 'Metadata only'}</span>
            <DangerForm action={unshareAction} confirm={{ title: 'Revoke access?', body: `Remove ${empMap.get(s.employee_id)?.name ?? 'this teammate'}'s access to “${entry.title}”?`, ok: 'Revoke' }}>
              <input type="hidden" name="grantId" value={s.id} />
              <input type="hidden" name="entryId" value={entry.id} />
              <button className="btn ghost sm" type="submit"><Icon name="x" size={13} /></button>
            </DangerForm>
          </span>
        </div>
      ))}

      {available.length > 0 && (
        <form action={shareAction} className="row wrap" style={{ marginTop: 14, gap: 10 }}>
          <input type="hidden" name="entryId" value={entry.id} />
          <select className="select grow" name="employeeId" defaultValue="" style={{ minWidth: 160 }}>
            {available.map((e) => <option key={e.id} value={e.id}>{e.name} · {e.team}</option>)}
          </select>
          <label className="switch"><input type="checkbox" name="canReveal" defaultChecked /> Can reveal</label>
          <button className="btn key sm" type="submit"><Icon name="share" size={14} />Share</button>
        </form>
      )}
    </>
  );
}
