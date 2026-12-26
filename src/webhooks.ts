import crypto from 'crypto';

/** Every event a webhook can subscribe to. */
export const WebhookEventType = {
  TOURNAMENT_CREATED: 'tournament.created',
  TOURNAMENT_UPDATED: 'tournament.updated',
  TOURNAMENT_PUBLISHED: 'tournament.published',
  TOURNAMENT_STARTED: 'tournament.started',
  TOURNAMENT_COMPLETED: 'tournament.completed',
  TOURNAMENT_CANCELLED: 'tournament.cancelled',
  REGISTRATION_OPENED: 'registration.opened',
  REGISTRATION_CLOSED: 'registration.closed',
  MATCH_CREATED: 'match.created',
  MATCH_STARTED: 'match.started',
  MATCH_COMPLETED: 'match.completed',
  MATCH_FORFEITED: 'match.forfeited',
  MATCH_CANCELLED: 'match.cancelled',
  PARTICIPANT_REGISTERED: 'participant.registered',
  PARTICIPANT_APPROVED: 'participant.approved',
  PARTICIPANT_REJECTED: 'participant.rejected',
  PARTICIPANT_CHECKED_IN: 'participant.checked_in',
  PARTICIPANT_WITHDRAWN: 'participant.withdrawn',
  ANTICHEAT_DETECTION_RAISED: 'anticheat.detection_raised',
  ANTICHEAT_SESSION_COMPLETED: 'anticheat.session_completed',
} as const;

export type WebhookEventType = (typeof WebhookEventType)[keyof typeof WebhookEventType];

/** `data` of `tournament.*` and `registration.*`. */
export interface TournamentEventData {
  tournamentId: string;
  projectId: string;
  name: string;
  slug: string | null;
  game: string | null;
  format: string | null;
  status: string;
  maxParticipants: number | null;
  startsAt: string | null;
  endsAt: string | null;
  registrationDeadline: string | null;
  winnerId: string | null;
}

/** `data` of `match.*`. */
export interface MatchEventData {
  matchId: string;
  tournamentId: string;
  projectId: string;
  stageId: string | null;
  round: number | null;
  position: number | null;
  status: string;
  participant1Id: string | null;
  participant2Id: string | null;
  participant1Score: number | null;
  participant2Score: number | null;
  winnerId: string | null;
  scheduledAt: string | null;
  startedAt: string | null;
  completedAt: string | null;
}

/** `data` of `participant.*`. */
export interface ParticipantEventData {
  participantId: string;
  tournamentId: string;
  projectId: string;
  userId: string | null;
  teamId: string | null;
  teamName: string | null;
  status: string;
  approvalStatus: string | null;
  paymentStatus: string | null;
  registeredAt: string | null;
}

/** The body of every event except `anticheat.*`, which has only `event` and `data`. */
export interface WebhookPayload<T = unknown> {
  event: WebhookEventType;
  timestamp: string;
  aggregateId: string;
  aggregateType: 'tournament' | 'match' | 'participant';
  data: T;
  /** The same for every attempt of one event: store it to skip repeats. */
  deliveryId: string;
  subscriptionId: string;
  attemptNumber: number;
  /** Set for a test you asked for; its `data` holds nothing but `projectId`. */
  test?: true;
}

export interface VerifyOptions {
  /** Maximum age of a webhook event in seconds (default: 300) */
  maxAge?: number;
}

/**
 * Verify a Tournament Suite webhook signature.
 *
 * `anticheat.*` events are signed with the anti-cheat secret of the project and have other
 * headers. Pass `X-AntiCheat-Timestamp`, and `sha256=` in front of `X-TournamentSuite-Signature`.
 *
 * @param rawBody   Raw request body string (before JSON.parse)
 * @param timestamp Value of X-TS-Timestamp header
 * @param signature Value of X-TS-Signature header
 * @param secret    Webhook signing secret from your subscription
 */
export function verifyWebhookSignature(
  rawBody: string,
  timestamp: string,
  signature: string,
  secret: string,
  options: VerifyOptions = {}
): boolean {
  const maxAge = options.maxAge ?? 300;
  const ts = parseInt(timestamp, 10);

  if (isNaN(ts)) return false;

  const age = Math.floor(Date.now() / 1000) - ts;
  if (age > maxAge || age < -30) return false;

  const payload = `${timestamp}.${rawBody}`;
  const expected =
    'sha256=' +
    crypto.createHmac('sha256', secret).update(payload).digest('hex');

  try {
    return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
  } catch {
    return false;
  }
}

/**
 * Parse and verify a Tournament Suite webhook request.
 * Throws if the signature is invalid.
 */
export function parseWebhook<T = unknown>(
  rawBody: string,
  headers: { 'x-ts-timestamp': string; 'x-ts-signature': string },
  secret: string,
  options?: VerifyOptions
): WebhookPayload<T> {
  const valid = verifyWebhookSignature(
    rawBody,
    headers['x-ts-timestamp'],
    headers['x-ts-signature'],
    secret,
    options
  );

  if (!valid) {
    throw new Error('Invalid webhook signature');
  }

  return JSON.parse(rawBody) as WebhookPayload<T>;
}
