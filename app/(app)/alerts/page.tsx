import { allAlerts, openAlertCount } from '@/lib/alerts';
import { ackAlertAction, ackAllAction } from '@/app/actions';
import { ago } from '@/lib/format';
import { Icon } from '@/components/Icon';

const typeLabel: Record<string, string> = { weak: 'Weak password', reused: 'Reused password', stale: 'Stale password' };

export default function AlertsPage() {
  const alerts = allAlerts(120);
  const open = openAlertCount();

  return (
    <>
      <div className="page-head">
        <h2 className="page-h">Security alerts</h2>
        <p className="page-sub">Weak, reused and stale credentials detected across the vault.</p>
      </div>

      <div className="toolbar">
        <span className="chip">{open} open</span>
        <div className="grow" />
        {open > 0 && (
          <form action={ackAllAction}>
            <button className="btn" type="submit"><Icon name="check" size={15} />Acknowledge all</button>
          </form>
        )}
      </div>

      <div className="card pad">
        {alerts.length === 0 ? (
          <div className="empty"><span className="i"><Icon name="shield" size={22} /></span>All clear — no weak or reused passwords.</div>
        ) : (
          alerts.map((a) => (
            <div key={a.id} className={`alert-row ${a.acked ? '' : 'open'} ${a.level}`}>
              <div className={`alert-ico ${a.level === 'critical' ? 'critical' : 'warning'}`}>
                <Icon name={a.level === 'critical' ? 'alert' : 'bell'} size={16} />
              </div>
              <div className="grow">
                <div className="spread">
                  <b>{typeLabel[a.type] ?? a.type}</b>
                  <span className="faint mono" style={{ fontSize: 11 }}>{ago(a.at)}</span>
                </div>
                <div className="muted">{a.message}</div>
              </div>
              <div style={{ alignSelf: 'center' }}>
                {a.acked ? (
                  <span className="pill strong"><span className="dot" />Acked</span>
                ) : (
                  <form action={ackAlertAction}>
                    <input type="hidden" name="id" value={a.id} />
                    <button className="btn sm" type="submit"><Icon name="check" size={13} />Ack</button>
                  </form>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </>
  );
}
