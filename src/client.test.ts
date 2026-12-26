import { afterEach, expect, it, vi } from 'vitest';
import { TournamentSuiteClient } from './client.js';

const baseUrl = 'https://api.example.com/v1/';
const answer = (body: unknown, status = 200) => {
  const fetch = vi.fn((_url: URL, _init: RequestInit) => Promise.resolve(Response.json(body, { status })));
  vi.stubGlobal('fetch', fetch);
  return fetch;
};

afterEach(() => vi.unstubAllGlobals());

it('sends the key in its own header and returns what is in the envelope', async () => {
  const fetch = answer({ success: true, data: { tournaments: [], total: 0 } });
  const client = new TournamentSuiteClient({ apiKey: 'key', token: 'jwt', baseUrl });
  expect(await client.tournaments.list({ gameId: 'cs2', page: undefined })).toEqual({ tournaments: [], total: 0 });
  const [url, init] = fetch.mock.calls[0];
  expect(String(url)).toBe('https://api.example.com/v1/data/tournaments?gameId=cs2');
  expect(init.headers).toEqual({ 'x-api-key': 'key' });
});

it('names status, code and request of a refusal', async () => {
  answer({ error: { code: 'NOT_FOUND', message: 'Match not found' }, metadata: { requestId: 'req_1' } }, 404);
  const client = new TournamentSuiteClient({ apiKey: 'key', baseUrl });
  await expect(client.matches.get('a/b')).rejects.toMatchObject({
    message: 'Match not found', status: 404, code: 'NOT_FOUND', requestId: 'req_1',
  });
});

it('sends nothing without the credential a call needs', () => {
  const fetch = answer({});
  const client = new TournamentSuiteClient({ apiKey: 'key', baseUrl });
  return expect(client.webhooks.list('p1')).rejects.toThrow('requires token').then(() => {
    expect(fetch).not.toHaveBeenCalled();
  });
});
