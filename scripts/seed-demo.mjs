import 'dotenv/config';
import pg from 'pg';

const { Client } = pg;
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error('DATABASE_URL missing');
  process.exit(1);
}

const db = new Client({ connectionString, ssl: { rejectUnauthorized: false } });

function slugId(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

async function upsertClient({ slug, name, trade, serviceArea, phone, email, averageLeadValue }) {
  const id = slugId('client');
  const existing = await db.query('select id from clients where slug = $1 limit 1', [slug]);
  if (existing.rows[0]) {
    await db.query(
      `update clients
       set name=$2, trade=$3, service_area=$4, phone=$5, email=$6, average_lead_value=$7, status='active', onboarding_status='ready', updated_at=now()
       where slug=$1`,
      [slug, name, trade, serviceArea, phone, email, averageLeadValue],
    );
    return existing.rows[0].id;
  }
  await db.query(
    `insert into clients (id, name, slug, trade, service_area, phone, email, average_lead_value, status, onboarding_status, created_at, updated_at)
     values ($1,$2,$3,$4,$5,$6,$7,$8,'active','ready',now(),now())`,
    [id, name, slug, trade, serviceArea, phone, email, averageLeadValue],
  );
  return id;
}

async function upsertIntake(clientId, data) {
  const existing = await db.query('select id from intakes where client_id = $1 order by created_at asc limit 1', [clientId]);
  if (existing.rows[0]) {
    await db.query(
      `update intakes set status='ready', completion_score=100, business_summary=$2, services_json=$3, areas_json=$4, proof_json=$5, offers_json=$6, updated_at=now() where id=$1`,
      [existing.rows[0].id, data.summary, JSON.stringify(data.services), JSON.stringify(data.areas), JSON.stringify(data.proofs), JSON.stringify(data.offers)],
    );
    return existing.rows[0].id;
  }
  const id = `${clientId}-intake`;
  await db.query(
    `insert into intakes (id, client_id, status, completion_score, business_summary, services_json, areas_json, proof_json, offers_json, created_at, updated_at)
     values ($1,$2,'ready',100,$3,$4::jsonb,$5::jsonb,$6::jsonb,$7::jsonb,now(),now())`,
    [id, clientId, data.summary, JSON.stringify(data.services), JSON.stringify(data.areas), JSON.stringify(data.proofs), JSON.stringify(data.offers)],
  );
  return id;
}

async function upsertSite(clientId, { siteName, subdomain }) {
  const existing = await db.query('select id from sites where subdomain = $1 limit 1', [subdomain]);
  if (existing.rows[0]) {
    await db.query(
      `update sites set client_id=$2, site_name=$3, status='preview', deployment_url=$4, updated_at=now() where subdomain=$1`,
      [subdomain, clientId, siteName, `https://${subdomain}.preview.leadbtp.local`],
    );
    return existing.rows[0].id;
  }
  const id = slugId('site');
  await db.query(
    `insert into sites (id, client_id, site_name, subdomain, status, deployment_url, created_at, updated_at)
     values ($1,$2,$3,$4,'preview',$5,now(),now())`,
    [id, clientId, siteName, subdomain, `https://${subdomain}.preview.leadbtp.local`],
  );
  return id;
}

async function upsertAutomation(clientId, type, settings = {}) {
  const existing = await db.query('select id from automations where client_id = $1 and type = $2 limit 1', [clientId, type]);
  if (existing.rows[0]) {
    await db.query('update automations set enabled=true, settings_json=$3::jsonb, updated_at=now() where id=$1', [existing.rows[0].id, type, JSON.stringify(settings)]);
    return existing.rows[0].id;
  }
  const id = slugId('aut');
  await db.query(
    `insert into automations (id, client_id, type, enabled, settings_json, created_at, updated_at)
     values ($1,$2,$3,true,$4::jsonb,now(),now())`,
    [id, clientId, type, JSON.stringify(settings)],
  );
  return id;
}

async function createLeadScenario({ clientId, siteId, slug, fullName, phone, email, serviceRequested, message, postcode, pipelineStage, leadStatus, estimatedValue, quotedAmount = null, wonAmount = null }) {
  const contactId = `${slug}-${phone.replace(/\D/g, '')}`;
  await db.query(
    `insert into contacts (id, client_id, full_name, phone, email, source_first, created_at, updated_at)
     values ($1,$2,$3,$4,$5,'website_form',now(),now())
     on conflict (id) do update set client_id=excluded.client_id, full_name=excluded.full_name, phone=excluded.phone, email=excluded.email, updated_at=now()`,
    [contactId, clientId, fullName, phone, email],
  );

  const leadId = `${slug}-${serviceRequested.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  await db.query(
    `insert into leads (id, client_id, site_id, contact_id, source, status, pipeline_stage, service_requested, message, postcode, estimated_value, quoted_amount, won_amount, quote_sent_at, won_at, lost_at, created_at, updated_at)
     values ($1,$2,$3,$4,'website_form',$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,now(),now())
     on conflict (id) do update set status=excluded.status, pipeline_stage=excluded.pipeline_stage, service_requested=excluded.service_requested, message=excluded.message, postcode=excluded.postcode, estimated_value=excluded.estimated_value, quoted_amount=excluded.quoted_amount, won_amount=excluded.won_amount, quote_sent_at=excluded.quote_sent_at, won_at=excluded.won_at, lost_at=excluded.lost_at, updated_at=now()`,
    [leadId, clientId, siteId, contactId, leadStatus, pipelineStage, serviceRequested, message, postcode, estimatedValue, quotedAmount, wonAmount,
      ['quote_sent', 'waiting', 'won'].includes(pipelineStage) ? new Date() : null,
      pipelineStage === 'won' ? new Date() : null,
      pipelineStage === 'lost' ? new Date() : null,
    ],
  );

  const conversationId = `${leadId}-conversation`;
  await db.query(
    `insert into conversations (id, client_id, contact_id, lead_id, channel, status, last_message_at, created_at, updated_at)
     values ($1,$2,$3,$4,'form','open',now(),now(),now())
     on conflict (id) do update set last_message_at=now(), updated_at=now()`,
    [conversationId, clientId, contactId, leadId],
  );

  await db.query(
    `insert into messages (id, conversation_id, client_id, contact_id, channel, direction, body, status, created_at)
     values ($1,$2,$3,$4,'form','inbound',$5,'received',now())
     on conflict (id) do nothing`,
    [`${conversationId}-inbound`, conversationId, clientId, contactId, `${serviceRequested} · ${message}`],
  );

  if (pipelineStage !== 'new') {
    await db.query(
      `insert into messages (id, conversation_id, client_id, contact_id, channel, direction, body, status, created_at)
       values ($1,$2,$3,$4,'form','outbound',$5,'sent',now())
       on conflict (id) do nothing`,
      [`${conversationId}-outbound`, conversationId, clientId, contactId, 'Bonjour, devis prêt ou rappel planifié.'],
    );
  }

  return { leadId, conversationId };
}

async function main() {
  await db.connect();

  const toitureClientId = await upsertClient({
    slug: 'dubois-couverture',
    name: 'Dubois Couverture',
    trade: 'Couvreur',
    serviceArea: 'Nantes',
    phone: '+33611223344',
    email: 'contact@dubois-couverture.demo',
    averageLeadValue: 1850,
  });
  await upsertIntake(toitureClientId, {
    summary: 'Entreprise familiale spécialisée toiture, zinguerie et urgences fuite sur Nantes et sa périphérie.',
    services: ['Réparation fuite', 'Remplacement toiture', 'Nettoyage + démoussage'],
    areas: ['Nantes', 'Rezé', 'Saint-Herblain'],
    proofs: ['4 avis Google 5★', 'Photos avant/après toiture', 'Garantie décennale'],
    offers: ['Devis sous 24h', 'Intervention rapide en cas de fuite'],
  });
  const toitureSiteId = await upsertSite(toitureClientId, { siteName: 'Dubois Couverture Nantes', subdomain: 'dubois-couverture' });
  const missedCallAutId = await upsertAutomation(toitureClientId, 'missed_call_sms');
  const quoteAutId = await upsertAutomation(toitureClientId, 'quote_followup', { delayHours: 24 });

  const elecClientId = await upsertClient({
    slug: 'roche-elec',
    name: 'Roche Élec',
    trade: 'Électricien',
    serviceArea: 'Cholet',
    phone: '+33655667788',
    email: 'contact@roche-elec.demo',
    averageLeadValue: 1450,
  });
  await upsertIntake(elecClientId, {
    summary: 'Dépannage et rénovation électrique, tableau, conformité et domotique simple.',
    services: ['Dépannage électrique', 'Remise aux normes', 'Pose borne de recharge'],
    areas: ['Cholet', 'Mortagne-sur-Sèvre'],
    proofs: ['Certifications à jour', 'Avis clients récents', 'Photos chantier'],
    offers: ['Intervention rapide', 'Diagnostic clair avant travaux'],
  });
  const elecSiteId = await upsertSite(elecClientId, { siteName: 'Roche Élec Cholet', subdomain: 'roche-elec' });
  await upsertAutomation(elecClientId, 'missed_call_sms');
  await upsertAutomation(elecClientId, 'quote_followup', { delayHours: 24 });

  const s1 = await createLeadScenario({ clientId: toitureClientId, siteId: toitureSiteId, slug: 'dubois-couverture', fullName: 'Jean Martin', phone: '+33612345678', email: 'jean@example.com', serviceRequested: 'Réparation fuite', message: 'Fuite après gros vent, besoin d’un devis rapide.', postcode: '44000', pipelineStage: 'new', leadStatus: 'new', estimatedValue: 1200 });
  const s2 = await createLeadScenario({ clientId: toitureClientId, siteId: toitureSiteId, slug: 'dubois-couverture', fullName: 'Sophie Laurent', phone: '+33699887766', email: 'sophie@example.com', serviceRequested: 'Remplacement toiture', message: 'Maison de 110m2, devis déjà demandé.', postcode: '44100', pipelineStage: 'quote_sent', leadStatus: 'contacted', estimatedValue: 7800, quotedAmount: 8200 });
  await createLeadScenario({ clientId: toitureClientId, siteId: toitureSiteId, slug: 'dubois-couverture', fullName: 'Patrick Moreau', phone: '+33644332211', email: 'patrick@example.com', serviceRequested: 'Nettoyage + démoussage', message: 'Souhaite planifier avant l’été.', postcode: '44800', pipelineStage: 'won', leadStatus: 'qualified', estimatedValue: 900, quotedAmount: 950, wonAmount: 950 });
  await createLeadScenario({ clientId: elecClientId, siteId: elecSiteId, slug: 'roche-elec', fullName: 'Amélie Bernard', phone: '+33688776655', email: 'amelie@example.com', serviceRequested: 'Dépannage électrique', message: 'Panne tableau depuis ce matin.', postcode: '49300', pipelineStage: 'new', leadStatus: 'new', estimatedValue: 350 });

  await db.query(
    `insert into automation_logs (id, automation_id, client_id, lead_id, conversation_id, status, reason, scheduled_for, dedupe_key, payload_json, created_at)
     values ($1,$2,$3,$4,$5,'scheduled',$6,$7,$8,$9::jsonb,now())
     on conflict (dedupe_key) do nothing`,
    [slugId('alog'), quoteAutId, toitureClientId, s2.leadId, s2.conversationId, 'Seed demo quote follow-up', new Date(Date.now() + 24 * 60 * 60 * 1000), `quote_followup:${toitureClientId}:${s2.leadId}:seed`, JSON.stringify({ seeded: true, stage: 'quote_sent' })],
  );

  await db.query(
    `insert into automation_logs (id, automation_id, client_id, lead_id, conversation_id, status, reason, executed_at, dedupe_key, payload_json, created_at)
     values ($1,$2,$3,$4,$5,'sent',$6,now(),$7,$8::jsonb,now())
     on conflict (dedupe_key) do nothing`,
    [slugId('alog'), missedCallAutId, toitureClientId, s1.leadId, s1.conversationId, 'Seed demo missed call preview', `missed_call_sms:${toitureClientId}:${s1.leadId}:seed`, JSON.stringify({ seeded: true, type: 'missed_call_sms' })],
  );

  console.log('Demo seed ready');
  console.log('Clients: dubois-couverture, roche-elec');
  console.log('Public preview examples: /?client=dubois-couverture and /?client=roche-elec');
  console.log('Artisan preview: /app, /app/leads, /app/pipeline, /app/inbox');

  await db.end();
}

main().catch(async (error) => {
  console.error(error);
  try { await db.end(); } catch {}
  process.exit(1);
});
