import { moveLeadStageAction, sendConversationMessageAction } from '@/app/actions';
import { ActionLink, ClientScopeLinks, DataStateNotice, EmptyState, StatusPill } from '@/components/ui';
import { getAppLeadsData } from '@/lib/dashboard-data';

export const dynamic = 'force-dynamic';

export default async function ArtisanLeadsPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const clientSlug = typeof params?.client === 'string' ? params.client : null;
  const data = await getAppLeadsData(clientSlug);

  const clients = data?.clients ?? [];
  const selectedClient = data?.selectedClient ?? null;
  const selectedClientId = selectedClient?.id ?? null;
  const featuredLead = data?.featuredLead ?? null;
  const featuredLeadHistory =
    featuredLead && 'history' in featuredLead && Array.isArray(featuredLead.history)
      ? featuredLead.history
      : [];
  const activeSlug = selectedClient?.slug ?? clientSlug ?? undefined;
  const hasLeads = Boolean(data && data.leads.length > 0);
  const newLeadCount = data?.summary[0]?.[1] ?? '0';

  return (
    <>
      <header className="page-header">
        <div>
          <div className="eyebrow">App leads</div>
          <h1 className="page-title">Leads entrants & actions rapides</h1>
          <p className="page-subtitle">
            Liste plus claire pour voir l&apos;urgence, comprendre la source du lead et enchaîner vers la conversation ou le
            pipeline sans friction.
          </p>
          <ClientScopeLinks clients={clients} basePath="/app/leads" activeSlug={activeSlug} />
        </div>
        <div className="status-row">
          <StatusPill label="Mobile-first" />
          <StatusPill label={`${newLeadCount} lead${newLeadCount === '1' ? '' : 's'} nouveau${newLeadCount === '1' ? '' : 'x'}`} />
        </div>
      </header>

      {selectedClient ? (
        <DataStateNotice
          title={`Leads réels pour ${selectedClient.name}`}
          description="Cette vue ne retombe plus sur une liste premium simulée. Si rien n’a été soumis, la file reste vide."
          tone="success"
        />
      ) : (
        <DataStateNotice
          title="Aucun client actif sélectionné"
          description="Choisis explicitement un client de démo. Sans scope clair, l’écran n’invente plus de faux leads."
          tone="warning"
        />
      )}

      {data ? (
        <section className="actions-grid">
          {data.summary.map(([label, value, hint]) => (
            <article key={label} className="panel compact-panel">
              <div className="eyebrow">{label}</div>
              <div className="metric-number">{value}</div>
              <p>{hint}</p>
            </article>
          ))}
        </section>
      ) : null}

      <section className="section">
        <div className="journey-grid compact-journey-grid">
          <article className="journey-step soft-surface">
            <div className="eyebrow">1 · Source</div>
            <h3>Le lead vient du site</h3>
            <p>Formulaire hero, CTA final ou widget d’appel : la provenance reste visible.</p>
          </article>
          <article className="journey-step soft-surface">
            <div className="eyebrow">2 · Réponse</div>
            <h3>Le bon prochain geste</h3>
            <p>Appeler, écrire ou qualifier. Pas de CRM lourd entre vous et l’action.</p>
          </article>
          <article className="journey-step soft-surface">
            <div className="eyebrow">3 · Pipeline</div>
            <h3>Le statut suit la réalité</h3>
            <p>Nouveau, contacté, devis envoyé, gagné, perdu. Juste ce qu’il faut.</p>
          </article>
        </div>
      </section>

      <section className="section">
        <div className="content-grid">
          <article className="list-card">
            <div className="split">
              <div>
                <div className="eyebrow">Inbox lead list</div>
                <h3>File priorisée</h3>
              </div>
              <span className="tag">Source + urgence + statut</span>
            </div>

            {hasLeads && data ? (
              <div className="list" style={{ marginTop: 12 }}>
                {data.leads.map((lead) => (
                  <article key={lead.id} className="lead-card elevated-card">
                    <div className="split">
                      <div>
                        <div className="value">{lead.name}</div>
                        <div className="muted">
                          {lead.service} · {lead.city}
                        </div>
                      </div>
                      <StatusPill label={lead.status} />
                    </div>

                    <div className="info-pairs mobile-tight">
                      <div>
                        <span>Source</span>
                        <strong>{lead.source}</strong>
                      </div>
                      <div>
                        <span>Reçu</span>
                        <strong>{lead.createdAt}</strong>
                      </div>
                      <div>
                        <span>Urgence</span>
                        <strong>{lead.urgency}</strong>
                      </div>
                      <div>
                        <span>Action</span>
                        <strong>{lead.nextAction}</strong>
                      </div>
                    </div>

                    <p>{lead.note}</p>
                    {selectedClientId ? (
                      <div className="action-stack">
                        <form action={moveLeadStageAction} className="inline-form compact">
                          <input type="hidden" name="clientId" value={selectedClientId} />
                          <input type="hidden" name="leadId" value={lead.id} />
                          <select className="input" name="stage" defaultValue="new">
                            <option value="new">Nouveau</option>
                            <option value="quote_sent">Devis envoyé</option>
                            <option value="waiting">En attente</option>
                            <option value="won">Signé</option>
                            <option value="lost">Perdu</option>
                          </select>
                          <input className="input" name="quotedAmount" placeholder="Montant devis" />
                          <input className="input" name="wonAmount" placeholder="Montant signé" />
                          <button type="submit" className="button-secondary">Mettre à jour le statut</button>
                        </form>

                        {lead.conversationId ? (
                          <form action={sendConversationMessageAction} className="inline-form compact">
                            <input type="hidden" name="conversationId" value={String(lead.conversationId)} />
                            <input className="input" name="body" placeholder="Message rapide" defaultValue="Bonjour, je vous rappelle aujourd'hui pour avancer." />
                            <button type="submit" className="button-ghost">Envoyer un message sortant</button>
                          </form>
                        ) : null}
                      </div>
                    ) : null}
                  </article>
                ))}
              </div>
            ) : (
              <EmptyState
                eyebrow="Aucun lead entrant"
                title="Le prochain lead du site apparaîtra ici"
                description="Dès qu’un formulaire est soumis, la source, l’urgence et l’action recommandée deviennent visibles sans maquiller l’écran avec un dataset fictif."
                action={<ActionLink href="/app/pipeline" label="Voir le pipeline" variant="secondary" />}
              />
            )}
          </article>

          <article className="panel sticky-panel">
            {featuredLead ? (
              <>
                <div className="eyebrow">Fiche lead</div>
                <h3>{featuredLead.name}</h3>
                <p>{featuredLead.note}</p>
                <div className="info-pairs">
                  <div>
                    <span>Service</span>
                    <strong>{featuredLead.service}</strong>
                  </div>
                  <div>
                    <span>Ville</span>
                    <strong>{featuredLead.city}</strong>
                  </div>
                  <div>
                    <span>Téléphone</span>
                    <strong>{featuredLead.phone}</strong>
                  </div>
                  <div>
                    <span>Source</span>
                    <strong>{featuredLead.source}</strong>
                  </div>
                </div>
                {featuredLeadHistory.length > 0 ? (
                  <div className="alert-card">
                    <div className="eyebrow">Historique utile</div>
                    <ul className="detail-list">
                      {featuredLeadHistory.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </>
            ) : (
              <EmptyState
                eyebrow="Fiche lead vide"
                title="Aucun prospect à détailler pour l’instant"
                description="Une fois le premier lead capté, cette colonne racontera la transition source → conversation → suivi."
              />
            )}
          </article>
        </div>
      </section>
    </>
  );
}
