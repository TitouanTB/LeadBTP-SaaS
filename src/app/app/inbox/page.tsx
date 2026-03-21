import { sendConversationMessageAction, triggerMissedCallSmsDemoAction } from '@/app/actions';
import { ClientScopeLinks, DataStateNotice, EmptyState, StatusPill } from '@/components/ui';
import { resolveScopedClientId } from '@/lib/server/demo-auth';
import { getClientOperationalSnapshot, listClients, listConversationsByClient } from '@/lib/server';
import { isRuntimeInfrastructureError } from '@/lib/server/safe-db';

export const dynamic = 'force-dynamic';

function relativeDate(date?: Date | string | null) {
  if (!date) return '—';
  const value = typeof date === 'string' ? new Date(date) : date;
  const diff = Date.now() - value.getTime();
  const minutes = Math.max(1, Math.round(diff / 60000));
  if (minutes < 60) return `Il y a ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `Il y a ${hours} h`;
  const days = Math.round(hours / 24);
  return `Il y a ${days} j`;
}

export default async function ArtisanInboxPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const clientSlug = typeof params?.client === 'string' ? params.client : null;

  let clients: Awaited<ReturnType<typeof listClients>> = [];
  let scopedClientId: string | null = null;
  let selectedClient: Awaited<ReturnType<typeof listClients>>[number] | null = null;
  let conversations: Awaited<ReturnType<typeof listConversationsByClient>> = [];
  let snapshot: Awaited<ReturnType<typeof getClientOperationalSnapshot>> | null = null;
  let runtimeFailure: string | null = null;

  try {
    clients = await listClients();
    scopedClientId = await resolveScopedClientId(clientSlug);
    selectedClient = scopedClientId ? clients.find((client) => client.id === scopedClientId) ?? null : null;

    if (selectedClient) {
      [conversations, snapshot] = await Promise.all([
        listConversationsByClient(selectedClient.id),
        getClientOperationalSnapshot(selectedClient.id),
      ]);
    }
  } catch (error) {
    runtimeFailure = isRuntimeInfrastructureError(error)
      ? 'La base preview est indisponible ou incomplète. L’inbox reste accessible en mode dégradé au lieu de planter en 500.'
      : 'Impossible de charger l’inbox pour le moment. Vérifie la configuration preview et réessaie.';
  }

  return (
    <>
      <header className="page-header">
        <div>
          <div className="eyebrow">Inbox MVP</div>
          <h1 className="page-title">Conversations & réponses</h1>
          <p className="page-subtitle">
            Une vraie vue inbox simple : fil lisible, distinction auto/manuelle, réponse rapide et scénario appel manqué démontrable.
          </p>
          <ClientScopeLinks clients={clients} basePath="/app/inbox" activeSlug={selectedClient?.slug ?? clientSlug} />
        </div>
        <div className="status-row">
          <StatusPill label="Fil complet" />
          <StatusPill label="Auto vs manuel visible" />
        </div>
      </header>

      {runtimeFailure ? (
        <DataStateNotice
          title="Inbox disponible en mode dégradé"
          description={runtimeFailure}
          tone="warning"
        />
      ) : selectedClient ? (
        <DataStateNotice
          title={`Inbox live pour ${selectedClient.name}`}
          description="Les conversations, messages et logs viennent du dataset réel. Le déclencheur appel manqué ci-dessous crée un vrai lead, une vraie conversation SMS et un log d’automation visible."
          tone="success"
        />
      ) : (
        <DataStateNotice
          title="Client requis pour l’inbox"
          description="Choisis un client de démo. Sans scope explicite, l’inbox reste volontairement vide."
          tone="warning"
        />
      )}

      {selectedClient && !runtimeFailure ? (
        <section className="section">
          <div className="content-grid">
            <article className="list-card">
              <div className="split">
                <div>
                  <div className="eyebrow">Scénario démonstration</div>
                  <h3>Simuler un SMS appel manqué</h3>
                </div>
                <span className="tag">missed_call_sms</span>
              </div>
              <form action={triggerMissedCallSmsDemoAction} className="stacked-form" style={{ marginTop: 14 }}>
                <input type="hidden" name="clientId" value={selectedClient.id} />
                <input className="input" name="fullName" placeholder="Nom du prospect" defaultValue="Lucas Petit" required />
                <input className="input" name="phone" placeholder="Téléphone" defaultValue="06 22 33 44 55" required />
                <input className="input" name="serviceRequested" placeholder="Besoin" defaultValue={selectedClient.trade ? `Rappel ${selectedClient.trade.toLowerCase()}` : 'Rappel chantier'} />
                <textarea className="input textarea" name="note" placeholder="Contexte" defaultValue="Le prospect a appelé puis raccroché. Déclencher le SMS automatique de reprise." />
                <button type="submit" className="button">Créer le scénario appel manqué</button>
              </form>
              <div className="alert-card" style={{ marginTop: 14 }}>
                <div className="eyebrow">Ce que ça prouve</div>
                <ul className="detail-list">
                  <li>création d’un lead source SMS</li>
                  <li>conversation SMS ouverte</li>
                  <li>message système d’appel manqué</li>
                  <li>message sortant automatique lié au log si automation active</li>
                </ul>
              </div>
            </article>

            <article className="panel">
              <div className="eyebrow">Journal récent</div>
              <h3>Automations visibles</h3>
              {snapshot?.automationLogs?.length ? (
                <div className="list" style={{ marginTop: 12 }}>
                  {snapshot.automationLogs.slice(0, 6).map((log) => (
                    <div key={log.id} className="lead-row compact-row">
                      <div>
                        <div className="value">{log.automation.type}</div>
                        <div className="muted">{log.reason ?? 'Sans détail'} · {log.lead?.contact.fullName || log.lead?.serviceRequested || 'Lead lié'}</div>
                      </div>
                      <div className="status-row">
                        <StatusPill label={log.status} />
                        <span className="tag">{relativeDate(log.createdAt)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  eyebrow="Aucun log"
                  title="Déclenche d’abord un scénario pour remplir le journal"
                  description="Le but ici est de montrer l’effet visible d’une automation, pas une promesse abstraite."
                />
              )}
            </article>
          </div>
        </section>
      ) : null}

      <section className="section">
        {selectedClient && !runtimeFailure && conversations.length > 0 ? (
          <div className="list" style={{ gap: 16 }}>
            {conversations.map((conversation) => (
              <article key={conversation.id} className="list-card">
                <div className="split">
                  <div>
                    <div className="eyebrow">{conversation.channel === 'sms' ? 'Conversation SMS' : 'Conversation formulaire'}</div>
                    <h3>{conversation.contact.fullName || conversation.contact.phone || conversation.contact.email || 'Contact sans nom'}</h3>
                    <p style={{ marginBottom: 0 }}>
                      {conversation.lead?.serviceRequested || 'Conversation active'} · dernière activité {relativeDate(conversation.lastMessageAt)}
                    </p>
                  </div>
                  <div className="status-row">
                    <StatusPill label={conversation.status} />
                    <StatusPill label={conversation.messages.some((message) => message.automationLogId) ? 'Auto visible' : 'Manuel / entrant'} />
                  </div>
                </div>

                <div className="list" style={{ marginTop: 12 }}>
                  {conversation.messages.map((message) => (
                    <div key={message.id} className="lead-row compact-row">
                      <div>
                        <div className="value">
                          {message.direction === 'outbound' ? 'Sortant' : message.direction === 'inbound' ? 'Entrant' : 'Système'}
                          {message.automationLogId ? ' · automatique' : message.direction === 'outbound' ? ' · manuel' : ''}
                        </div>
                        <div className="muted">{message.body}</div>
                      </div>
                      <div className="status-row">
                        <StatusPill label={message.status} />
                        <span className="tag">{relativeDate(message.createdAt)}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <form action={sendConversationMessageAction} className="inline-form" style={{ marginTop: 14 }}>
                  <input type="hidden" name="conversationId" value={conversation.id} />
                  <input className="input" name="body" placeholder="Réponse manuelle" defaultValue="Bonjour, bien reçu. On vous rappelle dans le créneau convenu." required />
                  <button type="submit" className="button-secondary">Envoyer une réponse</button>
                </form>
              </article>
            ))}
          </div>
        ) : runtimeFailure ? (
          <EmptyState
            eyebrow="Mode dégradé"
            title="Le fil n’a pas pu être chargé sans casser la preview"
            description="La page reste navigable même si la DB preview manque, est vide ou répond mal."
          />
        ) : (
          <EmptyState
            eyebrow="Inbox vide"
            title="Aucune conversation réelle pour ce scope"
            description="Crée un lead depuis la page publique ou déclenche le scénario appel manqué pour voir apparaître un vrai fil de messages."
          />
        )}
      </section>
    </>
  );
}
