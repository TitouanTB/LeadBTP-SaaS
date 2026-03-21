# Vercel runtime review — LeadBTP-SaaS

## Scope reviewed
- Next.js app router pages under `src/app`
- server actions in `src/app/actions.ts`
- API route `src/app/api/leads/route.ts`
- Prisma setup: `src/lib/server/db.ts`, `prisma/schema.prisma`, `prisma.config.ts`
- runtime data loaders: `src/lib/dashboard-data.ts`, `src/lib/server/demo-auth.ts`, repositories/services
- env files: `.env.example`, `.env`, `.env.local`

Build note: `npm run build` passes locally. That does **not** prove Vercel preview is safe at runtime.

---

## 1) Causes probables prioritaires

### P0 — Preview is hard-coupled to a live Postgres schema, but the repo has no migrations
**Why this can break on Vercel even if build passes**
- `PrismaClient` is instantiated in `src/lib/server/db.ts`.
- Almost all useful pages hit the DB at runtime.
- `prisma/schema.prisma` exists, but there is **no `prisma/migrations/` directory** in the repo.
- So preview depends on an already-provisioned external database with the exact schema already pushed manually.
- If Vercel preview points to a fresh DB, wrong DB, or DB without tables, pages/actions will fail at runtime with Prisma errors.

**Where it hurts**
- `/login` via `getDemoPersonas()` → `listClients()`
- `/app/inbox` directly hits `listClients()`, `resolveScopedClientId()`, `listConversationsByClient()`, `getClientOperationalSnapshot()`
- all write actions: create client, intake save, lead ingestion, pipeline update, message send
- `/api/leads`

**Impact**
- High. Build green, preview unusable.

### P0 — Some routes crash instead of degrading when DB/env is missing or unreachable
**Unsafe routes**
- `src/app/login/page.tsx`
  - `Promise.all([readDemoSession(), getDemoPersonas(), searchParams])`
  - `getDemoPersonas()` calls `listClients()` without try/catch
  - If DB is down/misconfigured, `/login` 500s
- `src/app/app/inbox/page.tsx`
  - direct uncaught DB calls in page component
  - If DB is down/misconfigured, `/app/inbox` 500s
- `src/lib/server/demo-auth.ts`
  - `resolveScopedClientId()` uses `Promise.all([readDemoSession(), listClients()])`
  - any page relying on it inherits DB fragility unless wrapped above

**Why this matters on preview**
- Preview DB/env mistakes are common.
- Some other pages are wrapped with `try/catch` and show empty states.
- These two are not, so preview can look randomly broken depending on which route you open.

### P0 — `DATABASE_URL` is the only truly required env today, but failure mode is runtime-only
**Observed**
- App code effectively relies on `DATABASE_URL` through Prisma.
- `.env.example` lists many vars (`SUPABASE_*`, `RESEND_API_KEY`, `APP_URL`) that are not actually required for current runtime paths.
- There is no startup validation for `DATABASE_URL`.

**Why this breaks on Vercel**
- Vercel build can still pass.
- Runtime fails only when a page/action touches Prisma.
- Failure surfaces as 500 or misleading 400 depending on the route.

### P1 — API error handling is misleading for infra/runtime failures
**File**: `src/app/api/leads/route.ts`

Current behavior:
- Any thrown error becomes `400` with `{ error: message }`

Problem:
- DB outage, missing tables, Prisma init error, invalid connection string = not a client bad request.
- Preview testers will read this as payload bug, while the real issue is infra/runtime.

**Impact**
- Slows diagnosis and makes preview look flaky/untrustworthy.

### P1 — Server actions have no runtime guardrails around DB failures
**File**: `src/app/actions.ts`

Actions call DB-backed services directly and throw on failure.
That is acceptable for internal tools, but on Vercel preview this means:
- form submit can hard-fail with server error UI
- there is no controlled fallback state/message
- preview demo can break mid-flow even if the landing page loaded

