# Stack Decision - draft

## Recommandation
- Frontend/App: Next.js
- Backend/API: Next.js + route handlers au départ
- Database: Postgres
- ORM: Prisma ou Drizzle
- Auth: solution simple type Better Auth / Clerk / Lucia selon préférence finale
- Deploy: Vercel au départ
- Email: Resend
- SMS/Téléphonie: Twilio au départ
- Analytics: PostHog ou simple analytics légère

## Pourquoi
- vitesse de build
- écosystème simple
- bon compromis entre scalabilité et rapidité
- faible friction pour itérer
