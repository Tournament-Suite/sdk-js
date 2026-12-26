import type {
  ApiKey,
  ApiKeySecret,
  Bracket,
  CreateApiKeyDto,
  CreateWebhookDto,
  GamerRating,
  GamerRatingPage,
  Match,
  MatchEvent,
  MatchEventFilters,
  MatchPage,
  MatchResultPage,
  PageFilters,
  PlayerStats,
  Team,
  Tournament,
  TournamentFilters,
  TournamentPage,
  UpdateWebhookDto,
  WebhookDelivery,
  WebhookSubscription,
  WebhookSubscriptionSecret,
  WebhookTestResult,
} from './types/index.js';

const DEFAULT_BASE_URL = 'https://api.tournamentsuite.com/api/v1';

export interface TournamentSuiteClientConfig {
  /** A key of your project (Developer Portal). It reads tournaments, matches, players, teams and ratings. */
  apiKey?: string;
  /** The access token of a signed-in owner or admin of the project. It manages webhooks and API keys. */
  token?: string;
  baseUrl?: string;
  /** Milliseconds until a request is given up (default: 30 000). */
  timeout?: number;
}

/** The API refused a request. `status` is the HTTP status, `code` the reason, `requestId` helps our support. */
export class TournamentSuiteError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
    readonly requestId?: string,
  ) {
    super(message);
    this.name = 'TournamentSuiteError';
  }
}

type Query = object;
type Request = <T>(method: string, path: string, options?: { query?: Query; body?: unknown }) => Promise<T>;

const id = encodeURIComponent;

class TournamentsResource {
  constructor(private readonly request: Request) {}

  /** Tournaments of your project. Needs the scope `read:tournaments`. */
  list(filters?: TournamentFilters): Promise<TournamentPage> {
    return this.request('GET', '/data/tournaments', { query: filters });
  }

  get(idOrSlug: string): Promise<Tournament> {
    return this.request('GET', `/data/tournaments/${id(idOrSlug)}`);
  }

  /** Refused with 404 as long as the tournament has no bracket. */
  getBracket(idOrSlug: string): Promise<Bracket> {
    return this.request('GET', `/data/tournaments/${id(idOrSlug)}/bracket`);
  }

  /** Needs the scope `read:matches`. */
  listMatches(idOrSlug: string, filters?: PageFilters): Promise<MatchPage> {
    return this.request('GET', `/data/tournaments/${id(idOrSlug)}/matches`, { query: filters });
  }

  /** Scores and winners only. Needs the scope `read:matches`. */
  listResults(idOrSlug: string, filters?: PageFilters): Promise<MatchResultPage> {
    return this.request('GET', `/data/tournaments/${id(idOrSlug)}/results`, { query: filters });
  }
}

class MatchesResource {
  constructor(private readonly request: Request) {}

  /** Needs the scope `read:matches`. */
  get(matchId: string): Promise<Match> {
    return this.request('GET', `/data/matches/${id(matchId)}`);
  }

  /** What happened in the match, newest first. A private match has none. */
  listEvents(matchId: string, filters?: MatchEventFilters): Promise<MatchEvent[]> {
    return this.request('GET', `/data/matches/${id(matchId)}/events`, { query: filters });
  }
}

class PlayersResource {
  constructor(private readonly request: Request) {}

  /** Needs the scope `read:player_stats`. `gameId` is the game, for example `cs2`. */
  getStats(playerId: string, gameId: string): Promise<PlayerStats> {
    return this.request('GET', `/data/players/${id(playerId)}/stats`, { query: { gameId } });
  }

  getRating(playerId: string): Promise<GamerRating> {
    return this.request('GET', `/data/players/${id(playerId)}/gamer-rating`);
  }

  /** The best players over all games. */
  listRatings(filters?: PageFilters): Promise<GamerRatingPage> {
    return this.request('GET', '/data/ratings/gamer-rating', { query: filters });
  }
}

class TeamsResource {
  constructor(private readonly request: Request) {}

  /** Needs the scope `read:teams`. */
  get(teamId: string): Promise<Team> {
    return this.request('GET', `/data/teams/${id(teamId)}`);
  }
}

class WebhooksResource {
  constructor(private readonly request: Request) {}

  list(projectId: string): Promise<WebhookSubscription[]> {
    return this.call('GET', projectId);
  }

  /** The answer is the only place where the signing `secret` is shown. */
  create(projectId: string, dto: CreateWebhookDto): Promise<WebhookSubscriptionSecret> {
    return this.call('POST', projectId, '', dto);
  }

  update(projectId: string, webhookId: string, dto: UpdateWebhookDto): Promise<WebhookSubscription> {
    return this.call('PUT', projectId, `/${id(webhookId)}`, dto);
  }

