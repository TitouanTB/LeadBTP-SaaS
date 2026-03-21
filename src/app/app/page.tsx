import { ClientScopeLinks, DataStateNotice, EmptyState, MetricCard } from '@/components/ui';
import { getArtisanHomeData } from '@/lib/dashboard-data';

export const dynamic = 'force-dynamic';

export default async function ArtisanHomePage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const clientSlug = typeof params?.client === 'string' ? params.client : null;
  const data = await getArtisanHomeData(clientSlug);

  const clients = data?.clients ?? [];
  const selectedClient = data?.selectedClient ?? null;
  const activeSlug = selectedClient?.slug ?? clientSlug ?? undefined;

  return (
    <>
      <header className="page-header">
        <div>
          <div className="eyebrow">Console d’actions rapides</div>
          <h1 className="page-title">App artisan</h1>
          <p className="page-subtitle">
            Voir l&apos;urgence, rappeler vite, suivre le pipeline et constater une valeur simple depuis les structures
            réellement disponibles.
          </p>
          <ClientScopeLinks clients={clients} basePath="/app" activeSlug={activeSlug} />
        </div>
        <div className="quick-actions">
          <span className="status success">Lecture ops branchée sur la base</span>
          <span className="status warning">Aucun faux KPI masqué</span>
        </div>
      </header>

      {selectedClient ? (
        <DataStateNotice
          title={`Vue live pour ${selectedClient.name}`}
          description="Les cartes ci-dessous viennent du client sélectionné. Si la base est vide, l’écran reste vide au lieu d’inventer une activité."
          tone="success"
        />
      ) : (
        <DataStateNotice
          title="Sélection client requise"
          description="La preview artisan ne choisit plus silencieusement un autre dossier. Connecte-toi avec une persona artisan ou ajoute ?client=slug."
          tone="warning"
        />
      )}

      {selectedClient && data ? (
        <>
          <section className="section-intro">
            <div className="eyebrow">Priorité mobile</div>
            <h3>Voir ce qui est urgent puis agir sans passer par un CRM lourd</h3>
            <p style={{ marginBottom: 0 }}>
              L’accueil condense ce qui doit être rappelé, répondu ou relancé, avec une lecture plus nette sur petit écran.
            </p>
          </section>

          <section className="metrics-grid">
            {data.metrics.map(([label, value, hint]) => (
              <MetricCard key={label} label={label} value={value} hint={hint} />
            ))}
          </section>

          <section className="section">
            <div className="content-grid">
              <article className="list-card">
                <div className="split">
                  <div>
                    <div className="eyebrow">Inbox simple</div>
                    <h3>Conversations prioritaires</h3>
                  </div>
                  <span className="tag">Réponse rapide</span>
                </div>
                {data.conversations.length > 0 ? (
                  <div className="list" style={{ marginTop: 12 }}>
                    {data.conversations.map(([name, subject, detail]) => (
                      <div key={name} className="conversation-row">
                        <div>
                          <div className="value">{name}</div>
                          <div className="muted">{subject}</div>
                        </div>
                        <div className="muted">{detail}</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    eyebrow="Inbox encore vide"
                    title="Les prochaines conversations réelles apparaîtront ici"
                    description="Commence par créer un lead depuis la page publique, puis reviens dans /app/leads pour poursuivre le parcours."
                  />
                )}
              </article>

              <article className="panel">
                <div className="eyebrow">Actions</div>
                <h3>Raccourcis utiles</h3>
                <div className="quick-actions" style={{ marginTop: 12 }}>
                  <span className="badge">Appeler maintenant</span>
                  <span className="badge">Envoyer un message</span>
                  <span className="badge">Voir inbox</span>
                  <span className="badge">Marquer devis envoyé</span>
                  <span className="badge">Voir pipeline</span>
                </div>
                <p style={{ marginTop: 18 }}>
                  L&apos;écran reste volontairement sobre pour garder les actions faisables en quelques secondes sur mobile.
                </p>
              </article>
            </div>
          </section>
        </>
      ) : (
        <section className="section">
          <EmptyState
            eyebrow="Preview artisan sans données actives"
            title="Aucune activité réelle à afficher pour l’instant"
            description="Seed la démo puis choisis explicitement le client à montrer. La preview reste honnête tant que le dataset n’est pas prêt."
          />
        </section>
      )}
    </>
  );
}
