import 'server-only';
import type BetterSqlite3 from 'better-sqlite3';
import { db } from './db';
import { config } from './config';
import type { Alert } from './types';

interface EntryRow {
  id: string;
  title: string;
  strength: number;
  secret_fp: string;
  rotated_at: number;
}

/** Recomputes weak/reused/stale signals and reconciles the alerts table. */
export function syncAlerts(database: BetterSqlite3.Database = db()) {
  const d = database;
  const entries = d.prepare('SELECT id,title,strength,secret_fp,rotated_at FROM entries').all() as EntryRow[];
  const existing = d.prepare('SELECT * FROM alerts').all() as Alert[];

  const fpCount = new Map<string, number>();
  for (const e of entries) if (e.secret_fp) fpCount.set(e.secret_fp, (fpCount.get(e.secret_fp) ?? 0) + 1);

  const staleMs = config.staleDays * 86_400_000;
  const desired: { type: string; level: string; entry_id: string; message: string }[] = [];
  for (const e of entries) {
    if (e.strength < config.weakThreshold)
      desired.push({ type: 'weak', level: e.strength < 30 ? 'critical' : 'warning', entry_id: e.id, message: `Weak password for "${e.title}" — strength ${e.strength}/100` });
    if ((fpCount.get(e.secret_fp) ?? 0) > 1)
      desired.push({ type: 'reused', level: 'warning', entry_id: e.id, message: `"${e.title}" reuses a password shared by another entry` });
    if (Date.now() - e.rotated_at > staleMs)
      desired.push({ type: 'stale', level: 'warning', entry_id: e.id, message: `"${e.title}" hasn't been rotated in over ${config.staleDays} days` });
  }

  const del = d.prepare('DELETE FROM alerts WHERE id=?');
  const ins = d.prepare('INSERT INTO alerts(level,type,message,entry_id,acked,at) VALUES(?,?,?,?,0,?)');
  d.transaction(() => {
    for (const a of existing)
      if (!desired.some((x) => x.type === a.type && x.entry_id === a.entry_id)) del.run(a.id);
    for (const x of desired)
      if (!existing.some((a) => a.type === x.type && a.entry_id === x.entry_id)) ins.run(x.level, x.type, x.message, x.entry_id, Date.now());
  })();
}

export function openAlerts(): Alert[] {
  return db().prepare('SELECT * FROM alerts WHERE acked=0 ORDER BY at DESC').all() as Alert[];
}

export function allAlerts(limit = 100): Alert[] {
  return db().prepare('SELECT * FROM alerts ORDER BY acked ASC, at DESC LIMIT ?').all(limit) as Alert[];
}

export function openAlertCount(): number {
  return (db().prepare('SELECT COUNT(*) c FROM alerts WHERE acked=0').get() as { c: number }).c;
}

export function ackAlert(id: number) {
  db().prepare('UPDATE alerts SET acked=1 WHERE id=?').run(id);
}

export function ackAllAlerts() {
  db().prepare('UPDATE alerts SET acked=1 WHERE acked=0').run();
}
