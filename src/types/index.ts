export type WebhookDeliveryStatus = 'pending' | 'delivered' | 'failed';

export interface PageFilters {
  /** Starts at 1. */
  page?: number;
  /** At most 100 (default: 25). */
  limit?: number;
}

export interface TournamentFilters extends PageFilters {
  /** The game, for example `cs2`. */
  gameId?: string;
  status?: string;
}

export interface MatchEventFilters extends PageFilters {
  gameId?: string;
  /** ISO 8601, both ends included. */
  from?: string;
  to?: string;
}

interface Page {
  total: number;
  page: number;
  limit: number;
}

/** A tournament in a list. */
export interface TournamentSummary {
  id: string;
  slug: string;
  name: string;
  description?: string | null;
  game: string;
  disciplineId: string;
  format: string;
  type: string;
  status: string;
  organizerId: string;
  organizerName?: string;
  participantCount: number;
  maxParticipants: number;
  entryFee: number;
  prizePool: number;
  currency: string;
  region?: string | null;
  timezone?: string | null;
  isPublic: boolean;
  /** The bracket, matches and results of a locked tournament are private. */
  locked: boolean;
  startDate: string;
  registrationStartDate?: string | null;
  registrationDeadline?: string | null;
  bannerUrl?: string | null;
  createdAt: string;
}

/** One tournament; it has more fields than these. */
export interface Tournament {
  id: string;
  slug: string;
  name: string;
  description?: string | null;
  game: string;
  disciplineId: string;
  format: string;
  type: string;
  status: string;
  minParticipants: number;
  maxParticipants: number;
  participantCount: number;
  checkedInCount: number;
  entryFee: number;
  prizePool: number;
  region?: string | null;
  timezone?: string | null;
  isPublic: boolean;
  locked: boolean;
  startDate: string;
  endDate?: string | null;
  completedAt?: string | null;
  registrationStartDate?: string | null;
  registrationDeadline?: string | null;
  organizerId: string;
  organizer?: { id: string; name: string; slug: string; verified: boolean };
  createdAt: string;
  updatedAt: string;
}

export interface TournamentPage extends Page {
  tournaments: TournamentSummary[];
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

/** Its fields depend on the format of the tournament. */
export type Bracket = Record<string, unknown>;

export interface MatchParticipant {
  id: string;
  displayName: string;
  avatarUrl?: string | null;
  userId?: string | null;
  username?: string | null;
}

export interface Match {
  id: string;
  tournament?: { id: string; name: string; slug?: string };
  round: number;
  position: number;
  /** For example `bo3`. */
  format?: string | null;
  status: string;
  participant1?: MatchParticipant | null;
  participant2?: MatchParticipant | null;
  participant1Score?: number | null;
  participant2Score?: number | null;
  winner?: MatchParticipant | null;
  streamUrl?: string | null;
  scheduledTime?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MatchPage extends Page {
  matches: Match[];
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
}

export interface MatchResult {
  matchId: string;
  tournamentId: string;
  status: string;
  round: number;
  position: number;
  score1?: number;
  score2?: number;
  winnerId?: string;
  participant1?: { id: string; displayName: string };
  participant2?: { id: string; displayName: string };
  scheduledTime?: string;
  completedAt?: string;
}

export interface MatchResultPage extends Page {
  results: MatchResult[];
}

export interface MatchEvent<T = Record<string, unknown>> {
  eventId: string;
  gameId: string;
  matchId?: string;
  tournamentId?: string;
  tenantId?: string;
  timestamp: string;
  type: string;
  version: string;
  payload: T;
}

/** `stats` is empty when the player keeps their numbers private or the game has none. */
export interface PlayerStats {
  stats: {
    game?: string;
    matchesPlayed?: number;
    wins?: number;
    winRate?: number;
    mapsPlayed?: number;
    kills?: number;
    deaths?: number;
    assists?: number;
    kd?: number;
    headshotPct?: number;
    adr?: number;
    tournamentsPlayed?: number;
    tournamentWins?: number;
  };
  maps: Record<string, unknown>[];
}

export interface GamerRating {
  userId: string;
  compositeScore: number;
  tier: string;
  topDiscipline: string;
  disciplineBreakdown: { discipline: string; rating: number; weight: number }[];
  updatedAt: string;
}

export interface GamerRatingEntry {
  rank: number;
  userId: string;
  username: string;
  displayName?: string;
  avatarUrl?: string | null;
  compositeScore: number;
  tier: string;
  topDiscipline: string;
  countryCode?: string | null;
}

export interface GamerRatingPage extends Page {
  entries: GamerRatingEntry[];
}

export interface Team {
  id: string;
  name: string;
  tag: string;
  slug: string;
  displayName?: string;
  description?: string | null;
  logoUrl?: string | null;
  bannerUrl?: string | null;
  discipline?: string | null;
  region?: string | null;
  status: string;
  verifiedStatus: boolean;
  isRecruiting: boolean;
  members: {
    userId: string;
    role: string;
    username: string;
    displayName?: string;
    avatarUrl?: string | null;
    joinedAt: string;
  }[];
  statistics?: {
    totalTournaments: number;
    tournamentsWon: number;
    totalMatches: number;
    matchesWon: number;
    winRate: number;
  };
  createdAt: string;
  updatedAt: string;
}

export interface ApiKey {
  id: string;
  projectId: string;
  name: string;
  keyPrefix: string;
  keyHint?: string;
  scopes: string[];
  status: string;
  createdAt: string;
  expiresAt: string | null;
  lastUsedAt: string | null;
}

export interface ApiKeySecret extends ApiKey {
  secret: string;
  rotatedFromKeyId?: string;
}

export type ApiKeyScope =
  | 'read:tournaments'
  | 'read:matches'
  | 'read:player_stats'
  | 'read:teams'
  | 'stream:match_events'
  | 'anticheat:session.write'
  | 'anticheat:detections.read'
  | 'anticheat:evidence.write';

export interface CreateApiKeyDto {
  name: string;
  scopes: ApiKeyScope[];
  expiresInDays?: number;
}

export interface WebhookSubscription {
  id: string;
  projectId?: string;
  name: string;
  url: string;
  description?: string;
  events: string[];
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

/** `secret` signs the events; it is shown only once. */
export interface WebhookSubscriptionSecret extends WebhookSubscription {
  secret: string;
}

export interface CreateWebhookDto {
  name: string;
  url: string;
  events: string[];
  description?: string;
  secret?: string;
}

export interface UpdateWebhookDto {
  name?: string;
  url?: string;
  events?: string[];
  description?: string;
  secret?: string;
  active?: boolean;
}

export interface WebhookDelivery {
  id: string;
  subscriptionId: string;
  eventType: string;
  status: WebhookDeliveryStatus;
  attemptCount: number;
  maxAttempts: number;
  statusCode: number | null;
  durationMs: number | null;
  errorMessage: string | null;
  createdAt: string;
  deliveredAt: string | null;
  nextRetryAt: string | null;
  requestBody: Record<string, unknown>;
}

export interface WebhookTestResult {
  success: boolean;
  statusCode?: number;
  durationMs?: number;
  errorMessage?: string;
}