### P1 — Demo auth is not independent from DB availability
**Files**: `src/lib/server/demo-auth.ts`, `src/app/login/page.tsx`

Observed:
- cookie auth itself is local and simple
- but persona listing depends on `listClients()` from DB
- so the “demo login” page is actually DB-dependent

Consequence:
- if DB is unavailable, you cannot even enter the demo cleanly
- that is exactly the wrong failure point for a preview

### P2 — Shared production-like DB for previews is likely, and preview actions mutate real data
**Observed**
- no evidence of environment isolation in code
- homepage, inbox, pipeline, admin all write real records through server actions/API
- preview can create clients, leads, conversations, messages, automation logs

Why it matters:
- If preview uses a shared DB, testers pollute data.
- If preview uses prod DB, that is worse.
- If preview uses a separate DB but schema is not provisioned, preview breaks.

This is more operational than code-level, but it is a real Vercel preview risk.

---

## 2) Corrections exactes recommandées

### Fix 1 — Add real Prisma migrations and make preview DB provisioning explicit
**Do now**
1. Create and commit migrations:
   - `npx prisma migrate dev --name init`
2. Commit `prisma/migrations/**`
3. Ensure Vercel preview DB has schema applied before using preview

**If you want reliable Vercel previews**
- Use a dedicated preview/staging DB, not prod
- Apply migrations to that DB as part of deploy workflow

**Minimum repo correction**
- Stop relying on manual `db push` as hidden setup

### Fix 2 — Add a central DB availability helper and degrade gracefully on preview routes
Create a helper, example shape:

```ts
// src/lib/server/safe-db.ts
import { db } from "@/lib/server/db";

export async function isDbAvailable() {
  try {
    await db.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}
```

Then for preview-critical pages:
- `/login`
- `/app/inbox`
- optionally `/admin`, `/app`, `/app/leads`, `/app/pipeline`

Wrap DB reads and render an explicit degraded state instead of 500.

### Fix 3 — Make `/login` independent from DB, or at least resilient
**Current fragile code**
- `getDemoPersonas()` always reads clients from DB

**Safer correction**
- If DB fails, still render at least one admin persona button
- optionally render a warning that client-scoped personas are unavailable

Suggested change in `src/lib/server/demo-auth.ts`:

```ts
export async function getDemoPersonas() {
  try {
    const clients = await listClients();

    return [
      {
        key: "admin_ops",
        label: "Admin ops démo",
        description: "Accès studio admin, clients, preview et contrôle global.",
        role: UserRole.admin_ops,
        clientId: null,
      },
      ...clients.map((client) => ({
        key: `client_owner_${client.id}`,
        label: `${client.name} · artisan`,
        description: `Accès artisan scoped explicitement à ${client.name}.`,
        role: UserRole.client_owner,
        clientId: client.id,
      })),
    ] as const;
  } catch {
    return [
      {
        key: "admin_ops",
        label: "Admin ops démo",
        description: "Accès studio admin en mode dégradé.",
        role: UserRole.admin_ops,
        clientId: null,
      },
    ] as const;
  }
}
```

### Fix 4 — Protect `resolveScopedClientId()` from hard failure
Current code couples auth resolution to DB availability.

Safer shape in `src/lib/server/demo-auth.ts`:

```ts
export async function resolveScopedClientId(clientSlug?: string | null) {
  const session = await readDemoSession();

  let clients = [] as Awaited<ReturnType<typeof listClients>>;
  try {
    clients = await listClients();
  } catch {
    return session.clientId ?? null;
  }

  if (clientSlug) {
    const bySlug = clients.find((client) => client.slug === clientSlug);
    if (bySlug) return bySlug.id;
  }

  if (session.clientId && clients.some((client) => client.id === session.clientId)) {
    return session.clientId;
  }

  if (clients.length === 1) return clients[0].id;
  return null;
}
```

