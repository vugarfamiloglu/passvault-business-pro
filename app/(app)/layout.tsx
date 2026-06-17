import { requireAuth } from '@/lib/auth';
import { openAlertCount } from '@/lib/alerts';
import { AppShell } from '@/components/AppShell';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireAuth();
  const openAlerts = openAlertCount(); // first db() access seeds the vault synchronously
  return <AppShell openAlerts={openAlerts}>{children}</AppShell>;
}
