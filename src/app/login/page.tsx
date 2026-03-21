import { redirect } from "next/navigation";
import { signInAsPersonaAction } from "@/app/actions";
import { getDemoPersonas, readDemoSession } from "@/lib/server/demo-auth";
import { isDbAvailable } from "@/lib/server/safe-db";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [session, personas, params, dbAvailable] = await Promise.all([
    readDemoSession(),
    getDemoPersonas(),
    searchParams,
    isDbAvailable(),
  ]);
  const nextPath = typeof params?.next === "string" && params.next.startsWith("/") ? params.next : "/";

  if (session.isAuthenticated) {
    redirect(nextPath === "/" ? (session.role.includes("admin") ? "/admin" : "/app") : nextPath);
  }

  return (
    <main className="section">
      <div className="shell auth-shell">
        <article className="hero-card auth-card">
          <div className="eyebrow" style={{ color: "rgba(248,250,252,0.7)" }}>Accès démo MVP</div>
          <h1 style={{ marginTop: 12 }}>Choisis un rôle crédible pour la preview</h1>
          <p>
            Pseudo-auth volontairement légère mais réelle côté serveur : cookie httpOnly, routes séparées et scope client
            côté app artisan.
          </p>
          <div className="alert-card" style={{ marginTop: 16, background: 'rgba(255,255,255,0.08)', borderColor: 'rgba(255,255,255,0.12)' }}>
            <div className="eyebrow" style={{ color: 'rgba(248,250,252,0.72)' }}>Copy trial crédible</div>
            <p style={{ marginBottom: 0 }}>
              Dans le vrai onboarding produit, la carte serait demandée tôt mais jamais débitée tout de suite : on veut prouver la valeur
              pendant l’onboarding avant la conversion finale.
            </p>
          </div>
        </article>

        {!dbAvailable ? (
          <div className="alert-card warning-soft" style={{ marginBottom: 16 }}>
            <div className="eyebrow">Preview dégradée</div>
            <p style={{ marginBottom: 0 }}>
              La base preview semble indisponible. L’accès admin reste ouvert pour éviter un écran cassé, mais les personas client et les données live peuvent être absents temporairement.
            </p>
          </div>
        ) : null}

        <section className="auth-grid">
          {personas.map((persona) => (
            <article key={persona.key} className="panel">
              <div className="eyebrow">{persona.role}</div>
              <h3>{persona.label}</h3>
              <p>{persona.description}</p>
              <form action={signInAsPersonaAction} className="inline-form stacked-form">
                <input type="hidden" name="role" value={persona.role} />
                <input type="hidden" name="clientId" value={persona.clientId ?? ""} />
                <input type="hidden" name="label" value={persona.label} />
                <input type="hidden" name="next" value={nextPath} />
                <button type="submit" className="button">Entrer en tant que {persona.label}</button>
              </form>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}