### Fix 5 — Wrap `src/app/app/inbox/page.tsx` in a runtime-safe loader
Right now it can 500 on first render.

Recommended pattern:
- wrap all DB reads in one try/catch
- if failure: render `DataStateNotice` or `EmptyState` explaining “base indisponible / preview non configurée”

### Fix 6 — Return proper status codes from `/api/leads`
**Current problem**
- all exceptions => `400`

**Recommended behavior**
- validation error => `400`
- DB/config/runtime error => `500`

Example:

```ts
import { Prisma } from "@prisma/client";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const clientId = asOptionalString(body.clientId);

    if (!clientId) {
      return NextResponse.json({ error: "clientId is required" }, { status: 400 });
    }

    const result = await ingestLeadFromForm({ ... });
    return NextResponse.json({ ok: true, ... }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message.includes("requires at least a phone or an email")) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json(
      { error: "Runtime data access failure" },
      { status: 500 },
    );
  }
}
```

### Fix 7 — Add explicit env validation for runtime boot
Create `src/lib/server/env.ts`:

```ts
const required = ["DATABASE_URL"] as const;

for (const key of required) {
  if (!process.env[key]) {
    throw new Error(`Missing required env: ${key}`);
  }
}

export const env = {
  DATABASE_URL: process.env.DATABASE_URL!,
};
```

Then import it from DB bootstrap so failure is explicit and immediate.

This does not remove runtime errors, but it turns hidden preview breakage into an obvious configuration issue.

### Fix 8 — Clean `.env.example` to match actual runtime requirements
Current `.env.example` suggests Supabase/Resend/App URL are required for preview. They are not used by current runtime paths.

Recommended `.env.example` right now:

```env
DATABASE_URL=
```

If you want to keep future vars, split them:

```env
# required now
DATABASE_URL=

# reserved / future integration
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
RESEND_API_KEY=
APP_URL=
```

That avoids misleading Vercel env setup.

### Fix 9 — Prevent accidental preview writes against shared/prod data
At minimum:
- use a preview/staging DB
- label preview datasets clearly
- do not let previews hit prod DB

If needed, block writes on preview unless an explicit env is set:

```ts
const allowPreviewWrites = process.env.ALLOW_PREVIEW_WRITES === "true";
```

Then guard server actions/API if you want safer demos.

---

## 3) Quick wins en moins de 30 minutes

1. **Harden `/login`**
   - catch DB failure in `getDemoPersonas()`
   - always render at least admin demo access

2. **Harden `/app/inbox`**
   - wrap data loading in try/catch
   - show a clean “preview DB unavailable” state instead of 500

3. **Fix `/api/leads` status codes**
   - stop returning 400 for Prisma/runtime failures

4. **Trim `.env.example`**
   - make `DATABASE_URL` the only clearly required variable today

5. **Add a startup env check**
   - explicit error for missing `DATABASE_URL`

6. **Document DB requirement in README**
   - “Preview requires a reachable Postgres DB with Prisma schema applied”

7. **Commit migrations if they already exist elsewhere**
   - biggest reliability improvement if missing only from repo

---

## 4) Can the current preview be used or not?

## Verdict
**Usable only conditionally. Not safe as a general Vercel preview.**

### Preview can be used **only if all of this is true**
- `DATABASE_URL` is set in Vercel
- that DB is reachable from Vercel runtime
- that DB already has the exact Prisma schema/tables expected
- you accept that preview writes real records into that DB

### Preview should be considered **not reliably usable** if any of this is false
- env not configured
- DB schema not applied
- DB temporarily unavailable
- you need a preview that fails gracefully instead of 500ing on `/login` or `/app/inbox`

### Bottom line
Right now the preview is **demo-fragile**:
- build can pass
- homepage may load
- but core flows can still die at runtime from DB/config issues
- and diagnosis is made worse by misleading 400s and a login page that depends on DB

For a client-safe or team-safe preview, fix the P0 items first.
