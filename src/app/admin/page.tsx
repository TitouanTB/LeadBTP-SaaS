import { ActionLink, DataStateNotice, EmptyState, MetricCard } from '@/components/ui';
import { getAdminData } from '@/lib/dashboard-data';

export const dynamic = 'force-dynamic';

const flowCards = [
  ['Intake', 'Ce qui manque pour produire vite', 'Complétude, preuves, blocages utiles.'],
  ['Preview', 'Ce qui est assez bon pour review', 'Version montrable sans surpromesse.'],
  ['Deploy', 'Ce qui bloque la mise en ligne', 'Domaine, publication, dernière activité.'],
] as const;

export default async function AdminPage() {
  const data = await getAdminData();
  const hasRealClients = Boolean(data?.clients && data.clients.length > 0);

  return (
    <>
      <header className="page-header">
        <div>
          <div className="eyebrow">Cockpit de production</div>
          <h1 className="page-title">Admin studio</h1>
          <p className="page-subtitle">
            Vue synthèse plus fluide pour comprendre vite où en est un dossier, ce qui manque, et si la preview est
            réellement montrable.
          </p>
        </div>
        <div className="cta-row">
          <span className="status info">Preview accessible en 1 clic</span>
          <span className="status success">Lecture client en moins de 60 sec</span>
        </div>
      </header>

      {hasRealClients ? (
        <DataStateNotice
          title="Cockpit branché sur des dossiers réels"
          description="Les métriques et la liste client viennent de la base. Si le dataset tombe, le studio montre le manque au lieu de rejouer un faux tableau de bord premium."
          tone="success"
        />
      ) : (
        <DataStateNotice
          title="Base vide ou non exploitable"
          description="Le cockpit ne masque plus l’absence de données par des chiffres flatteurs. Seed la démo ou crée un premier client montrable."
          tone="warning"
        />
      )}

      {data?.metrics?.length ? (
        <section className="metrics-grid">
          {data.metrics.map(([label, value, hint]) => (
            <MetricCard key={label} label={label} value={value} hint={hint} />
          ))}
        </section>
      ) : null}

      <section className="section-intro">
        <div className="eyebrow">Lecture studio</div>
        <h3>Le cockpit met d’abord en avant les blocages, la complétude et la preview</h3>
        <p style={{ marginBottom: 0 }}>
          L’objectif n’est pas de faire un back-office dense. Il doit dire quoi produire, quoi renforcer et si le dossier est vraiment montrable.
        </p>
      </section>

      <section className="section">
        <div className="journey-grid compact-journey-grid">
          {flowCards.map(([title, eyebrow, description]) => (
            <article key={title} className="journey-step soft-surface">
              <div className="eyebrow">{eyebrow}</div>
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="content-grid">
          <article className="list-card">
            <div className="split">
              <div>
                <div className="eyebrow">Priorité studio</div>
                <h3>Clients à piloter</h3>
              </div>
              <span className="tag">Filtres utiles seulement</span>
            </div>
            {data?.clients && data.clients.length > 0 ? (
              <div className="list" style={{ marginTop: 10 }}>
                {data.clients.map((client) => (
                  <div key={client.slug} className="lead-row">
                    <div>
                      <div className="value">{client.name}</div>
                      <div className="muted">{client.trade}</div>
                      <div className="muted" style={{ marginTop: 6 }}>
                        {client.missing}
                      </div>
                    </div>
                    <div className="status-row">
                      <span className="status info">Intake {client.intake}</span>
                      <span className="status success">Site {client.site}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                eyebrow="Aucun client encore consolidé"
                title="Commencez par créer un premier dossier démontrable"
                description="Ajoutez un client, complétez l’intake minimum et préparez une première preview pour rendre le studio concret."
                action={<ActionLink href="/admin/clients" label="Ouvrir la fiche client" variant="secondary" />}
              />
            )}
          </article>

          <article className="site-preview">
            <div className="site-preview-visual premium-preview">
              <div className="split">
                <div>
                  <div className="eyebrow" style={{ color: 'rgba(248,250,252,0.7)' }}>
                    Site engine
                  </div>
                  <h3>Preview desktop & mobile</h3>
                </div>
                <span className="status info">Schéma visuel</span>
              </div>
              <p>
                Cette zone illustre la densité et la hiérarchie de preview. Elle ne prétend pas remplacer un rendu live ni raconter de faux chiffres.
              </p>
              <div className="preview-mockup compact-mockup">
                <div className="preview-phone">
                  <div className="preview-phone-top" />
                  <div className="preview-hero-block">
                    <div className="preview-line wide" />
                    <div className="preview-line" />
                    <div className="preview-pill-row">
                      <span />
                      <span />
                    </div>
                  </div>
                  <div className="preview-form-card" />
                </div>
                <div className="preview-desktop-card">
                  <div className="preview-line wide" />
                  <div className="preview-grid-mini">
                    <span />
                    <span />
                    <span />
                  </div>
                  <div className="preview-wide-block" />
                </div>
              </div>
            </div>
          </article>
        </div>
      </section>

      <section className="section">
        <article className="list-card">
          <div className="split">
            <div>
              <div className="eyebrow">Journal studio</div>
              <h3>Dernières actions</h3>
            </div>
            <span className="tag">Workflow lisible</span>
          </div>
          {data?.timeline && data.timeline.length > 0 ? (
            <div className="list" style={{ marginTop: 10 }}>
              {data.timeline.map(([time, title, detail]) => (
                <div key={`${time}-${title}`} className="timeline-row">
                  <div>
                    <div className="value">{title}</div>
                    <div className="muted">{detail}</div>
                  </div>
                  <div className="muted">{time}</div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              eyebrow="Journal encore vide"
              title="La prochaine action studio apparaîtra ici"
              description={hasRealClients ? 'Dès qu’un intake ou une preview bouge, la lecture ops reste claire.' : 'Une fois un premier client créé, les événements utiles du studio pourront remonter ici.'}
            />
          )}
        </article>
      </section>
    </>
  );
}
