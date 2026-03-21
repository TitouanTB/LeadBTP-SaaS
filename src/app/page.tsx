import { ingestLeadAction } from "@/app/actions";
import { ActionLink, ClientScopeLinks, FeatureCard, JourneyStep, MetricCard, SectionHeading } from "@/components/ui";
import { getClientFocusData } from "@/lib/dashboard-data";

const metrics = [
  ["Formulaire public", "Branché", "Crée un vrai lead, une vraie conversation et un vrai message inbound."],
  ["Auth preview", "Réelle", "Cookie httpOnly, zones séparées et scope client explicite."],
  ["Inbox MVP", "Lisible", "Fil de messages avec distinction auto/manuelle côté artisan."],
  ["Trial", "Carte tôt", "Carte demandée tôt, sans débit immédiat, avec ton rassurant."],
] as const;

const features = [
  {
    title: "Site engine orienté conversion",
    description:
      "Hero local, preuves chantier, services prioritaires et formulaire visible dès le premier écran utile.",
  },
  {
    title: "App artisan mobile-first",
    description:
      "Console rapide pour rappeler un lead, répondre, suivre un pipeline simple et constater le ROI.",
  },
  {
    title: "Admin studio propre",
    description:
      "Vue client, complétude, preview site et déploiement lisible dans un cockpit unique.",
  },
] as const;

const proofPoints = [
  ["Lecture rapide", "Une hiérarchie plus nette entre preuve, action et état du dossier."],
  ["Mobile prioritaire", "Actions larges, cartes respirantes et navigation plus praticable sur petit écran."],
  ["États vides utiles", "Chaque zone vide explique quoi faire ensuite et pourquoi c’est utile business."],
] as const;

const journey = [
  ["1. Intake", "Le brief client consolide identité, services, preuves et objectifs business.", "Prêt à produire"],
  ["2. Lead", "Le formulaire site crée un lead clair avec source, urgence et contexte utile.", "Montrable"],
  ["3. Conversation", "Un message de confirmation et un fil simple rendent la reprise plus crédible.", "Lisible"],
  ["4. Pipeline", "Le statut bouge sans jargon inutile : nouveau, contacté, devis, signé, perdu.", "Simple"],
  ["5. ROI", "Les chiffres restent sobres et reliés aux opportunités réellement suivies.", "Honnête"],
] as const;

