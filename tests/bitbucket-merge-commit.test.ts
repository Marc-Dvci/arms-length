import { beforeEach, expect, it, vi } from 'vitest';
// Found live on 14 December 2026: Bitbucket names a merge commit by a 12-character prefix, so the release gate,
// which receives the full hash from Pipelines, could not find the merged pull request.
const mock = vi.hoisted(() => ({ request: vi.fn() }));
vi.mock('@forge/api', () => ({
  default: { asApp: () => ({ requestBitbucket: mock.request }) },
  route: (s: TemplateStringsArray, ...v: unknown[]) => s.reduce((a, b, i) => a + b + (v[i] ?? ''), ''),
  assumeTrustedRoute: (s: string) => s,
  fetch: vi.fn(),
}));
vi.mock('@forge/kvs', () => ({ kvs: { get: vi.fn(), getSecret: vi.fn(), set: vi.fn() } }));
import { readPullRequest } from '../bitbucket/src/pullrequest';

const FULL = '3e5c64a356ceeba985a08e0bc37d7d0883bad301';
const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body });
const bot = { type: 'app_user', account_id: '712020:bot', display_name: 'coder-bot' };
const pr = (mergeHash: string) => ({
  id: 2,
  title: 'PAYCORE-1 Reject transfers whose IBAN country differs from the beneficiary bank',
  state: 'MERGED',
  author: bot,
  created_on: '2026-12-14T22:15:00Z',
  updated_on: '2026-12-14T22:21:03Z',
  closed_by: { account_id: '712020:marc', display_name: 'Marc' },
  source: { branch: { name: 'PAYCORE-1-iban-country-check' }, commit: { hash: '79a599d39708' } },
  destination: { branch: { name: 'main' }, repository: { full_name: 'marc-dvci/payments-core', name: 'payments-core' } },
  merge_commit: { hash: mergeHash },
});
const activity = { values: [{ update: { date: '2026-12-14T22:20:57Z', state: 'MERGED', author: bot } }] };
const commits = { values: [{ hash: '79a599d397085c25cdf82d5f0d626b7515a30144', date: '2026-12-14T22:19:25Z', author: { user: bot } }] };

function bitbucket(merge: string, commit: unknown) {
  mock.request.mockImplementation(async (path: string) => {
    if (path.endsWith('/pullrequests/2')) return ok(pr(merge));
    if (path.includes('/activity')) return ok(activity);
    if (path.includes('/commits')) return ok(commits);
    if (path.includes('/commit/')) return commit;
    throw new Error(`unexpected ${path}`);
  });
}

beforeEach(() => vi.resetAllMocks());

it('records the full merge commit when Bitbucket gives its 12-character prefix', async () => {
  bitbucket('3e5c64a356ce', ok({ hash: FULL }));
  const s = await readPullRequest('marc-dvci', 'payments-core', 2);
  expect(s.pullRequest.mergeCommit).toBe(FULL);
  expect(s.complete).toBe(true);
  expect(mock.request).toHaveBeenCalledWith('/2.0/repositories/marc-dvci/payments-core/commit/3e5c64a356ce');
});

it('keeps the record incomplete when the full merge commit cannot be read', async () => {
  bitbucket('3e5c64a356ce', { ok: false, status: 404, json: async () => ({}) });
  const s = await readPullRequest('marc-dvci', 'payments-core', 2);
  expect(s.complete).toBe(false);
});

it('refuses a commit that does not extend the prefix Bitbucket gave', async () => {
  bitbucket('3e5c64a356ce', ok({ hash: 'f'.repeat(40) }));
  const s = await readPullRequest('marc-dvci', 'payments-core', 2);
  expect(s.pullRequest.mergeCommit).toBe('3e5c64a356ce');
  expect(s.complete).toBe(false);
});

it('reads nothing more when the merge commit is already full', async () => {
  bitbucket(FULL, ok({}));
  const s = await readPullRequest('marc-dvci', 'payments-core', 2);
  expect(s.pullRequest.mergeCommit).toBe(FULL);
  expect(mock.request).not.toHaveBeenCalledWith(expect.stringContaining('/commit/'));
});
