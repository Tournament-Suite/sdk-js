import { TournamentSuiteRealtime } from '@tournamentsuite/sdk';

const realtime = new TournamentSuiteRealtime({ apiKey: process.env.TS_API_KEY! });

realtime.onConnect(() => console.log('Connected'));
realtime.onDisconnect((reason) => console.log('Disconnected:', reason));
realtime.onError((error) => console.error('Refused:', error.message));
realtime.onEvent((event) => console.log(event.timestamp, event.type, event.matchId, event.payload));

realtime.subscribeTournament(process.env.TS_TOURNAMENT_ID!);
