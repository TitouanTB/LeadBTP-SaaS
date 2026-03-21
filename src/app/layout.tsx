import type { Metadata } from 'next';
import Link from 'next/link';
import { signOutAction } from '@/app/actions';
import { readDemoSession } from '@/lib/server/demo-auth';
import './globals.css';

export const metadata: Metadata = {
  title: 'LeadBTP',
  description: 'Système premium pour capter, convertir et piloter les leads artisans BTP.',
};

const links = [
  { href: '/', label: 'Accueil' },
  { href: '/admin', label: 'Admin studio' },
  { href: '/app', label: 'App artisan' },
];

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const session = await readDemoSession();

  return (
    <html lang="fr">
      <body>
        <header className="topbar">
          <div className="shell topbar-inner">
            <Link href="/" className="brand" aria-label="LeadBTP accueil">
              <span className="brand-mark">LB</span>
              <span className="brand-copy">
                LeadBTP
                <br />
                <small>Acquisition, conversion, pilotage</small>
              </span>
            </Link>

            <nav className="nav-links" aria-label="Navigation principale">
              {links.map((link) => (
                <Link key={link.href} href={link.href} className="nav-link">
                  {link.label}
                </Link>
              ))}
            </nav>

            <div className="nav-links" aria-label="Session démo">
              {session.isAuthenticated ? (
                <>
                  <span className="status info">{session.label}</span>
                  <form action={signOutAction}>
                    <button type="submit" className="button-ghost">Se déconnecter</button>
                  </form>
                </>
              ) : (
                <Link href="/login" className="button-secondary">
                  Connexion démo
                </Link>
              )}
            </div>
          </div>
        </header>
        {children}
      </body>
    </html>
  );
}
