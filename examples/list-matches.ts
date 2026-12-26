/** Prints the results of a tournament. The key needs the scopes read:tournaments and read:matches. */
import { TournamentSuiteClient } from '@tournamentsuite/sdk';

const client = new TournamentSuiteClient({ apiKey: process.env.TS_API_KEY });

async function main() {
  const { tournaments } = await client.tournaments.list({ status: 'completed', limit: 10 });
  // The matches of a locked tournament are private.
  const tournament = tournaments.find(({ locked }) => !locked);
  if (!tournament) return;

  console.log(tournament.name);
  const { results, total } = await client.tournaments.listResults(tournament.id, { limit: 100 });
  console.log(`${total} matches`);
  for (const match of results) {
    const names = [match.participant1, match.participant2].map((side) => side?.displayName ?? 'open');
    console.log(`  Round ${match.round}: ${names.join(' - ')}  ${match.score1 ?? 0}:${match.score2 ?? 0}  ${match.status}`);
  }
}

main().catch(console.error);
