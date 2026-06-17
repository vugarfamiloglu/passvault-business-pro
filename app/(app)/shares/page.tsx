import Link from 'next/link';
import { listEntries, allShares } from '@/lib/entries';
import { employeeMap } from '@/lib/employees';
import { initialsOf } from '@/lib/format';
import { Icon } from '@/components/Icon';
import { Resizable } from '@/components/Resizable';

export default function SharesPage() {
  const shares = allShares();
  const entries = listEntries();
  const empMap = employeeMap();
  const byEntry = new Map<string, typeof shares>();
  for (const s of shares) {
    const arr = byEntry.get(s.entry_id) ?? [];
    arr.push(s);
    byEntry.set(s.entry_id, arr);
  }
  const shared = entries.filter((e) => byEntry.has(e.id));

  return (
    <>
      <div className="page-head">
        <h2 className="page-h">Shared access</h2>
        <p className="page-sub">{shared.length} credentials shared across the team, {shares.length} grants in total.</p>
      </div>

      <div className="card">
        {shared.length === 0 ? (
          <div className="empty"><span className="i"><Icon name="share" size={22} /></span>No credentials are shared yet.</div>
        ) : (
          <Resizable>
            <table className="rt">
              <thead>
                <tr>
                  <th style={{ width: '24%' }}>Credential</th>
                  <th style={{ width: 140 }}>Category</th>
                  <th>Shared with</th>
                  <th style={{ width: 90 }}>Grants</th>
                </tr>
              </thead>
              <tbody>
                {shared.map((e) => {
                  const list = byEntry.get(e.id)!;
                  return (
                    <tr key={e.id}>
                      <td><Link href={`/vault?id=${e.id}`}><b>{e.title}</b></Link></td>
                      <td><span className="cat">{e.category}</span></td>
                      <td>
                        <div className="row wrap" style={{ gap: 6 }}>
                          {list.map((s) => (
                            <span className="chip" key={s.id} title={s.can_reveal ? 'Can reveal' : 'Metadata only'}>
                              <span className="av" style={{ width: 20, height: 20, fontSize: 9 }}>{initialsOf(empMap.get(s.employee_id)?.name ?? '?')}</span>
                              {empMap.get(s.employee_id)?.name ?? 'Unknown'}
                              {!s.can_reveal && <Icon name="eyeOff" size={12} />}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="mono">{list.length}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Resizable>
        )}
      </div>
    </>
  );
}
