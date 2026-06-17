import type { Metadata } from 'next';
import './globals.css';
import { UIHost } from '@/components/ui';

export const metadata: Metadata = {
  title: 'PassVault Business PRO',
  description: 'Secure password manager for business teams — encrypted vault, team sharing, strong-password generation and audited access.',
};

const themeScript = `(function(){try{var t=localStorage.getItem('pv-theme')||(window.matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light');document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Spline+Sans+Mono:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        {children}
        <UIHost />
      </body>
    </html>
  );
}
