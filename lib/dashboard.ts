import 'server-only';
import { db } from './db';
import { config } from './config';

export interface StrengthBucket { label: string; count: number; tone: string; }
export interface CategoryStat { name: string; count: number; }

export interface DashboardMetrics {
  totalEntries: number;
  sharedEntries: number;
  weakCount: number;
  staleCount: number;
  avgStrength: number;
  healthScore: number;
  employees: number;
  openAlerts: number;
  strengthBuckets: StrengthBucket[];
  categories: CategoryStat[];
}

export function dashboardMetrics(): DashboardMetrics {
  const d = db();
  const entries = d.prepare('SELECT strength,rotated_at,category FROM entries').all() as { strength: number; rotated_at: number; category: string }[];
  const total = entries.length;

  const sharedEntries = (d.prepare('SELECT COUNT(DISTINCT entry_id) c FROM shares').get() as { c: number }).c;
  const employees = (d.prepare('SELECT COUNT(*) c FROM employees').get() as { c: number }).c;
  const openAlerts = (d.prepare('SELECT COUNT(*) c FROM alerts WHERE acked=0').get() as { c: number }).c;

  const staleMs = config.staleDays * 86_400_000;
  let weak = 0, stale = 0, sum = 0;
  const buckets: Record<string, number> = { Weak: 0, Fair: 0, Strong: 0, Excellent: 0 };
  const cats = new Map<string, number>();
  for (const e of entries) {
    sum += e.strength;
    if (e.strength < config.weakThreshold) weak++;
    if (Date.now() - e.rotated_at > staleMs) stale++;
    if (e.strength >= 80) buckets.Excellent++;
    else if (e.strength >= 60) buckets.Strong++;
    else if (e.strength >= 40) buckets.Fair++;
    else buckets.Weak++;
    cats.set(e.category, (cats.get(e.category) ?? 0) + 1);
  }

  const avg = total ? Math.round(sum / total) : 0;
  // Vault health: average strength, penalised for weak share of the vault.
  const health = total ? Math.max(0, Math.round(avg - (weak / total) * 25)) : 0;

  return {
    totalEntries: total,
    sharedEntries,
    weakCount: weak,
    staleCount: stale,
    avgStrength: avg,
    healthScore: health,
    employees,
    openAlerts,
    strengthBuckets: [
      { label: 'Weak', count: buckets.Weak, tone: 'weak' },
      { label: 'Fair', count: buckets.Fair, tone: 'fair' },
      { label: 'Strong', count: buckets.Strong, tone: 'strong' },
      { label: 'Excellent', count: buckets.Excellent, tone: 'excellent' },
    ],
    categories: [...cats.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
  };
}
