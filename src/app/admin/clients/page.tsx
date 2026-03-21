import { createClientAction, saveIntakeAction } from '@/app/actions';
import { ClientScopeLinks, DataStateNotice, EmptyState, InfoList, StatusPill } from '@/components/ui';
import { getClientFocusData } from '@/lib/dashboard-data';

export const dynamic = 'force-dynamic';

export default async function AdminClientsPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const clientSlug = typeof params?.client === 'string' ? params.client : null;
  const data = await getClientFocusData(clientSlug);
  const activeSlug = data?.selectedClient?.slug ?? clientSlug ?? undefined;

  return (
    <>
      <header className="page-header">
        <div>
          <div className="eyebrow">Admin clients</div>
          <h1 className="page-title">{data?.header?.name ?? 'Fiche client'}</h1>
          <p className="page-subtitle">
            Fiche client pilotée par les données disponibles : synthèse business, intake consolidé, preuves présentes et
            blocages utiles avant preview ou publication.
          </p>
          <ClientScopeLinks clients={data?.clients ?? []} basePath="/admin/clients" activeSlug={activeSlug} />
        </div>
        <div className="status-row">
          {data?.header?.intakeStatus ? <StatusPill label={data.header.intakeStatus} /> : null}
          {data?.header?.siteStatus ? <StatusPill label={data.header.siteStatus} /> : null}
          {data?.header?.deploymentStatus ? <StatusPill label={data.header.deploymentStatus} /> : null}
        </div>
      </header>

      {data?.selectedClient ? (
        <DataStateNotice
          title={`Client live sélectionné : ${data.selectedClient.name}`}
          description="Le studio n’affiche plus une fiche premium fictive si le client n’existe pas ou si le scope n’est pas clair."
          tone="success"
        />
      ) : (
        <DataStateNotice
          title="Sélection client explicite obligatoire"
          description="Le studio ne prend plus silencieusement le premier client de la liste pour raconter le produit."
          tone="warning"
        />
      )}

      <section className="section">
        <div className="content-grid">
          <article className="list-card">
            <div className="split">
              <div>
                <div className="eyebrow">Création client</div>
                <h3>Créer un dossier exploitable depuis l’UI</h3>
              </div>
              <span className="tag">Server action réelle</span>
            </div>
            <form action={createClientAction} className="stacked-form" style={{ marginTop: 14 }}>
              <input className="input" name="name" placeholder="Nom du client" required />
              <input className="input" name="slug" placeholder="slug-client" required />
              <input className="input" name="trade" placeholder="Métier" />
              <input className="input" name="serviceArea" placeholder="Zone de service" />
              <input className="input" name="phone" placeholder="Téléphone" />
              <input className="input" name="email" placeholder="Email" />
              <input className="input" name="averageLeadValue" placeholder="Valeur moyenne lead (€)" />
              <input className="input" name="averageJobValue" placeholder="Valeur moyenne chantier (€)" />
              <button type="submit" className="button">Créer le client</button>
            </form>
          </article>

          <article className="list-card">
            <div className="split">
              <div>
                <div className="eyebrow">Configuration intake</div>
                <h3>Compléter le dossier sélectionné</h3>
              </div>
              <span className="tag">Intake éditable</span>
            </div>
            {data?.selectedClient ? (
              <form action={saveIntakeAction} className="stacked-form" style={{ marginTop: 14 }}>
                <input type="hidden" name="clientId" value={data.selectedClient.id} />
                <textarea className="input textarea" name="businessSummary" placeholder="Résumé business" defaultValue={data.header.summary ?? ''} />
                <textarea className="input textarea" name="services" placeholder="Services (1 par ligne)" defaultValue={data.priorities.join('\n')} />
                <textarea className="input textarea" name="areas" placeholder="Zones (1 par ligne)" defaultValue={data.targetZones.join('\n')} />
                <textarea className="input textarea" name="proofs" placeholder="Preuves (1 par ligne)" defaultValue={data.assetSummary.map(([label, value]) => `${label}: ${value}`).join('\n')} />
                <textarea className="input textarea" name="offers" placeholder="Offres / objectifs (1 par ligne)" defaultValue={data.businessGoal ?? ''} />
                <button type="submit" className="button-secondary">Enregistrer l’intake</button>
              </form>
            ) : (
              <EmptyState
                eyebrow="Client requis"
                title="Sélectionne un client pour éditer son intake"
                description="Le formulaire d’intake est réellement branché mais nécessite un scope client explicite."
              />
            )}
          </article>
        </div>
      </section>

      {!data?.selectedClient ? (
        <section className="section">
          <EmptyState
            eyebrow="Aucun client actif"
            title="Choisis un client de démo avant d’ouvrir la fiche détaillée"
            description="Ajoute ?client=slug dans l’URL ou passe par les liens de scope ci-dessus. Si la base est vide, seed la démo d’abord."
          />
        </section>
      ) : (
        <>
          <section className="metrics-grid">
            {data.quickStats.map(([label, value, hint]) => (
              <article key={label} className="metric-card">
                <div className="eyebrow">{label}</div>
                <div className="metric-number">{value}</div>
                <p>{hint}</p>
              </article>
            ))}
          </section>

          <section className="section">
            <div className="dashboard-grid">
              <article className="panel">
                <div className="eyebrow">Synthèse business</div>
                <h3>
                  {data.header.trade ?? 'Métier à cadrer'} · {data.header.city ?? 'Zone à préciser'}
                </h3>
                <p>{data.header.summary}</p>
                <div className="info-pairs">
                  <div>
                    <span>Contact</span>
                    <strong>{data.header.contact ?? '—'}</strong>
                  </div>
                  <div>
                    <span>Téléphone</span>
                    <strong>{data.header.phone ?? '—'}</strong>
                  </div>
                  <div>
                    <span>Email</span>
                    <strong>{data.header.email ?? '—'}</strong>
                  </div>
                  <div>
                    <span>Zone</span>
                    <strong>{data.header.region ?? '—'}</strong>
                  </div>
                </div>
              </article>

              <article className="panel">
                <div className="eyebrow">Priorités de production</div>
                <h3>Ce qui compte pour sortir un site crédible</h3>
                <InfoList items={data.priorities} />
                <div className="tag-cloud">
                  {data.targetZones.map((zone) => (
                    <span key={zone} className="tag">
                      {zone}
                    </span>
                  ))}
                </div>
                <p className="callout-text">Objectif principal : {data.businessGoal}</p>
              </article>
            </div>
          </section>

          <section className="section">
            <div className="content-grid">
              <article className="list-card">
                <div className="split">
                  <div>
                    <div className="eyebrow">Intake consolidé</div>
                    <h3>Lecture ops en moins de 60 secondes</h3>
                  </div>
                  <span className="tag">Structure exploitable</span>
                </div>
                <div className="list" style={{ marginTop: 12 }}>
                  {data.intakeSections.map((section) => (
                    <div key={section.title} className="stacked-row">
                      <div className="split">
                        <div className="value">{section.title}</div>
                        <StatusPill label={section.score} />
                      </div>
                      <InfoList items={section.items} />
                    </div>
                  ))}
                </div>
              </article>

              <article className="list-card">
                <div className="split">
                  <div>
                    <div className="eyebrow">Assets & manquants</div>
                    <h3>Niveau de preuve actuel</h3>
                  </div>
                  <span className="tag">Proof-first</span>
                </div>
                <div className="list" style={{ marginTop: 12 }}>
                  {data.assetSummary.map(([label, value, state]) => (
                    <div key={label} className="lead-row compact-row">
                      <div>
                        <div className="value">{label}</div>
                        <div className="muted">{value}</div>
                      </div>
                      <StatusPill label={state} />
                    </div>
                  ))}
                </div>

                <div className="alert-card warning-soft">
                  <div className="eyebrow">Blocages à lever</div>
                  <InfoList items={data.blockers} />
                </div>
              </article>
            </div>
          </section>
        </>
      )}
    </>
  );
}
