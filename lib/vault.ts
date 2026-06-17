import 'server-only';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { config } from './config';

let keyCache: Buffer | null = null;

/** 32-byte master key from VAULT_KEY, or generated to data/.vault-key on first boot. */
function key(): Buffer {
  if (keyCache) return keyCache;
  if (config.vaultKey) {
    const k = Buffer.from(config.vaultKey, 'base64');
    if (k.length !== 32) throw new Error('VAULT_KEY must decode to 32 bytes');
    return (keyCache = k);
  }
  fs.mkdirSync(config.dataDir, { recursive: true });
  const p = path.join(config.dataDir, '.vault-key');
  if (fs.existsSync(p)) {
    const k = Buffer.from(fs.readFileSync(p, 'utf8').trim(), 'base64');
    if (k.length === 32) return (keyCache = k);
  }
  const k = crypto.randomBytes(32);
  fs.writeFileSync(p, k.toString('base64'), { mode: 0o600 });
  return (keyCache = k);
}

/** Encrypts plaintext → base64 envelope of iv(12) | tag(16) | ciphertext. */
export function encrypt(plain: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const ct = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), ct]).toString('base64');
}

/** Decrypts a base64 envelope produced by {@link encrypt}. */
export function decrypt(blob: string): string {
  if (!blob) return '';
  const b = Buffer.from(blob, 'base64');
  const iv = b.subarray(0, 12);
  const tag = b.subarray(12, 28);
  const ct = b.subarray(28);
  const d = crypto.createDecipheriv('aes-256-gcm', key(), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(ct), d.final()]).toString('utf8');
}

/** Keyed deterministic fingerprint — reuse detection only, never reversible. */
export function fingerprint(plain: string): string {
  return crypto.createHmac('sha256', key()).update(plain).digest('hex');
}

export function mask(value: string): string {
  if (!value) return '—';
  if (value.length <= 6) return '•'.repeat(value.length);
  return value.slice(0, 2) + '•'.repeat(Math.min(8, value.length - 4)) + value.slice(-2);
}