export default async function HomePage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const clientSlug = typeof params?.client === "string" ? params.client : null;
  const focus = await getClientFocusData(clientSlug);
  const selectedClient = focus && "selectedClient" in focus ? focus.selectedClient : null;
  const clients = focus && "clients" in focus ? focus.clients : [];
  const heroTitle = selectedClient
    ? `${selectedClient.trade ?? "Artisan BTP"} à ${selectedClient.serviceArea ?? "sa zone"}`
    : "Une preview qui montre enfin le vrai parcours métier.";

  return (
    <main>
      <section className="hero">
        <div className="shell hero-grid">
          <div className="hero-copy">
            <div className="eyebrow">SaaS + agence opérée pour artisans BTP</div>
            <h1>{heroTitle}</h1>
            <p>
              LeadBTP relie l&apos;intake, le site lead-gen, la capture du lead, la conversation, le pipeline et la lecture ROI dans une base plus cohérente, plus montrable et plus honnête.
            </p>

            <div className="badge-row">
              <span className="badge">Boucle intake → lead → pipeline</span>
              <span className="badge">Auth démo réelle</span>
              <span className="badge">Scope client explicite</span>
            </div>

            <ClientScopeLinks clients={clients} basePath="/" activeSlug={selectedClient?.slug ?? clientSlug} />

            <div className="cta-row" style={{ marginTop: 22 }}>
              <ActionLink href="/admin" label="Voir l'admin studio" />
              <ActionLink href="/app" label="Ouvrir l'app artisan" variant="secondary" />
              <ActionLink href="/login" label="Voir le parcours trial" variant="ghost" />
            </div>

            <div className="kpi-strip">
              <article className="mini-stat">
                <span className="eyebrow">Promesse UX</span>
                <strong>1 action claire par bloc</strong>
                <span className="muted">Moins de bruit, plus de lecture métier.</span>
              </article>
              <article className="mini-stat">
                <span className="eyebrow">Preuve</span>
                <strong>États vides assumés</strong>
                <span className="muted">Le produit n’invente plus d’activité quand la base est vide.</span>
              </article>
            </div>

            <div className="alert-card" style={{ marginTop: 18 }}>
              <div className="eyebrow">Essai / trial</div>
              <p style={{ marginBottom: 0 }}>
                On demande la carte tôt pour lancer un essai sérieux, mais pas pour piéger : pas de débit immédiat,
                onboarding d’abord, annulation possible avant facturation.
              </p>
            </div>
          </div>

          <aside className="hero-card">
            <div className="split">
              <div>
                <div className="eyebrow" style={{ color: "rgba(248,250,252,0.7)" }}>
                  Démo MVP crédible
                </div>
                <h3>Le système se lit vite, sans vendre de magie.</h3>
              </div>
              <span className="status success">Preview renforcée</span>
            </div>

            {selectedClient ? (
              <form action={ingestLeadAction} className="stacked-form" style={{ marginTop: 18 }}>
                <input type="hidden" name="clientId" value={selectedClient.id} />
                <input type="hidden" name="siteId" value={selectedClient.sites?.[0]?.id ?? ""} />
                <h3>Tester le flux réel du site</h3>
                <input className="input" name="fullName" placeholder="Nom du prospect" defaultValue="Jean Martin" />
                <input className="input" name="phone" placeholder="Téléphone" defaultValue="06 12 34 56 78" />
                <input className="input" name="email" placeholder="Email" defaultValue="jean.martin@example.com" />
                <input className="input" name="serviceRequested" placeholder="Service demandé" defaultValue={selectedClient.trade ?? "Rénovation toiture"} />
                <input className="input" name="postcode" placeholder="Code postal" defaultValue="44000" />
                <input className="input" name="estimatedValue" placeholder="Valeur estimée" defaultValue="1800" />
                <textarea className="input textarea" name="message" placeholder="Besoin du prospect" defaultValue="Je veux un devis rapide cette semaine." />
                <button type="submit" className="button">Créer un lead réel pour {selectedClient.name}</button>
                <p style={{ margin: 0, color: "rgba(248,250,252,0.78)" }}>
                  Ensuite : ouvre /app/leads puis /app/pipeline pour voir le lead, la conversation et la mutation de stage.
                </p>
              </form>
            ) : (
              <div className="panel" style={{ marginTop: 22, background: "rgba(255,255,255,0.08)", borderColor: "rgba(255,255,255,0.12)" }}>
                <h3>Choisis d’abord un client de démo</h3>
                <p>Le formulaire public s&apos;attache maintenant à un client explicite. Plus de client implicite caché.</p>
              </div>
            )}
          </aside>
        </div>
      </section>

      <section className="section">
        <div className="shell">
          <SectionHeading
            eyebrow="Vue système"
            title="Une base cohérente pour les 3 faces du MVP"
            description="Chaque bloc sert acquisition, conversion ou simplicité opérationnelle."
          />
          <div className="metrics-grid">
            {metrics.map(([label, value, hint]) => (
              <MetricCard key={label} label={label} value={value} hint={hint} />
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="shell">
          <SectionHeading
            eyebrow="Parcours maître"
            title="La boucle centrale devient visible"
            description="Même en preview, l'histoire produit se comprend maintenant étape par étape."
          />
          <div className="journey-grid">
            {journey.map(([title, description, status]) => (
              <JourneyStep key={title} title={title} description={description} status={status} />
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="shell showcase-grid">
          <div>
            <SectionHeading
              eyebrow="Architecture visible"
              title="Un shell propre avant la complexité"
              description="Le MVP démarre avec une structure lisible et buildable, sans dépendance inutile ni design cheap."
            />
            <div className="features-grid">
              {features.map((feature) => (
                <FeatureCard key={feature.title} title={feature.title} description={feature.description} />
              ))}
            </div>
            <div className="proof-grid" style={{ marginTop: 16 }}>
              {proofPoints.map(([title, description]) => (
                <article key={title} className="proof-card">
                  <div className="eyebrow">Polish produit</div>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </article>
              ))}
            </div>
          </div>

          <div className="site-preview">
            <div className="site-preview-visual premium-preview">
              <div className="eyebrow" style={{ color: "rgba(248,250,252,0.74)" }}>
                Schéma visuel de preview
              </div>
              <h3>Rendu agence, structure modulaire</h3>
              <p>Hero local, preuves, services, avis et CTA persistants. Ce bloc reste illustratif : il montre la structure attendue, pas des données métier simulées.</p>
              <div className="preview-frame premium-preview-frame">
                <div className="preview-bar" />
                <div className="preview-block" />
                <div className="preview-chip" />
                <div className="preview-chip" />
                <div className="preview-chip" />
                <div className="preview-block" style={{ height: 64, marginTop: 12, marginBottom: 0 }} />
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="footer">
        <div className="shell split">
          <span>LeadBTP — preview MVP plus montrable, plus cohérente</span>
          <div className="cta-row">
            <ActionLink href="/admin" label="Admin" variant="ghost" />
            <ActionLink href="/app" label="App" variant="ghost" />
          </div>
        </div>
      </footer>
    </main>
  );
}
