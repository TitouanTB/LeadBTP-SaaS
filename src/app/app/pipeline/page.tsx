import { moveLeadStageAction } from '@/app/actions';
import { ClientScopeLinks, EmptyState, InfoList, StatusPill } from '@/components/ui';
import { getAppLeadsData, getPipelineData } from '@/lib/dashboard-data';

export const dynamic = 'force-dynamic';

const fallbackPipeline = {
  clients: [],
  selectedClient: null,
  requiresClientSelection: false,
  roiSummary: [] as const,
  stages: [],
  readyState: null,
  automationLogs: [],
};

export default async function ArtisanPipelinePage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const clientSlug = typeof params?.client === 'string' ? params.client : null;
  const liveData = await getPipelineData(clientSlug);
  const leadsData = await getAppLeadsData(clientSlug);
  const data = liveData ?? fallbackPipeline;
  const blockerCount = data.readyState?.blockers.length ?? 0;
  const hasStagesWithItems = data.stages.some((stage) => stage.items.length > 0);
  const selectedClient = 'selectedClient' in data ? data.selectedClient : null;
  const clients = 'clients' in data ? data.clients : [];
  const actionableLeads = leadsData && 'leads' in leadsData ? leadsData.leads.slice(0, 5) : [];

  return (
    <>
      <header className="page-header">
        <div>
          <div className="eyebrow">App pipeline</div>
          <h1 className="page-title">Suivi commercial simple et honnête</h1>
          <p className="page-subtitle">
            Vue pipeline plus lisible pour comprendre où sont les opportunités, où agir vite, et ce qui nourrit le ROI
            affiché dans la preview.
          </p>
          <ClientScopeLinks clients={clients} basePath="/app/pipeline" activeSlug={selectedClient?.slug ?? clientSlug} />
        </div>
        <div className="status-row">
          <StatusPill label="ROI lisible en 10 secondes" />
          <StatusPill label={`${blockerCount} blocage${blockerCount > 1 ? 's' : ''} pipeline`} />
        </div>
      </header>

      <section className="actions-grid">
        {data.roiSummary.map(([label, value, hint]) => (
          <article key={label} className="panel compact-panel">
            <div className="eyebrow">{label}</div>
            <div className="metric-number">{value}</div>
            <p>{hint}</p>
          </article>
        ))}
      </section>

      <section className="section-intro">
        <div className="eyebrow">Lecture commerciale</div>
        <h3>Le pipeline doit montrer l’étape, la valeur et le prochain geste</h3>
        <p style={{ marginBottom: 0 }}>
          On garde une vue sobre : pas de kanban gadget, juste une vision claire des opportunités, des relances et des blocages.
        </p>
      </section>

      {selectedClient && actionableLeads.length > 0 ? (
        <section className="section">
          <article className="list-card">
            <div className="split">
              <div>
                <div className="eyebrow">Mutation E2E</div>
                <h3>Faire bouger un lead et générer un log visible</h3>
              </div>
              <span className="tag">Stage → automation log</span>
            </div>
            <div className="list" style={{ marginTop: 12 }}>
              {actionableLeads.map((lead) => (
                <form key={lead.id} action={moveLeadStageAction} className="lead-row">
                  <input type="hidden" name="clientId" value={selectedClient.id} />
                  <input type="hidden" name="leadId" value={lead.id} />
                  <div>
                    <div className="value">{lead.name}</div>
                    <div className="muted">{lead.service} · {lead.status}</div>
                  </div>
                  <div className="action-stack" style={{ minWidth: 280 }}>
                    <select className="input" name="stage" defaultValue="quote_sent">
                      <option value="new">Nouveau</option>
                      <option value="quote_sent">Devis envoyé</option>
                      <option value="waiting">En attente</option>
                      <option value="won">Signé</option>
                      <option value="lost">Perdu</option>
                    </select>
                    <input className="input" name="quotedAmount" placeholder="Montant devis" defaultValue="2400" />
                    <input className="input" name="wonAmount" placeholder="Montant signé si gagné" />
                    <button type="submit" className="button-secondary">Appliquer</button>
                  </div>
                </form>
              ))}
            </div>
          </article>
        </section>
      ) : null}

      <section className="section">
        {hasStagesWithItems ? (
          <div className="pipeline-grid">
            {data.stages.map((stage) => (
              <article key={stage.name} className="stage-card pipeline-stage">
                <div className="split">
                  <div>
                    <div className="eyebrow">{stage.count} leads</div>
                    <h3>{stage.name}</h3>
                  </div>
                  <StatusPill label={stage.revenue} />
                </div>
                <p>{stage.description}</p>
                <InfoList items={stage.items.length > 0 ? stage.items : ['Aucun lead dans cette étape']} />
                <div className="stage-tags">
                  <span className="badge">Voir détail</span>
                  <span className="badge">Mettre à jour</span>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState
            eyebrow="Pipeline encore vide"
            title="Les premières opportunités apparaîtront ici"
            description="Dès qu’un lead entre dans le système, il pourra glisser vers une étape commerciale simple et nourrir la lecture ROI sans surcharge."
          />
        )}
      </section>

      {('automationLogs' in data) && data.automationLogs?.length ? (
        <section className="section">
          <article className="list-card">
            <div className="split">
              <div>
                <div className="eyebrow">Journal automation</div>
                <h3>Effets visibles après mutation pipeline</h3>
              </div>
              <span className="tag">Traçabilité MVP</span>
            </div>
            <div className="list" style={{ marginTop: 12 }}>
              {data.automationLogs.map((log) => (
                <div key={log.id} className="lead-row compact-row">
                  <div>
                    <div className="value">{log.type}</div>
                    <div className="muted">{log.leadLabel} · {log.reason ?? 'Sans raison détaillée'}</div>
                  </div>
                  <div className="status-row">
                    <StatusPill label={log.status} />
                    <span className="tag">{log.scheduledFor}</span>
                  </div>
                </div>
              ))}
            </div>
          </article>
        </section>
      ) : null}

      {data.readyState?.blockers?.length ? (
        <section className="section">
          <article className="list-card">
            <div className="split">
              <div>
                <div className="eyebrow">Blocages détectés</div>
                <h3>Ce qui empêche un pipeline vraiment propre</h3>
              </div>
              <StatusPill label={`${data.readyState.blockers.length} point${data.readyState.blockers.length > 1 ? 's' : ''} à traiter`} />
            </div>
            <InfoList items={data.readyState.blockers} />
          </article>
        </section>
      ) : null}
    </>
  );
}
