import Link from 'next/link';
import { ReactNode } from 'react';

function statusClass(status: string) {
  const normalized = status.toLowerCase();
  if (normalized.includes('fort') || normalized.includes('prêt') || normalized.includes('signé') || normalized.includes('complet')) {
    return 'success';
  }
  if (normalized.includes('action') || normalized.includes('urgent') || normalized.includes('renforcer') || normalized.includes('perdu')) {
    return 'warning';
  }
  return 'info';
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="section-heading">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h2 className="section-title">{title}</h2>
      </div>
      <div>
        <p className="page-subtitle">{description}</p>
        {action ? <div style={{ marginTop: 12 }}>{action}</div> : null}
      </div>
    </div>
  );
}

export function MetricCard({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <article className="metric-card">
      <div className="eyebrow">{label}</div>
      <div className="metric-number">{value}</div>
      <p>{hint}</p>
    </article>
  );
}

export function FeatureCard({ title, description, children }: { title: string; description: string; children?: ReactNode }) {
  return (
    <article className="feature-card">
      <h3>{title}</h3>
      <p>{description}</p>
      {children}
    </article>
  );
}

export function ActionLink({ href, label, variant = 'primary' }: { href: string; label: string; variant?: 'primary' | 'secondary' | 'ghost' }) {
  const className = variant === 'secondary' ? 'button-secondary' : variant === 'ghost' ? 'button-ghost' : 'button';
  return (
    <Link href={href} className={className}>
      {label}
    </Link>
  );
}

export function StatusPill({ label }: { label: string }) {
  return <span className={`status ${statusClass(label)}`}>{label}</span>;
}

export function InfoList({ items }: { items: readonly string[] }) {
  return (
    <ul className="detail-list">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

export function EmptyState({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <article className="empty-state">
      <div className="eyebrow">{eyebrow}</div>
      <h3>{title}</h3>
      <p>{description}</p>
      {action ? <div className="cta-row" style={{ marginTop: 14 }}>{action}</div> : null}
    </article>
  );
}

export function JourneyStep({
  title,
  description,
  status,
}: {
  title: string;
  description: string;
  status?: string;
}) {
  return (
    <article className="journey-step">
      <div className="split" style={{ alignItems: 'flex-start' }}>
        <div>
          <h3>{title}</h3>
          <p>{description}</p>
        </div>
        {status ? <StatusPill label={status} /> : null}
      </div>
    </article>
  );
}

export function DataStateNotice({
  title,
  description,
  tone = 'info',
}: {
  title: string;
  description: string;
  tone?: 'info' | 'warning' | 'success';
}) {
  const toneClass = tone === 'warning' ? 'warning-soft' : tone === 'success' ? 'success-soft' : '';

  return (
    <article className={`alert-card ${toneClass}`.trim()}>
      <div className="split" style={{ gap: 12 }}>
        <div>
          <div className="eyebrow">État des données</div>
          <h3>{title}</h3>
          <p style={{ marginBottom: 0 }}>{description}</p>
        </div>
        <StatusPill label={tone === 'warning' ? 'Mode démo balisé' : tone === 'success' ? 'Données réelles' : 'Preview balisée'} />
      </div>
    </article>
  );
}

export function ClientScopeLinks({
  clients,
  basePath,
  activeSlug,
}: {
  clients: Array<{ id: string; name: string; slug: string }>;
  basePath: string;
  activeSlug?: string | null;
}) {
  if (clients.length === 0) return null;

  return (
    <div className="tag-cloud" style={{ marginTop: 12 }}>
      {clients.map((client) => (
        <Link
          key={client.id}
          href={`${basePath}?client=${encodeURIComponent(client.slug)}`}
          className={activeSlug === client.slug ? 'button-secondary' : 'tag'}
        >
          {client.name}
        </Link>
      ))}
    </div>
  );
}
