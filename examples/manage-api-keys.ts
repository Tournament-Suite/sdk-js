import { TournamentSuiteClient } from '@tournamentsuite/sdk';

const client = new TournamentSuiteClient({ token: process.env.TS_TOKEN });
const PROJECT_ID = process.env.TS_PROJECT_ID!;

async function main() {
  const key = await client.apiKeys.create(PROJECT_ID, {
    name: 'Read-only integration',
    scopes: ['read:tournaments', 'read:matches'],
    expiresInDays: 90,
  });
  console.log(`Created ${key.keyPrefix}…`);

  const rotated = await client.apiKeys.rotate(PROJECT_ID, key.id);
  console.log(`Renewed as ${rotated.keyPrefix}…; the first one no longer works`);

  await client.apiKeys.revoke(PROJECT_ID, rotated.id, 'Example finished');
  console.log(`${(await client.apiKeys.list(PROJECT_ID)).length} keys in the project`);
}

main().catch(console.error);
