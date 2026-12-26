import { createHmac } from 'node:crypto';
import { afterEach, expect, it, vi } from 'vitest';
import { TournamentSuiteClient } from './client.js';
import { parseWebhook, verifyWebhookSignature, WebhookEventType } from './webhooks.js';

const SECRET = 'whsec_test';
const body = JSON.stringify({ event: WebhookEventType.MATCH_COMPLETED, data: { matchId: 'm1' } });
const sign = (time: string) => createHmac('sha256', SECRET).update(`${time}.${body}`).digest('hex');
const now = () => Math.floor(Date.now() / 1000).toString();

afterEach(() => vi.unstubAllGlobals());

it('takes a signed event and refuses a changed or old one', () => {
  const time = now();
  const headers = { 'x-ts-timestamp': time, 'x-ts-signature': `sha256=${sign(time)}` };
  expect(parseWebhook(body, headers, SECRET).event).toBe('match.completed');
  expect(() => parseWebhook(`${body} `, headers, SECRET)).toThrow('Invalid webhook signature');
  const old = String(Number(time) - 301);
  expect(verifyWebhookSignature(body, old, `sha256=${sign(old)}`, SECRET)).toBe(false);
});

it('calls the routes of the project and returns what is in the envelope', async () => {
  const fetch = vi.fn(() => Promise.resolve(Response.json({ success: true, data: [{ id: 'd1' }] })));
  vi.stubGlobal('fetch', fetch);
  const { webhooks } = new TournamentSuiteClient({ token: 'jwt', baseUrl: 'https://api.example.com' });
  expect(await webhooks.listDeliveries('p1', 'w1')).toEqual([{ id: 'd1' }]);
  await webhooks.update('p1', 'w1', { active: false });
  const base = 'https://api.example.com/projects/p1/developer/webhooks/w1';
  expect(fetch).toHaveBeenNthCalledWith(1, new URL(`${base}/deliveries`), expect.objectContaining({ method: 'GET' }));
  expect(fetch).toHaveBeenNthCalledWith(2, new URL(base), expect.objectContaining({ method: 'PUT', body: '{"active":false}' }));
});
