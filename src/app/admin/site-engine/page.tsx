import { ClientScopeLinks, DataStateNotice, EmptyState, InfoList, StatusPill } from '@/components/ui';
import { getClientFocusData } from '@/lib/dashboard-data';

export const dynamic = 'force-dynamic';

export default async function AdminSiteEnginePage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const clientSlug = typeof params?.client === 'string' ? params.client : null;
  const data = await getClientFocusData(clientSlug);
  const header = data?.header ?? null;
  const sections = data?.siteSections ?? [];
  const reinforceCount = sections.filter((section) => section.status.toLowerCase().includes('renforcer')).length;
  const activeSlug = data?.selectedClient?.slug ?? clientSlug ?? undefined;

  return (
    <>
      <header className="page-header">
        <div>
          <div className="eyebrow">Site-engine intake</div>
          <h1 className="page-title">Configuration site{header?.name ? ` · ${header.name}` : ''}</h1>
          <p className="page-subtitle">
            Édition guidée par sections, préparée pour consommer les vraies structures client/intake/site sans tomber
            dans un builder trop libre pour le MVP.
          </p>
          <ClientScopeLinks clients={data?.clients ?? []} basePath="/admin/site-engine" activeSlug={activeSlug} />
        </div>
        <div className="status-row">
          <StatusPill label="Preview balisée" />
          <StatusPill label={`${reinforceCount} élément${reinforceCount > 1 ? 's' : ''} à renforcer`} />
        </div>
      </header>

      {data?.selectedClient ? (
        <DataStateNotice
          title={`Configuration live pour ${data.selectedClient.name}`}
          description="Les sections et checks viennent du dossier réel. La maquette visuelle ci-dessous reste illustrative et n’est pas présentée comme un site rendu final."
          tone="success"
        />
      ) : (
        <DataStateNotice
          title="Aucune configuration client chargée"
          description="Le site engine ne tombe plus sur une fiche exemple silencieuse. Sélectionne un client ou seed la base de démo."
          tone="warning"
        />
      )}

      {!data?.selectedClient ? (
        <section className="section">
          <EmptyState
            eyebrow="Client requis"
            title="Impossible d’évaluer le site engine sans dossier concret"
            description="Choisis un client explicite pour voir les sections actives, les manques et la checklist qualité réellement dérivés de la base."
          />
        </section>
      ) : (
        <>
          <section className="section">
            <div className="content-grid">
              <article className="list-card">
                <div className="split">
                  <div>
                    <div className="eyebrow">Couche 1 · Structure</div>
                    <h3>Sections actives et score qualité</h3>
                  </div>
                  <span className="tag">Builder guidé</span>
                </div>
                <div className="list" style={{ marginTop: 12 }}>
                  {sections.map((section) => (
                    <div key={section.title} className="stacked-row">
                      <div className="split">
                        <div>
                          <div className="value">{section.title}</div>
                          <div className="muted">{section.note}</div>
                        </div>
                        <StatusPill label={section.status} />
                      </div>
                      <div className="tag-cloud">
                        {section.fields.map((field) => (
                          <span key={field} className="tag">
                            {field}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </article>

              <article className="site-preview">
                <div className="site-preview-visual premium-preview">
                  <div className="split">
                    <div>
                      <div className="eyebrow" style={{ color: 'rgba(248,250,252,0.72)' }}>
                        Schéma visuel de preview
                      </div>
                      <h3>Illustration desktop & mobile</h3>
                    </div>
                    <StatusPill label="Visuel non contractuel" />
                  </div>
                  <p>
                    Ce bloc montre la structure cible. Il sert à discuter hiérarchie, CTA et densité mobile — pas à simuler des données business inexistantes.
                  </p>
                  <div className="preview-mockup">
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
            <div className="dashboard-grid">
              <article className="panel">
                <div className="eyebrow">Checklist de qualité</div>
                <h3>Garde-fous avant publication</h3>
                <InfoList items={data.qualityChecks} />
              </article>

              <article className="panel">
                <div className="eyebrow">Actions studio</div>
                <h3>Ce qu’un ops doit pouvoir faire sans bricolage</h3>
                <InfoList
                  items={[
                    'Réordonner ou désactiver une section sans casser la structure',
                    'Voir immédiatement l’impact business d’un manque de preuve',
                    'Lancer une preview propre pour review client',
                    'Préparer la publication avec un statut de déploiement lisible',
                  ]}
                />
              </article>
            </div>
          </section>
        </>
      )}
    </>
  );
}
