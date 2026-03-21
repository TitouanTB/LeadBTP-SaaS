import Link from 'next/link';
import { requireDemoSession } from '@/lib/server/demo-auth';

const artisanLinks = [
  ['Accueil', '/app'],
  ['Leads', '/app/leads'],
  ['Inbox', '/app/inbox'],
  ['Pipeline', '/app/pipeline'],
] as const;

export default async function ArtisanLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await requireDemoSession(['client_owner', 'client_member'], '/app');

  return (
    <main className="layout-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">LB</span>
          <span className="brand-copy">
            App artisan
            <br />
            <small>Leads & réponses rapides</small>
          </span>
        </div>

        <div className="mobile-nav">
          <div className="eyebrow">Actions rapides</div>
          <div className="mobile-nav-links" style={{ marginTop: 10 }}>
            {artisanLinks.map(([label, href]) => (
              <Link key={href} href={href}>
                {label}
              </Link>
            ))}
          </div>
        </div>

        <div className="sidebar-section">
          <h4>Navigation</h4>
          <nav className="nav-links" style={{ display: 'grid' }}>
            {artisanLinks.map(([label, href]) => (
              <Link key={href} href={href} className="nav-link">
                <span>{label}</span>
                <span>›</span>
              </Link>
            ))}
          </nav>
        </div>

        <div className="sidebar-card">
          <div className="eyebrow" style={{ color: 'rgba(248,250,252,0.65)' }}>Règle UX</div>
          <h3 style={{ marginTop: 8 }}>Agir en moins de 10 secondes</h3>
          <p style={{ color: 'rgba(248,250,252,0.78)' }}>
            Les raccourcis appel, réponse et changement de statut restent prioritaires sur chaque écran utile.
          </p>
        </div>
      </aside>
      <section className="main-content">{children}</section>
    </main>
  );
}
