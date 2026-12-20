// A release carries every change merged since the last release the gate allowed. Before 1.0.4 the gate checked only the
// pull request of the deployed commit, so a change it had refused could ship with the next approved merge.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeKvs, fakeRequestJira, FakeFilter, fakeConditions, fakeRoute, memory, resetSite, site } from './fakes';
vi.mock('@forge/kvs', () => ({
  kvs: fakeKvs,
  Filter: FakeFilter,
  FilterConditions: fakeConditions,
  WhereConditions: { beginsWith: (prefix: string) => ({ prefix }) },
}));
vi.mock('@forge/api', () => ({ default: { asApp: () => ({ requestJira: fakeRequestJira }) }, route: fakeRoute }));
import { handler, storeSnapshot, type SnapshotMessage } from '../src/forge/webtrigger';
import { K } from '../src/forge/store';
import { parseHistory, parseReverts, releaseRange } from '../src/core/release';
import { sign, SIGNATURE_HEADER } from '../src/core/signature';

const SECRET = 'b'.repeat(64);
const REPO = 'workspace/payments-core';
const h = (n: number) => n.toString(16).padStart(40, '0');

type Change = { n: number; key: string; commit: number; merge: number; approved: boolean };
const merged = ({ n, key, commit, merge, approved }: Change): SnapshotMessage => ({
  op: 'pr-snapshot',
  workspace: 'workspace-id',
  snapshot: {
    repositoryFullName: REPO,
    sourceUpdatedAt: `2026-12-20T10:${String(n).padStart(2, '0')}:00Z`,
    observedAt: `2026-12-20T10:${String(n).padStart(2, '0')}:30Z`,
    complete: true,
    people: {},
    workItems: [key],
    pullRequest: {
      id: `payments-core#${n}`,
      repo: 'payments-core',
      author: 'author',
      state: 'MERGED',
      createdAt: '2026-12-20T09:00:00Z',
      sourceBranch: `${key}-change`,
      mergedAt: `2026-12-20T10:${String(n).padStart(2, '0')}:10Z`,
      mergeCommit: h(merge),
      commits: [{ hash: h(commit), author: 'author', at: '2026-12-20T09:30:00Z' }],
      reviews: approved ? [{ by: 'reviewer', at: '2026-12-20T09:45:00Z', action: 'approved', commit: h(commit) }] : [],
    },
  },
});

// History as `git rev-list --parents` prints it, newest first.
const graph: Record<number, number[]> = {};
const history = (head: number) => {
  const out: string[] = [];
  const seen = new Set<number>();
  const walk = [head];
  while (walk.length) {
    const c = walk.shift()!;
    if (seen.has(c)) continue;
    seen.add(c);
    out.push([c, ...(graph[c] ?? [])].map(h).join(' '));
    walk.push(...(graph[c] ?? []));
  }
  return out;
};
const gate = async (head: number, extra: Record<string, unknown> = {}, withHistory = true) => {
  const body = JSON.stringify({
    op: 'deploy-gate',
    repo: REPO,
    commit: h(head),
    environment: 'production',
    build: String(head),
    ...(withHistory ? { history: history(head) } : {}),
    ...extra,
  });
  const r = await handler({ method: 'POST', body, path: '/', queryParameters: {}, headers: { [SIGNATURE_HEADER]: [sign(SECRET, body)] } });
  return JSON.parse(r.body!) as { allow: boolean; verdict: string; message: string };
};
const issue = (key: string) => {
  site.issues[key] = { id: key, key, fields: { created: '2026-12-20T08:00:00Z', reporter: { accountId: 'requester' } } };
  site.changelogs[key] = [];
};

beforeEach(() => {
  resetSite();
  for (const k of Object.keys(graph)) delete graph[Number(k)];
  memory.secrets.set(K.secret, SECRET);
  for (const id of ['requester', 'author', 'reviewer']) site.users[id] = { accountId: id, displayName: id, accountType: 'atlassian' };
  for (const key of ['PAY-1', 'PAY-2', 'PAY-3', 'PAY-4', 'PAY-5']) issue(key);
  // main: 1 (start) <- 11 merge of PR 1 (commit 10)
  Object.assign(graph, { 1: [], 10: [1], 11: [1, 10] });
});

describe('release range', () => {
  it('is everything since the last release, and nothing for a first release or a rerun', () => {
    const parents = parseHistory(['3 2', '2 1', '1'].map((l) => l.split(' ').map((n) => h(Number(n))).join(' ')));
    expect(releaseRange(h(3), undefined, parents)).toEqual({ commits: [] });
    expect(releaseRange(h(3), h(3), parents)).toEqual({ commits: [] });
    expect(releaseRange(h(3), h(1), parents)).toEqual({ commits: [h(3), h(2)] });
    expect(releaseRange(h(3), h(9), parents)).toEqual({ missing: h(9) });
  });

  it('drops lines that are not commit hashes', () => {
    expect([...parseHistory([`${h(2)} ${h(1)}`, 'x y', `${h(1)} "`, 7]).keys()]).toEqual([h(2)]);
    expect(parseReverts([`${h(3)} ${h(2)}`, `${h(3)}`, 'a b'])).toEqual([[h(3), h(2)]]);
  });
});

