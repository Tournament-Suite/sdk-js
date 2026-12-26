# @tournamentsuite/sdk

Official TypeScript SDK for the [Tournament Suite](https://tournamentsuite.com) API. Runs in Node.js 20 or newer.

## Install

```bash
npm install @tournamentsuite/sdk
```

## Quickstart

Make a key for your project in the [Developer Portal](https://tournamentsuite.com/developer). Keep it on your server: never put it into a web page or an app.

```ts
import { TournamentSuiteClient } from '@tournamentsuite/sdk';

const client = new TournamentSuiteClient({ apiKey: process.env.TS_API_KEY });

const { tournaments, total } = await client.tournaments.list({ gameId: 'cs2', limit: 10 });
const { results } = await client.tournaments.listResults(tournaments[0].id);
```

## Two ways to sign in

| Setting | What it is | What it is for |
|---|---|---|
| `apiKey` | a key of your project | reading tournaments, matches, players and teams, live events |
| `token` | the access token of a signed-in owner or admin | managing webhooks and API keys |

You can give both. A call without the one it needs fails before anything is sent.

## Calls

| Resource | Methods | Scope of the key |
|---|---|---|
| `client.tournaments` | `list`, `get`, `getBracket` | `read:tournaments` |
| | `listMatches`, `listResults` | `read:matches` |
| `client.matches` | `get`, `listEvents` | `read:matches` |
| `client.players` | `getStats`, `getRating`, `listRatings` | `read:player_stats` |
| `client.teams` | `get` | `read:teams` |
| `client.webhooks` | `list`, `create`, `update`, `delete`, `renewSecret`, `test`, `listDeliveries`, `redeliver` | `token` |
| `client.apiKeys` | `list`, `create`, `rotate`, `revoke` | `token` |

Lists take `page` and `limit` (at most 100) and answer with the entries and their `total`. The bracket, matches and results of a tournament with `locked: true` are private and answer with status 403.

## Errors

```ts
import { TournamentSuiteError } from '@tournamentsuite/sdk';

try {
  await client.tournaments.get('unknown');
} catch (error) {
  if (error instanceof TournamentSuiteError && error.status === 404) console.log('No such tournament');
  else throw error;
}
```

`error.requestId` helps our support to find the request.

## Live events

```ts
import { TournamentSuiteRealtime } from '@tournamentsuite/sdk';

const realtime = new TournamentSuiteRealtime({ apiKey: process.env.TS_API_KEY! }); // scope stream:match_events
realtime.onEvent((event) => console.log(event.type, event.matchId, event.payload));
realtime.onError((error) => console.error(error.message));
realtime.subscribeTournament('TOURNAMENT_ID');
```

It connects again by itself after a lost connection. Read what you missed with `client.matches.listEvents`.

## Webhooks

```ts
import { parseWebhook } from '@tournamentsuite/sdk';

// Express: the signature covers the raw body, so do not parse it before
app.post('/webhooks/ts', express.raw({ type: 'application/json' }), (req, res) => {
  const event = parseWebhook(
    req.body.toString(),
    {
      'x-ts-timestamp': req.headers['x-ts-timestamp'] as string,
      'x-ts-signature': req.headers['x-ts-signature'] as string,
    },
    process.env.TS_WEBHOOK_SECRET!,
  );
  if (event.event === 'match.completed') console.log(event.data);
  res.sendStatus(200);
});
```

`parseWebhook` throws when the signature is wrong or the event is older than 5 minutes.

## Coming from 1.0.0

1.0.0 sent API keys in a way the API does not accept and had calls that do not exist. 2.0.0 has only calls that were run against the API.

## Links

- [API documentation](https://github.com/Tournament-Suite/api-docs)
- [Webhook examples](https://github.com/Tournament-Suite/webhook-examples)
- [Developer Portal](https://tournamentsuite.com/developer)
