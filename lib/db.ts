import 'server-only';
import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { config } from './config';
import { ensureSeeded } from './seed';

// Persist a single connection across Next.js HMR reloads in dev.
const globalForDb = globalThis as unknown as { _pvDb?: Database.Database };

function open(): Database.Database {
  fs.mkdirSync(config.dataDir, { recursive: true });
  const db = new Database(path.join(config.dataDir, 'passvault.db'));
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  migrate(db);
  // Seed synchronously on first open so every caller gets a populated DB
  // regardless of which server component reads it first (RSC render order).
  ensureSeeded(db);
  return db;
}

function migrate(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS employees (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL,
      team TEXT NOT NULL DEFAULT '', role TEXT NOT NULL DEFAULT 'member',
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS entries (
      id TEXT PRIMARY KEY, title TEXT NOT NULL, username TEXT NOT NULL DEFAULT '',
      url TEXT NOT NULL DEFAULT '', category TEXT NOT NULL DEFAULT 'General',
      notes TEXT NOT NULL DEFAULT '', secret_cipher TEXT NOT NULL,
      secret_fp TEXT NOT NULL DEFAULT '', strength INTEGER NOT NULL DEFAULT 0,
      owner_id TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL, rotated_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS shares (
      id TEXT PRIMARY KEY, entry_id TEXT NOT NULL, employee_id TEXT NOT NULL,
      can_reveal INTEGER NOT NULL DEFAULT 1, created_at INTEGER NOT NULL,
      UNIQUE(entry_id, employee_id)
    );
    CREATE TABLE IF NOT EXISTS audit (
      id INTEGER PRIMARY KEY AUTOINCREMENT, actor TEXT NOT NULL, action TEXT NOT NULL,
      entry_id TEXT NOT NULL DEFAULT '', entry_title TEXT NOT NULL DEFAULT '',
      detail TEXT NOT NULL DEFAULT '', ip TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS alerts (
      id INTEGER PRIMARY KEY AUTOINCREMENT, level TEXT NOT NULL, type TEXT NOT NULL,
      message TEXT NOT NULL, entry_id TEXT NOT NULL DEFAULT '',
      acked INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_audit_at ON audit(at DESC);
    CREATE INDEX IF NOT EXISTS idx_entries_cat ON entries(category);
  `);
}

export function db(): Database.Database {
  if (!globalForDb._pvDb) globalForDb._pvDb = open();
  return globalForDb._pvDb;
}
