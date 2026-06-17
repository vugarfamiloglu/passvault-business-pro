import 'server-only';
import { randomUUID } from 'node:crypto';
import { db } from './db';
import { encrypt, fingerprint, decrypt } from './vault';
import { scoreStrength } from './passwords';
import { logAudit } from './audit';
import { syncAlerts } from './alerts';
import { getEmployee } from './employees';
import type { VaultEntry, ShareGrant } from './types';

export interface EntryInput {
  title: string;
  username: string;
  url: string;
  category: string;
  notes: string;
  ownerId: string;
}

const newId = () => randomUUID().replace(/-/g, '');

export function listEntries(q?: string, category?: string): VaultEntry[] {
  const clauses: string[] = [];
  const args: unknown[] = [];
  if (category && category !== 'All') {
    clauses.push('category=?');
    args.push(category);
  }
  if (q && q.trim()) {
    clauses.push('(lower(title) LIKE ? OR lower(username) LIKE ? OR lower(url) LIKE ?)');
    const t = `%${q.trim().toLowerCase()}%`;
    args.push(t, t, t);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  return db().prepare(`SELECT * FROM entries ${where} ORDER BY title`).all(...args) as VaultEntry[];
}

export function getEntry(id: string): VaultEntry | undefined {
  return db().prepare('SELECT * FROM entries WHERE id=?').get(id) as VaultEntry | undefined;
}

export function listCategories(): string[] {
  const rows = db().prepare('SELECT DISTINCT category FROM entries ORDER BY category').all() as { category: string }[];
  return rows.map((r) => r.category);
}

function applySecret(row: { secret_cipher: string; secret_fp: string; strength: number }, secret: string) {
  row.secret_cipher = encrypt(secret);
  row.secret_fp = fingerprint(secret);
  row.strength = scoreStrength(secret);
}

export function createEntry(input: EntryInput, secret: string, actor: string, ip: string): VaultEntry {
  const now = Date.now();
  const row = { secret_cipher: '', secret_fp: '', strength: 0 };
  applySecret(row, secret);
  const entry: VaultEntry = {
    id: newId(),
    title: input.title,
    username: input.username,
    url: input.url,
    category: input.category || 'General',
    notes: input.notes,
    secret_cipher: row.secret_cipher,
    secret_fp: row.secret_fp,
    strength: row.strength,
    owner_id: input.ownerId,
    created_at: now,
    updated_at: now,
    rotated_at: now,
  };
  db()
    .prepare(
      `INSERT INTO entries(id,title,username,url,category,notes,secret_cipher,secret_fp,strength,owner_id,created_at,updated_at,rotated_at)
       VALUES(@id,@title,@username,@url,@category,@notes,@secret_cipher,@secret_fp,@strength,@owner_id,@created_at,@updated_at,@rotated_at)`,
    )
    .run(entry);
  logAudit(actor, 'create', { entryId: entry.id, title: entry.title, detail: `entry created (${entry.category})`, ip });
  syncAlerts();
  return entry;
}

export function updateEntry(id: string, input: EntryInput, newSecret: string | null, actor: string, ip: string): boolean {
  const e = getEntry(id);
  if (!e) return false;
  const now = Date.now();
  const patch = { secret_cipher: e.secret_cipher, secret_fp: e.secret_fp, strength: e.strength };
  let rotated = e.rotated_at;
  if (newSecret) {
    applySecret(patch, newSecret);
    rotated = now;
  }
  db()
    .prepare(
      `UPDATE entries SET title=?,username=?,url=?,category=?,notes=?,owner_id=?,
       secret_cipher=?,secret_fp=?,strength=?,updated_at=?,rotated_at=? WHERE id=?`,
    )
    .run(
      input.title, input.username, input.url, input.category || 'General', input.notes, input.ownerId,
      patch.secret_cipher, patch.secret_fp, patch.strength, now, rotated, id,
    );
  logAudit(actor, 'update', { entryId: id, title: input.title, detail: newSecret ? 'password rotated' : 'metadata updated', ip });
  syncAlerts();
  return true;
}

export function deleteEntry(id: string, actor: string, ip: string): boolean {
  const e = getEntry(id);
  if (!e) return false;
  db().prepare('DELETE FROM shares WHERE entry_id=?').run(id);
  db().prepare('DELETE FROM entries WHERE id=?').run(id);
  logAudit(actor, 'delete', { entryId: id, title: e.title, detail: 'entry deleted', ip });
  syncAlerts();
  return true;
}

/** Decrypts a stored secret and records the access in the audit trail. */
export function revealSecret(id: string, actor: string, ip: string): string | null {
  const e = getEntry(id);
  if (!e) return null;
  logAudit(actor, 'reveal', { entryId: id, title: e.title, detail: 'secret decrypted and shown', ip });
  return decrypt(e.secret_cipher);
}

// ---- sharing ----
export function sharesFor(entryId: string): ShareGrant[] {
  return db().prepare('SELECT * FROM shares WHERE entry_id=?').all(entryId) as ShareGrant[];
}

export function allShares(): ShareGrant[] {
  return db().prepare('SELECT * FROM shares').all() as ShareGrant[];
}

export function shareCountMap(): Map<string, number> {
  const rows = db().prepare('SELECT entry_id, COUNT(*) c FROM shares GROUP BY entry_id').all() as { entry_id: string; c: number }[];
  return new Map(rows.map((r) => [r.entry_id, r.c]));
}

export function shareEntry(entryId: string, employeeId: string, canReveal: boolean, actor: string, ip: string) {
  const existing = db().prepare('SELECT id FROM shares WHERE entry_id=? AND employee_id=?').get(entryId, employeeId) as { id: string } | undefined;
  if (existing) {
    db().prepare('UPDATE shares SET can_reveal=? WHERE id=?').run(canReveal ? 1 : 0, existing.id);
  } else {
    db()
      .prepare('INSERT INTO shares(id,entry_id,employee_id,can_reveal,created_at) VALUES(?,?,?,?,?)')
      .run(newId(), entryId, employeeId, canReveal ? 1 : 0, Date.now());
  }
  const e = getEntry(entryId);
  const emp = getEmployee(employeeId);
  logAudit(actor, 'share', { entryId, title: e?.title ?? '', detail: `shared with ${emp?.name ?? employeeId}`, ip });
}

export function unshare(grantId: string, actor: string, ip: string) {
  const g = db().prepare('SELECT * FROM shares WHERE id=?').get(grantId) as ShareGrant | undefined;
  if (!g) return;
  const e = getEntry(g.entry_id);
  db().prepare('DELETE FROM shares WHERE id=?').run(grantId);
  logAudit(actor, 'share', { entryId: g.entry_id, title: e?.title ?? '', detail: 'share revoked', ip });
}
