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
  apiKey?: string;
  token?: string;
  baseUrl?: string;
  timeout?: number;
}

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

  list(filters?: TournamentFilters): Promise<TournamentPage> {
    return this.request('GET', '/data/tournaments', { query: filters });
  }

  get(idOrSlug: string): Promise<Tournament> {
    return this.request('GET', `/data/tournaments/${id(idOrSlug)}`);
  }

  getBracket(idOrSlug: string): Promise<Bracket> {
    return this.request('GET', `/data/tournaments/${id(idOrSlug)}/bracket`);
  }

  listMatches(idOrSlug: string, filters?: PageFilters): Promise<MatchPage> {
    return this.request('GET', `/data/tournaments/${id(idOrSlug)}/matches`, { query: filters });
  }

  listResults(idOrSlug: string, filters?: PageFilters): Promise<MatchResultPage> {
    return this.request('GET', `/data/tournaments/${id(idOrSlug)}/results`, { query: filters });
  }
}

class MatchesResource {
  constructor(private readonly request: Request) {}

  get(matchId: string): Promise<Match> {
    return this.request('GET', `/data/matches/${id(matchId)}`);
  }

  listEvents(matchId: string, filters?: MatchEventFilters): Promise<MatchEvent[]> {
    return this.request('GET', `/data/matches/${id(matchId)}/events`, { query: filters });
  }
}

class PlayersResource {
  constructor(private readonly request: Request) {}

  getStats(playerId: string, gameId: string): Promise<PlayerStats> {
    return this.request('GET', `/data/players/${id(playerId)}/stats`, { query: { gameId } });
  }

  getRating(playerId: string): Promise<GamerRating> {
    return this.request('GET', `/data/players/${id(playerId)}/gamer-rating`);
  }

  listRatings(filters?: PageFilters): Promise<GamerRatingPage> {
    return this.request('GET', '/data/ratings/gamer-rating', { query: filters });
  }
}

class TeamsResource {
  constructor(private readonly request: Request) {}

  get(teamId: string): Promise<Team> {
    return this.request('GET', `/data/teams/${id(teamId)}`);
  }
}

class WebhooksResource {
  constructor(private readonly request: Request) {}

  list(projectId: string): Promise<WebhookSubscription[]> {
    return this.call('GET', projectId);
  }

  create(projectId: string, dto: CreateWebhookDto): Promise<WebhookSubscriptionSecret> {
    return this.call('POST', projectId, '', dto);
  }

  update(projectId: string, webhookId: string, dto: UpdateWebhookDto): Promise<WebhookSubscription> {
    return this.call('PUT', projectId, `/${id(webhookId)}`, dto);
  }

  async delete(projectId: string, webhookId: string): Promise<void> {
    await this.call('DELETE', projectId, `/${id(webhookId)}`);
  }

  renewSecret(projectId: string, webhookId: string): Promise<{ secret: string }> {
    return this.call('POST', projectId, `/${id(webhookId)}/secret`);
  }

  test(projectId: string, webhookId: string, eventType?: string): Promise<WebhookTestResult> {
    return this.call('POST', projectId, `/${id(webhookId)}/test`, eventType ? { eventType } : {});
  }

  listDeliveries(projectId: string, webhookId: string): Promise<WebhookDelivery[]> {
    return this.call('GET', projectId, `/${id(webhookId)}/deliveries`);
  }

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

  create(projectId: string, dto: CreateApiKeyDto): Promise<ApiKeySecret> {
    return this.request('POST', `/projects/${id(projectId)}/developer/api-keys`, { body: dto });
  }

  async revoke(projectId: string, keyId: string, reason?: string): Promise<void> {
    await this.request('DELETE', `/projects/${id(projectId)}/developer/api-keys/${id(keyId)}`, {
      body: reason ? { reason } : {},
    });
  }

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