  async delete(projectId: string, webhookId: string): Promise<void> {
    await this.call('DELETE', projectId, `/${id(webhookId)}`);
  }

  /** Makes a new signing secret; the old one stops working at once. */
  renewSecret(projectId: string, webhookId: string): Promise<{ secret: string }> {
    return this.call('POST', projectId, `/${id(webhookId)}/secret`);
  }

  /** Sends a signed sample now. */
  test(projectId: string, webhookId: string, eventType?: string): Promise<WebhookTestResult> {
    return this.call('POST', projectId, `/${id(webhookId)}/test`, eventType ? { eventType } : {});
  }

  /** The newest 50 deliveries. */
  listDeliveries(projectId: string, webhookId: string): Promise<WebhookDelivery[]> {
    return this.call('GET', projectId, `/${id(webhookId)}/deliveries`);
  }

  /** Sends an event again whose delivery has `failed`. */
  async redeliver(projectId: string, webhookId: string, deliveryId: string): Promise<void> {
    await this.call('POST', projectId, `/${id(webhookId)}/deliveries/${id(deliveryId)}/redeliver`);
  }

  private call<T>(method: string, projectId: string, path = '', body?: unknown): Promise<T> {
    return this.request(method, `/projects/${id(projectId)}/developer/webhooks${path}`, { body });
  }
}

class ApiKeysResource {
  constructor(private readonly request: Request) {}

  list(projectId: string): Promise<ApiKey[]> {
    return this.request('GET', `/projects/${id(projectId)}/developer/api-keys`);
  }

  /** The answer is the only place where the key itself (`secret`) is shown. */
  create(projectId: string, dto: CreateApiKeyDto): Promise<ApiKeySecret> {
    return this.request('POST', `/projects/${id(projectId)}/developer/api-keys`, { body: dto });
  }

  async revoke(projectId: string, keyId: string, reason?: string): Promise<void> {
    await this.request('DELETE', `/projects/${id(projectId)}/developer/api-keys/${id(keyId)}`, {
      body: reason ? { reason } : {},
    });
  }

  /** Makes a new key with the same scopes and revokes the old one. */
  rotate(projectId: string, keyId: string): Promise<ApiKeySecret> {
    return this.request('POST', `/projects/${id(projectId)}/developer/api-keys/${id(keyId)}/rotate`);
  }
}

export class TournamentSuiteClient {
  readonly tournaments: TournamentsResource;
  readonly matches: MatchesResource;
  readonly players: PlayersResource;
  readonly teams: TeamsResource;
  readonly webhooks: WebhooksResource;
  readonly apiKeys: ApiKeysResource;

  private readonly baseUrl: string;
  private readonly timeout: number;

  constructor(private readonly config: TournamentSuiteClientConfig) {
    if (!config.apiKey && !config.token) {
      throw new Error('TournamentSuiteClient requires apiKey or token');
    }
    this.baseUrl = (config.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, '');
    this.timeout = config.timeout ?? 30_000;

    const withKey: Request = (method, path, options) => this.send('apiKey', method, path, options);
    const withToken: Request = (method, path, options) => this.send('token', method, path, options);
    this.tournaments = new TournamentsResource(withKey);
    this.matches = new MatchesResource(withKey);
    this.players = new PlayersResource(withKey);
    this.teams = new TeamsResource(withKey);
    this.webhooks = new WebhooksResource(withToken);
    this.apiKeys = new ApiKeysResource(withToken);
  }

  private async send<T>(
    credential: 'apiKey' | 'token',
    method: string,
    path: string,
    options: { query?: Query; body?: unknown } = {},
  ): Promise<T> {
    const secret = this.config[credential];
    if (!secret) throw new Error(`${method} ${path} requires ${credential}`);
    const url = new URL(`${this.baseUrl}${path}`);
    for (const [name, value] of Object.entries(options.query ?? {})) {
      if (value !== undefined) url.searchParams.set(name, String(value));
    }

    const response = await fetch(url, {
      method,
      headers: {
        ...(credential === 'apiKey' ? { 'x-api-key': secret } : { Authorization: `Bearer ${secret}` }),
        ...(options.body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: AbortSignal.timeout(this.timeout),
    });
    const answer = (await response.json().catch(() => null)) as {
      data?: T;
      error?: { code?: string; message?: string };
      metadata?: { requestId?: string };
    } | null;
    if (!response.ok) {
      throw new TournamentSuiteError(
        answer?.error?.message ?? `${method} ${path} failed with status ${response.status}`,
        response.status,
        answer?.error?.code,
        answer?.metadata?.requestId,
      );
    }
    return answer?.data as T;
  }
}
