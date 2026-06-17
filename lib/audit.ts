import 'server-only';
import { db } from './db';
import type { AuditEntry } from './types';

export function logAudit(
  actor: string,
  action: string,
  opts: { entryId?: string; title?: string; detail?: string; ip?: string } = {},
) {
  db()
    .prepare('INSERT INTO audit(actor,action,entry_id,entry_title,detail,ip,at) VALUES(?,?,?,?,?,?,?)')
    .run(actor, action, opts.entryId ?? '', opts.title ?? '', opts.detail ?? '', opts.ip ?? '', Date.now());
}

export function recentAudit(limit = 200, action = ''): AuditEntry[] {
  return action
    ? (db().prepare('SELECT * FROM audit WHERE action=? ORDER BY at DESC LIMIT ?').all(action, limit) as AuditEntry[])
    : (db().prepare('SELECT * FROM audit ORDER BY at DESC LIMIT ?').all(limit) as AuditEntry[]);
}
