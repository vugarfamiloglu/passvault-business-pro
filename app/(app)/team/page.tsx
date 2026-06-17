import { listEmployees } from '@/lib/employees';
import { listEntries, allShares } from '@/lib/entries';
import { initialsOf } from '@/lib/format';
import { Icon } from '@/components/Icon';
import { Resizable } from '@/components/Resizable';

export default function TeamPage() {
  const employees = listEmployees();
  const entries = listEntries();
  const shares = allShares();

  const owned = new Map<string, number>();
  for (const e of entries) owned.set(e.owner_id, (owned.get(e.owner_id) ?? 0) + 1);
  const sharedTo = new Map<string, number>();
  for (const s of shares) sharedTo.set(s.employee_id, (sharedTo.get(s.employee_id) ?? 0) + 1);

  return (
    <>
      <div className="page-head">
        <h2 className="page-h">Team</h2>
        <p className="page-sub">{employees.length} employees with access to the company vault.</p>
      </div>

      <div className="card">
        <Resizable>
          <table className="rt">
            <thead>
              <tr>
                <th>Employee</th>
                <th style={{ width: 150 }}>Team</th>
                <th style={{ width: 110 }}>Role</th>
                <th style={{ width: 100 }}>Owns</th>
                <th style={{ width: 120 }}>Shared to</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((e) => (
                <tr key={e.id}>
                  <td>
                    <div className="row">
                      <span className="av">{initialsOf(e.name)}</span>
                      <div><b>{e.name}</b><div className="faint" style={{ fontSize: 11 }}>{e.email}</div></div>
                    </div>
                  </td>
                  <td><span className="chip">{e.team}</span></td>
                  <td>{e.role === 'admin' ? <span className="pill shared"><Icon name="key" size={12} />Admin</span> : <span className="cat">Member</span>}</td>
                  <td className="mono">{owned.get(e.id) ?? 0}</td>
                  <td className="mono">{sharedTo.get(e.id) ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Resizable>
      </div>
    </>
  );
}
