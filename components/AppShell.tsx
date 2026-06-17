'use client';

import { useEffect, useState, useTransition } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { Icon } from './Icon';
import { confirmDialog } from './ui';
import { logoutAction } from '@/app/actions';

const NAV = [
  { section: 'Vault' },
  { href: '/', label: 'Dashboard', icon: 'gauge' },
  { href: '/vault', label: 'Vault', icon: 'vault' },
  { href: '/generator', label: 'Generator', icon: 'wand' },
  { section: 'Team' },
  { href: '/shares', label: 'Shares', icon: 'share' },
  { href: '/team', label: 'Team', icon: 'users' },
  { section: 'Security' },
  { href: '/alerts', label: 'Alerts', icon: 'bell', badge: true },
  { href: '/audit', label: 'Audit log', icon: 'clock' },
  { href: '/settings', label: 'Settings', icon: 'gear' },
];

const TITLES: Record<string, [string, string]> = {
  '/': ['Overview', 'Dashboard'],
  '/vault': ['Credentials', 'Vault'],
  '/generator': ['Tools', 'Password generator'],
  '/shares': ['Team', 'Shared access'],
  '/team': ['Team', 'Employees'],
  '/alerts': ['Security', 'Alerts'],
  '/audit': ['Accountability', 'Audit log'],
  '/settings': ['System', 'Settings'],
};

export function AppShell({ children, openAlerts }: { children: React.ReactNode; openAlerts: number }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [, startTransition] = useTransition();

  useEffect(() => {
    setCollapsed(localStorage.getItem('pv-collapsed') === '1');
    setTheme((document.documentElement.getAttribute('data-theme') as 'light' | 'dark') || 'light');
  }, []);
  useEffect(() => setNavOpen(false), [pathname]);

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('pv-theme', next);
  }
  function toggleCollapse() {
    setCollapsed((c) => {
      localStorage.setItem('pv-collapsed', c ? '0' : '1');
      return !c;
    });
  }
  async function signOut() {
    const ok = await confirmDialog({
      title: 'Sign out of PassVault?',
      body: 'You will need the admin passcode to unlock the vault again.',
      ok: 'Sign out',
      cancel: 'Stay',
    });
    if (ok) startTransition(() => { logoutAction(); });
  }

  const active = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));
  const [crumb, title] = TITLES[pathname] ?? TITLES[Object.keys(TITLES).find((k) => k !== '/' && pathname.startsWith(k)) ?? '/'];

  return (
    <div className={`shell${collapsed ? ' collapsed' : ''}${navOpen ? ' nav-open' : ''}`} id="shell">
      <aside className="rail scroll">
        <div className="rail-head">
          <div className="mark"><Icon name="vault" size={20} /></div>
          <div className="word"><b>PassVault</b><small>Business&nbsp;PRO</small></div>
        </div>
        <nav className="nav scroll">
          {NAV.map((n, i) =>
            'section' in n ? (
              <div className="nav-sect" key={`s${i}`}>{n.section}</div>
            ) : (
              <Link key={n.href} href={n.href!} className={`nav-link${active(n.href!) ? ' on' : ''}`}>
                <Icon name={n.icon!} />
                <span>{n.label}</span>
                {n.badge && openAlerts > 0 && <span className="cnt">{openAlerts}</span>}
                <span className="tip">{n.label}</span>
              </Link>
            ),
          )}
        </nav>
        <div className="rail-foot">
          <button className="deadbolt" onClick={toggleCollapse} title={collapsed ? 'Expand' : 'Collapse'} aria-label="Toggle sidebar">
            <span className="lbl">{collapsed ? 'Locked' : 'Lock rail'}</span>
            <span className="bolt" />
          </button>
        </div>
      </aside>

      <header className="top">
        <button className="iconbtn menu-btn" onClick={() => setNavOpen((o) => !o)} aria-label="Menu"><Icon name="menu" /></button>
        <div className="top-titles">
          <span className="crumb">{crumb}</span>
          <h1>{title}</h1>
        </div>
        <div className="grow" />
        <button className="iconbtn" onClick={toggleTheme} title="Toggle theme" aria-label="Toggle theme">
          <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
        </button>
        <button className="iconbtn" onClick={signOut} title="Sign out" aria-label="Sign out"><Icon name="logout" /></button>
      </header>

      <main className="work scroll">{children}</main>
    </div>
  );
}