describe('the release gate', () => {
  it('refuses a release that carries a change it refused earlier, until a reviewed revert takes it out', async () => {
    await storeSnapshot(merged({ n: 1, key: 'PAY-1', commit: 10, merge: 11, approved: true }));
    expect((await gate(11)).allow).toBe(true);

    // PR 2 merges with no approval: refused.
    Object.assign(graph, { 20: [11], 21: [11, 20] });
    await storeSnapshot(merged({ n: 2, key: 'PAY-2', commit: 20, merge: 21, approved: false }));
    expect((await gate(21)).allow).toBe(false);

    // PR 3 is approved, but its merge commit carries PR 2 as well.
    Object.assign(graph, { 30: [21], 31: [21, 30] });
    await storeSnapshot(merged({ n: 3, key: 'PAY-3', commit: 30, merge: 31, approved: true }));
    const carried = await gate(31);
    expect(carried.allow).toBe(false);
    expect(carried.message).toContain('this release also carries workspace/payments-core#2 (PAY-2), refused under AL-1');
    expect(memory.store.has(K.deployments('PAY-3'))).toBe(false);

    // A commit pushed straight to main is carried too.
    Object.assign(graph, { 40: [31], 41: [31, 40], 42: [41] });
    await storeSnapshot(merged({ n: 4, key: 'PAY-4', commit: 40, merge: 41, approved: true }));
    graph[43] = [42];
    graph[44] = [42, 43];
    // PR 5 is approved and reverts PR 2's merge commit and the direct commit 42.
    await storeSnapshot(merged({ n: 5, key: 'PAY-5', commit: 43, merge: 44, approved: true }));
    const direct = await gate(44);
    expect(direct.allow).toBe(false);
    const reverts = [`${h(43)} ${h(21)}`, `${h(43)} ${h(42)}`];
    const allowed = await gate(44, { reverts });
    expect(allowed.allow).toBe(true);
    expect(allowed.message).toContain('Reverted in this release: commit 0000000, workspace/payments-core#2.'.replace('0000000', h(42).slice(0, 7)));
    expect(allowed.message).toMatch(/PAY-5, PAY-3, PAY-4|PAY-5, PAY-4, PAY-3/);
    expect(memory.store.has(K.deployments('PAY-3'))).toBe(true);
    expect(memory.store.has(K.deployments('PAY-2'))).toBe(false);
  });

  it('accepts a revert only from a reviewed pull request in the same release', async () => {
    await storeSnapshot(merged({ n: 1, key: 'PAY-1', commit: 10, merge: 11, approved: true }));
    expect((await gate(11)).allow).toBe(true);
    Object.assign(graph, { 20: [11], 30: [20], 31: [20, 30] });
    // 20 is pushed straight to main; PR 3 is not approved and claims to revert it.
    await storeSnapshot(merged({ n: 3, key: 'PAY-3', commit: 30, merge: 31, approved: false }));
    expect((await gate(31, { reverts: [`${h(30)} ${h(20)}`] })).allow).toBe(false);
    // A revert line from a commit outside the release counts for nothing.
    Object.assign(graph, { 40: [31], 41: [31, 40] });
    await storeSnapshot(merged({ n: 4, key: 'PAY-4', commit: 40, merge: 41, approved: true }));
    const r = await gate(41, { reverts: [`${h(99)} ${h(20)}`, `${h(99)} ${h(31)}`] });
    expect(r.allow).toBe(false);
    expect(r.message).toContain('AL-7');
  });

  it('allows a rerun of a released commit, and stops when the history does not reach the last release', async () => {
    await storeSnapshot(merged({ n: 1, key: 'PAY-1', commit: 10, merge: 11, approved: true }));
    expect((await gate(11)).allow).toBe(true);
    expect((await gate(11, {}, false)).allow).toBe(true);
    Object.assign(graph, { 20: [11], 21: [11, 20] });
    await storeSnapshot(merged({ n: 2, key: 'PAY-2', commit: 20, merge: 21, approved: true }));
    const blind = await gate(21, {}, false);
    expect(blind.allow).toBe(false);
    expect(blind.verdict).toBe('CANNOT_DETERMINE');
    expect(blind.message).toContain(`does not reach the last release allowed (${h(11).slice(0, 7)})`);
    expect((await gate(21)).allow).toBe(true);
    // Rolling back to the earlier release ships nothing new.
    expect((await gate(11, {}, false)).allow).toBe(true);
  });

  it('starts from the last release in the gate log of an older version', async () => {
    await storeSnapshot(merged({ n: 1, key: 'PAY-1', commit: 10, merge: 11, approved: true }));
    memory.store.set('gate-log', [{ at: '2026-12-14T22:28:08Z', op: 'deploy-gate', repo: 'Workspace/payments-core', commit: h(1), environment: 'production', allow: true }]);
    graph[11] = [1, 10];
    Object.assign(graph, { 5: [1], 11: [5, 10] });
    // Commit 5 reached main after that release without a pull request.
    const r = await gate(11);
    expect(r.allow).toBe(false);
    expect(r.message).toContain(`commit ${h(5).slice(0, 7)}, which reached the branch without a merged pull request (AL-7)`);
  });

  it('keeps the history out of the gate log', async () => {
    await storeSnapshot(merged({ n: 1, key: 'PAY-1', commit: 10, merge: 11, approved: true }));
    await gate(11, { reverts: [] });
    const rows = memory.store.get('gate-log') as Record<string, unknown>[];
    expect(rows.at(-1)).not.toHaveProperty('history');
    expect(rows.at(-1)).not.toHaveProperty('reverts');
  });
});
