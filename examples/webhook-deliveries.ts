import { TournamentSuiteClient } from '@tournamentsuite/sdk';

const client = new TournamentSuiteClient({ token: process.env.TS_TOKEN });
const PROJECT_ID = 'YOUR_PROJECT_ID';
const WEBHOOK_ID = 'YOUR_WEBHOOK_ID';

async function checkDeliveries() {
  const deliveries = await client.webhooks.listDeliveries(PROJECT_ID, WEBHOOK_ID);

  const troubled = deliveries.filter(d => d.status !== 'delivered' && d.errorMessage);

  console.log(`Total: ${deliveries.length} | Not delivered: ${troubled.length}`);

  for (const d of troubled) {
    console.log(`  ${d.eventType} [${d.id}] attempt ${d.attemptCount}/${d.maxAttempts}: ${d.errorMessage}`);
    if (d.nextRetryAt) console.log(`    Next attempt: ${d.nextRetryAt}`);
    if (d.status === 'failed') await client.webhooks.redeliver(PROJECT_ID, WEBHOOK_ID, d.id);
  }
}

checkDeliveries().catch(console.error);