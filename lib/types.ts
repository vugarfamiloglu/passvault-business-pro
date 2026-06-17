export interface Employee {
  id: string;
  name: string;
  email: string;
  team: string;
  role: string; // admin | member
  created_at: number;
}

export interface VaultEntry {
  id: string;
  title: string;
  username: string;
  url: string;
  category: string;
  notes: string;
  secret_cipher: string;
  secret_fp: string;
  strength: number; // 0–100
  owner_id: string;
  created_at: number;
  updated_at: number;
  rotated_at: number;
}

export interface ShareGrant {
  id: string;
  entry_id: string;
  employee_id: string;
  can_reveal: number; // 0 | 1
  created_at: number;
}

export interface AuditEntry {
  id: number;
  actor: string;
  action: string; // reveal | view | create | update | delete | share | generate | login | logout
  entry_id: string;
  entry_title: string;
  detail: string;
  ip: string;
  at: number;
}

export interface Alert {
  id: number;
  level: string; // warning | critical
  type: string; // weak | reused | stale
  message: string;
  entry_id: string;
  acked: number; // 0 | 1
  at: number;
}

export const CATEGORIES = [
  'Infrastructure',
  'SaaS',
  'Database',
  'Finance',
  'Email',
  'Social',
  'General',
] as const;

export function strengthLabel(score: number): string {
  if (score >= 80) return 'Excellent';
  if (score >= 60) return 'Strong';
  if (score >= 40) return 'Fair';
  return 'Weak';
}
