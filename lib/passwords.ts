// Isomorphic: runs on both server and client (uses Web Crypto, available in Node 19+).
import { strengthLabel } from './types';

export interface GenOptions {
  length: number;
  upper: boolean;
  lower: boolean;
  digits: boolean;
  symbols: boolean;
  avoidAmbiguous: boolean;
}

export const DEFAULT_GEN: GenOptions = {
  length: 20,
  upper: true,
  lower: true,
  digits: true,
  symbols: true,
  avoidAmbiguous: true,
};

const UPPER_CLEAR = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const UPPER_ALL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOWER_CLEAR = 'abcdefghijkmnopqrstuvwxyz';
const LOWER_ALL = 'abcdefghijklmnopqrstuvwxyz';
const DIGITS_CLEAR = '23456789';
const DIGITS_ALL = '0123456789';
const SYMBOLS = '!@#$%^&*()-_=+[]{};:,.?';

/** Unbiased random integer in [0, max) via rejection sampling on Web Crypto. */
function randInt(max: number): number {
  const arr = new Uint32Array(1);
  const limit = Math.floor(0xffffffff / max) * max;
  let x: number;
  do {
    crypto.getRandomValues(arr);
    x = arr[0];
  } while (x >= limit);
  return x % max;
}

export function generatePassword(o: GenOptions): string {
  const sets: string[] = [];
  if (o.upper) sets.push(o.avoidAmbiguous ? UPPER_CLEAR : UPPER_ALL);
  if (o.lower) sets.push(o.avoidAmbiguous ? LOWER_CLEAR : LOWER_ALL);
  if (o.digits) sets.push(o.avoidAmbiguous ? DIGITS_CLEAR : DIGITS_ALL);
  if (o.symbols) sets.push(SYMBOLS);
  if (sets.length === 0) sets.push(LOWER_ALL);

  const pool = sets.join('');
  const len = Math.min(128, Math.max(6, o.length));
  const chars: string[] = [];

  for (let i = 0; i < sets.length && i < len; i++) chars.push(sets[i][randInt(sets[i].length)]);
  for (let i = sets.length; i < len; i++) chars.push(pool[randInt(pool.length)]);

  for (let i = len - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

const COMMON = [
  'password', 'passw0rd', '123456', '12345678', 'qwerty', 'admin', 'welcome',
  'letmein', 'iloveyou', 'monkey', 'dragon', 'abc123', '111111', 'secret',
];

export function entropyBits(pw: string): number {
  if (!pw) return 0;
  let pool = 0;
  if (/[a-z]/.test(pw)) pool += 26;
  if (/[A-Z]/.test(pw)) pool += 26;
  if (/[0-9]/.test(pw)) pool += 10;
  if (/[^a-zA-Z0-9]/.test(pw)) pool += 32;
  return pw.length * Math.log2(Math.max(pool, 1));
}

function isSequential(s: string): boolean {
  if (s.length < 4) return false;
  let runs = 0;
  for (let i = 2; i < s.length; i++) {
    if (s.charCodeAt(i) - s.charCodeAt(i - 1) === 1 && s.charCodeAt(i - 1) - s.charCodeAt(i - 2) === 1) runs++;
  }
  return runs >= s.length - 3;
}

/** 0–100 strength score: ~1 point per bit of entropy, capped, with pattern penalties. */
export function scoreStrength(pw: string): number {
  if (!pw) return 0;
  let score = Math.min(100, entropyBits(pw));
  const lower = pw.toLowerCase();
  if (COMMON.some((c) => lower.includes(c))) score = Math.min(score, 20);
  if (pw.length < 8) score = Math.min(score, 35);
  if (new Set(pw).size <= 3) score = Math.min(score, 30);
  if (isSequential(lower)) score = Math.min(score, 40);
  return Math.round(Math.max(0, Math.min(100, score)));
}

export { strengthLabel };
