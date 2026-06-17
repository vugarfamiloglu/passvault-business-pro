import 'server-only';
import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { config } from './config';

const COOKIE = 'pv_session';
const TTL_MS = 1000 * 60 * 60 * 12; // 12h

function hashPasscode(p: string): Buffer {
  return crypto.scryptSync(p, config.secret, 32);
}

export function verifyPasscode(input: string): boolean {
  if (!input) return false;
  return crypto.timingSafeEqual(hashPasscode(input), hashPasscode(config.passcode));
}

function sign(value: string): string {
  const mac = crypto.createHmac('sha256', config.secret).update(value).digest('base64url');
  return `${value}.${mac}`;
}

function verifyToken(token: string): boolean {
  const i = token.lastIndexOf('.');
  if (i < 0) return false;
  const value = token.slice(0, i);
  const mac = token.slice(i + 1);
  const expected = crypto.createHmac('sha256', config.secret).update(value).digest('base64url');
  if (mac.length !== expected.length) return false;
  if (!crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(expected))) return false;
  const exp = Number(value.split(':')[1] || 0);
  return exp > Date.now();
}

export async function issueSession() {
  const token = sign(`auth:${Date.now() + TTL_MS}`);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: 'lax', path: '/', maxAge: TTL_MS / 1000,
  });
}

export async function clearSession() {
  (await cookies()).delete(COOKIE);
}

export async function isAuthed(): Promise<boolean> {
  const token = (await cookies()).get(COOKIE)?.value;
  return !!token && verifyToken(token);
}

export async function requireAuth() {
  if (!(await isAuthed())) redirect('/login');
}
