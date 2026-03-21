import Link from 'next/link';
import { requireDemoSession } from '@/lib/server/demo-auth';

const adminLinks = [
  ['Vue studio', '/admin'],
  ['Clients', '/admin/clients'],
  ['Site engine', '/admin/site-engine'],
] as const;

export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await requireDemoSession(['super_admin', 'admin_ops'], '/admin');

  return (
    <main className="layout-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">LB</span>
          <span className="brand-copy">
            Admin Studio
            <br />
            <small>Production & déploiement</small>
          </span>
        </div>

        <div className="mobile-nav">
          <div className="eyebrow">Accès rapide</div>
          <div className="mobile-nav-links" style={{ marginTop: 10 }}>
            {adminLinks.map(([label, href]) => (
              <Link key={href} href={href}>
                {label}
              </Link>
            ))}
          </div>
        </div>

        <div className="sidebar-section">
          <h4>Navigation</h4>
          <nav className="nav-links" style={{ display: 'grid' }}>
            {adminLinks.map(([label, href]) => (
              <Link key={href} href={href} className="nav-link">
                <span>{label}</span>
                <span>›</span>
              </Link>
            ))}
          </nav>
        </div>

        <div className="sidebar-card">
          <div className="eyebrow" style={{ color: 'rgba(248,250,252,0.65)' }}>
            Focus MVP
          </div>
          <h3 style={{ marginTop: 8 }}>Comprendre un client en moins de 60 secondes</h3>
          <p style={{ color: 'rgba(248,250,252,0.78)' }}>
            Complétude, assets manquants, preview et statut de publication doivent rester visibles d&apos;un coup d&apos;œil.
          </p>
        </div>
      </aside>
      <section className="main-content">{children}</section>
    </main>
  );
}
