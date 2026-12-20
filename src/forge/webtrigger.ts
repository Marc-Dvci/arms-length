import type { WebTriggerRequest, WebTriggerResponse } from '@forge/api';
import { gateMessage } from '../core/explain';
import { canonicalJson, sha256 } from '../core/evidence';
import { evaluate } from '../core/evaluate';
import { isHash, parseHistory, parseReverts, releaseRange } from '../core/release';
import { SIGNATURE_HEADER, verify } from '../core/signature';
import type { PullRequest, Ref, VerdictValue } from '../core/types';
import { assessIssue } from './chain';
import { appendUnique, getConfig, readValue, updateValue, kvs, K, type StoredPullRequest } from './store';

const reply = (statusCode: number, body: unknown): WebTriggerResponse => ({
  statusCode,
  headers: { 'Content-Type': ['application/json'] },
  body: JSON.stringify(body),
});

export const commitKey = (repo: string, hash: string) => K.commit(sha256(canonicalJson([repo.toLowerCase(), hash.toLowerCase()])));
const fullHash = (hash: unknown): hash is string => typeof hash === 'string' && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i.test(hash);
const fullRepository = (repo: unknown): repo is string => typeof repo === 'string' && /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo);

export interface SnapshotMessage {
  op: 'pr-snapshot';
  workspace: string;
  snapshot: {
    pullRequest: PullRequest;
    repositoryFullName?: string;
    sourceUpdatedAt?: string;
    observedAt?: string;
    people: Record<Ref, { name: string; type?: string }>;
    workItems: string[];
    complete: boolean;
  };
}

export interface GateMessage {
  op: 'deploy-gate';
  repo: string;
  commit: string;
  environment: string;
  build?: string;
  triggeredBy?: string;
  /** `git rev-list --parents` lines of the commit, so the gate sees everything the release carries. */
  history?: string[];
  /** "<reverting commit> <reverted commit>" pairs read from "This reverts commit" lines. */
  reverts?: string[];
}

interface ReleaseRecord {
  commit: string;
  at: string;
  build?: string;
  /** The latest commits the gate allowed in this environment: a rerun or a rollback to one of them ships nothing new. */
  released: string[];
}

export async function storeSnapshot(msg: SnapshotMessage): Promise<StoredPullRequest> {
  const { pullRequest, people, workItems, complete } = msg.snapshot;
  if (
    !pullRequest ||
    !Array.isArray(pullRequest.commits) ||
    !Array.isArray(pullRequest.reviews) ||
    !Array.isArray(workItems) ||
    workItems.length > 20 ||
    workItems.some((k) => !/^[A-Z][A-Z0-9_]*-\d+$/.test(k))
  )
    throw new Error('Invalid pull request snapshot.');
  const now = new Date().toISOString();
  const repositoryFullName = msg.snapshot.repositoryFullName?.toLowerCase();
  if (repositoryFullName && !fullRepository(repositoryFullName)) throw new Error('Invalid repository identity.');
  const id = repositoryFullName ? `${repositoryFullName}#${pullRequest.id.split('#').at(-1)}` : pullRequest.id;
  const observedAt = msg.snapshot.observedAt ?? now;
  const sourceUpdatedAt =
    msg.snapshot.sourceUpdatedAt ??
    [...pullRequest.commits.map((c) => c.at), ...pullRequest.reviews.map((r) => r.at), pullRequest.mergedAt, pullRequest.createdAt]
      .filter((s): s is string => !!s)
      .sort((a, b) => Date.parse(a) - Date.parse(b))
      .at(-1)!;
  if (![observedAt, sourceUpdatedAt].every((t) => Number.isFinite(Date.parse(t))) || Date.parse(observedAt) > Date.now() + 60000)
    throw new Error('Invalid snapshot revision time.');
  const incoming: StoredPullRequest = {
    ...pullRequest,
    id,
    workItems: [...new Set(workItems)],
    workspace: msg.workspace,
    ...(repositoryFullName ? { repositoryFullName } : {}),
    sourceUpdatedAt,
    observedAt,
    receivedAt: now,
    complete,
    people,
  };
  const stored = await updateValue<StoredPullRequest>(K.pr(id), (prior) => {
    if (
      prior &&
      (Date.parse(prior.sourceUpdatedAt ?? prior.createdAt) > Date.parse(sourceUpdatedAt) ||
        Date.parse(prior.observedAt ?? prior.receivedAt) > Date.parse(observedAt))
    )
      return prior;
    // A pull request cannot return to OPEN after it has been merged or declined.
    if (prior && prior.state !== 'OPEN' && incoming.state === 'OPEN') return prior;
    if (prior && msg.snapshot.observedAt && prior.observedAt === observedAt && prior.sourceUpdatedAt === sourceUpdatedAt) {
      const { receivedAt: _oldReceipt, ...oldEvidence } = prior;
      const { receivedAt: _newReceipt, ...newEvidence } = incoming;
      if (canonicalJson(oldEvidence) !== canonicalJson(newEvidence)) return { ...incoming, complete: false };
    }
    return incoming;
  });
  const legacyId = `${stored.repo}#${stored.id.split('#').at(-1)}`;
  const legacy = stored.repositoryFullName && legacyId !== stored.id ? await readValue<StoredPullRequest>(K.pr(legacyId)) : undefined;
  for (const key of stored.workItems)
    await updateValue<string[]>(K.prsOf(key), (ids = []) => [
      ...ids.filter((id) => id !== stored.id && !(legacy && legacy.workspace === stored.workspace && !legacy.repositoryFullName && id === legacyId)),
      stored.id,
    ]);
  if (stored.repositoryFullName)
    for (const hash of [...stored.commits.map((c) => c.hash), stored.mergeCommit].filter((h): h is string => fullHash(h))) {
      await appendUnique<string>(commitKey(stored.repositoryFullName, hash), stored.id, (a, b) => a === b);
    }
  type History = { reviewer: Ref; repo: string; pr: string; at: string };
  const mine = stored.reviews.filter((r) => r.action === 'approved').map((r) => ({ reviewer: r.by, repo: stored.repo, pr: stored.id, at: r.at }));
  await updateValue<History[]>(K.reviews(stored.repo), (history = []) => [...history.filter((h) => h.pr !== stored.id), ...mine].slice(-500));
  return stored;
}

async function onSnapshot(msg: SnapshotMessage) {
  const stored = await storeSnapshot(msg);
  if (!stored.workItems.length) {
    return {
      verdict: 'CANNOT_DETERMINE' as VerdictValue,
      message: "Arm's Length CANNOT DETERMINE: the branch name and title name no Jira work item.",
      workItems: [],
    };
  }
  const results = [];
  for (const key of stored.workItems) {
    try {
      const a = await assessIssue(key);
      const pr = a.verdict.pullRequests.find((p) => p.pr === stored.id);
      results.push({ key, verdict: (pr?.verdict ?? a.verdict.verdict) as VerdictValue, message: gateMessage(a.chain, a.verdict, stored.id) });
    } catch {
      results.push({ key, verdict: 'CANNOT_DETERMINE' as VerdictValue, message: `Arm's Length CANNOT DETERMINE: ${key} could not be read.` });
    }
  }
  const worst = results.find((r) => r.verdict === 'FAIL') ?? results.find((r) => r.verdict === 'CANNOT_DETERMINE') ?? results[0];
  return { verdict: worst.verdict, message: worst.message, workItems: results };
}

/** The last release the gate allowed for this repository and environment. Releases from before 1.0.4 are read from the gate log. */
async function lastRelease(repo: string, environment: string): Promise<ReleaseRecord | undefined> {
  const stored = await readValue<ReleaseRecord>(K.release(repo, environment));
  if (stored) return stored;
  const rows = (await readValue<Record<string, unknown>[]>('gate-log')) ?? [];
  const released = rows
    .filter((r) => r.allow === true && typeof r.repo === 'string' && r.repo.toLowerCase() === repo && r.environment === environment)
    .map((r) => String(r.commit).toLowerCase())
    .filter(isHash);
  return released.length ? { commit: released.at(-1)!, at: '', released } : undefined;
}

type Outcome = { key: string; verdict: VerdictValue; rule?: string | null; message: string };

/** The verdict of one merged pull request that a release carries, from each of its work items. */
async function carriedVerdict(p: StoredPullRequest): Promise<Outcome[]> {
  if (!p.workItems.length)
    return [{ key: p.id, verdict: 'CANNOT_DETERMINE', message: `Arm's Length CANNOT DETERMINE: ${p.id} names no Jira work item.` }];
  const out: Outcome[] = [];
  for (const key of p.workItems) {
    try {
      const a = await assessIssue(key, { writeProperty: false });
      const pr = a.verdict.pullRequests.find((x) => x.pr === p.id);
      out.push({ key, verdict: pr?.verdict ?? 'CANNOT_DETERMINE', rule: pr?.rule, message: gateMessage(a.chain, a.verdict, p.id) });
    } catch {
      out.push({ key, verdict: 'CANNOT_DETERMINE', message: `Arm's Length CANNOT DETERMINE: ${key} could not be read.` });
    }
  }
  return out;
}

async function onGate(msg: GateMessage) {
  const config = await getConfig();
  const at = new Date().toISOString();
  const { history: _history, reverts: _reverts, ...logged } = msg;
  const log = (entry: Record<string, unknown>) =>
    updateValue<Record<string, unknown>[]>('gate-log', (rows = []) => [...rows, { at, ...logged, ...entry }].slice(-50));
  const repo = typeof msg.repo === 'string' ? msg.repo.toLowerCase() : '';
  const ids = fullRepository(repo) && fullHash(msg.commit) ? ((await readValue<string[]>(commitKey(repo, msg.commit))) ?? []) : [];
  const candidates = await Promise.all(ids.map((id) => readValue<StoredPullRequest>(K.pr(id))));
  const pr = candidates.filter(
    (p): p is StoredPullRequest =>
      !!p &&
      p.repositoryFullName === repo &&
      p.state === 'MERGED' &&
      !!p.mergedAt &&
      p.complete &&
      (p.mergeCommit === msg.commit || p.commits.at(-1)?.hash === msg.commit),
  );
  if (pr.length !== 1) {
    const message = `Arm's Length FAIL: the full commit and repository must identify one complete, merged pull request with that final or merge commit (AL-7).`;
    await log({ allow: false, message });
    return { allow: false, verdict: 'FAIL', message, workItems: [] };
  }
  const source = pr[0];
  const head = msg.commit.toLowerCase();
  const production = config.policy.productionEnvironments.includes(msg.environment);
  const deploymentId = `${repo}-${msg.build ?? at}`;
  const results: Outcome[] = [];
  for (const key of source.workItems) {
    const a = await assessIssue(key, { writeProperty: false });
    const deployment = { id: deploymentId, env: msg.environment, at, commit: msg.commit, triggeredBy: msg.triggeredBy, pipeline: repo };
    const projected = { ...a.chain, deployments: [...a.chain.deployments.filter((d) => d.id !== deployment.id), deployment] };
    const verdict = evaluate(projected, config.policy);
    results.push({ key, verdict: verdict.verdict, rule: verdict.rule, message: gateMessage(projected, verdict) });
  }

  // Everything merged since the last allowed release ships with this commit, so each of those changes must pass too.
  const previous = await lastRelease(repo, msg.environment);
  const range = previous?.released.includes(head) ? { commits: [] } : releaseRange(head, previous?.commit, parseHistory(msg.history));
  if ('missing' in range) {
    const message = `Arm's Length CANNOT DETERMINE: the history the pipeline sent does not reach the last release allowed (${previous!.commit.slice(0, 7)}), so what this release carries is unknown; release stopped.`;
    await log({ allow: false, message });
    return { allow: false, verdict: 'CANNOT_DETERMINE', message, workItems: results };
  }
  const own = new Set([source.mergeCommit, ...source.commits.map((c) => c.hash)].filter(isHash));
  const carried = new Map<string, StoredPullRequest>();
  const orphans: string[] = [];
  const lookups = await Promise.all(
    range.commits
      .filter((c) => !own.has(c))
      .map(async (c) => {
        const ids = (await readValue<string[]>(commitKey(repo, c))) ?? [];
        const prs = await Promise.all(ids.map((id) => readValue<StoredPullRequest>(K.pr(id))));
        return {
          c,
          found: prs.filter(
            (p): p is StoredPullRequest =>
              !!p &&
              p.id !== source.id &&
              p.repositoryFullName === repo &&
              p.state === 'MERGED' &&
              !!p.mergedAt &&
              p.complete &&
              (p.mergeCommit === c || p.commits.some((x) => x.hash === c)),
          ),
        };
      }),
  );
  for (const { c, found } of lookups) {
    if (!found.length) orphans.push(c);
    for (const p of found) carried.set(p.id, p);
  }
  const verdicts = new Map<string, Outcome[]>(await Promise.all([...carried].map(async ([id, p]) => [id, await carriedVerdict(p)] as const)));
  const passes = (id: string) => verdicts.get(id)!.every((o) => o.verdict === 'PASS');

  // A reviewed revert in this release takes a refused change back out of it.
  const reviewed = new Set(results.every((r) => r.verdict === 'PASS') ? own : []);
  for (const [id, p] of carried) if (passes(id)) for (const h of [p.mergeCommit, ...p.commits.map((c) => c.hash)]) if (isHash(h)) reviewed.add(h);
  const inRelease = new Set([...range.commits, ...own]);
  const cleared = new Set<string>();
  for (const [by, reverted] of parseReverts(msg.reverts)) {
    if (!reviewed.has(by) || !inRelease.has(by)) continue;
    cleared.add(reverted);
    for (const p of carried.values()) if (p.mergeCommit === reverted) for (const c of p.commits) cleared.add(c.hash);
  }
  const prCleared = (p: StoredPullRequest) =>
    (!!p.mergeCommit && cleared.has(p.mergeCommit)) || p.commits.filter((c) => inRelease.has(c.hash)).every((c) => cleared.has(c.hash));
  const blocking: string[] = [];
  const reverted: string[] = [];
  for (const c of orphans) {
    if (cleared.has(c)) reverted.push(`commit ${c.slice(0, 7)}`);
    else blocking.push(`Arm's Length FAIL: this release also carries commit ${c.slice(0, 7)}, which reached the branch without a merged pull request (AL-7). Revert it through a pull request.`);
  }
  for (const [id, p] of carried) {
    if (passes(id)) continue;
    if (prCleared(p)) {
      reverted.push(id);
      continue;
    }
    const worst = verdicts.get(id)!.find((o) => o.verdict !== 'PASS')!;
    const label = worst.verdict === 'CANNOT_DETERMINE' ? 'CANNOT DETERMINE' : worst.verdict;
    const reason = worst.message.replace(/^Arm's Length [A-Z ]+: /, '');
    blocking.push(`Arm's Length ${label}: this release also carries ${id} (${p.workItems.join(', ') || 'no work item'})${worst.rule ? `, refused under ${worst.rule}` : ''}. ${reason}`);
  }
  const shipped = [...carried.values()].filter((p) => passes(p.id));
  const allow = results.length > 0 && results.every((r) => r.verdict === 'PASS') && blocking.length === 0;
  if (allow && production) {
    for (const key of source.workItems) {
      await appendUnique(
        K.deployments(key),
        { id: deploymentId, env: msg.environment, at, commit: msg.commit, triggeredBy: msg.triggeredBy, pipeline: repo },
        (a, b) => a.id === b.id,
      );
      await assessIssue(key);
    }
    for (const p of shipped)
      for (const key of p.workItems) {
        const commit = p.mergeCommit ?? p.commits.at(-1)?.hash;
        if (!commit) continue;
        await appendUnique(K.deployments(key), { id: deploymentId, env: msg.environment, at, commit, triggeredBy: msg.triggeredBy, pipeline: repo }, (a, b) => a.id === b.id);
        await assessIssue(key);
      }
  }
  if (allow)
    await updateValue<ReleaseRecord>(K.release(repo, msg.environment), (prior) => ({
      commit: head,
      at,
      ...(msg.build ? { build: msg.build } : {}),
      released: [...(prior?.released ?? previous?.released ?? []).filter((c) => c !== head), head].slice(-50),
    }));
  const keys = [...new Set([...source.workItems, ...shipped.flatMap((p) => p.workItems)])];
  const blocked = results.find((r) => r.verdict !== 'PASS');
  const message = (
    allow
      ? `Arm's Length PASS: ${keys.join(', ')} independently approved; release allowed.${reverted.length ? ` Reverted in this release: ${reverted.join(', ')}.` : ''}`
      : (blocked?.message ?? blocking[0] ?? "Arm's Length FAIL: no work item linked.")
  ).slice(0, 480);
  await log({ allow, message });
  const carriedResults = [...verdicts.values()].flat();
  return {
    allow,
    verdict: allow ? 'PASS' : (blocked?.verdict ?? (blocking[0]?.includes('CANNOT DETERMINE') ? 'CANNOT_DETERMINE' : 'FAIL')),
    message,
    workItems: [...results, ...carriedResults],
  };
}

/** Signed endpoint for the Bitbucket app and the Pipelines release gate. */
export async function handler(req: WebTriggerRequest): Promise<WebTriggerResponse> {
  if (req.method !== 'POST') return reply(405, { error: 'POST only' });
  const secret = (await kvs.getSecret<string>(K.secret)) as string | undefined;
  if (!secret) return reply(503, { error: "Arm's Length is not paired yet. Open the app's settings in Jira to create a pairing secret." });
  const header = req.headers[SIGNATURE_HEADER]?.[0] ?? req.headers[SIGNATURE_HEADER.toLowerCase()]?.[0];
  const check = verify(secret, req.body, header);
  if (!check.ok) return reply(401, { error: `Signature ${check.reason}` });
  let msg: SnapshotMessage | GateMessage | { op: 'ping' };
  try {
    msg = JSON.parse(req.body);
  } catch {
    return reply(400, { error: 'Body is not JSON' });
  }
  try {
    if (msg.op === 'ping') return reply(200, { ok: true });
    if (msg.op === 'pr-snapshot') return reply(200, await onSnapshot(msg));
    if (msg.op === 'deploy-gate') return reply(200, await onGate(msg));
    return reply(400, { error: 'Unknown operation' });
  } catch (e) {
    return reply(500, { allow: false, verdict: 'CANNOT_DETERMINE', message: `Arm's Length CANNOT DETERMINE: ${(e as Error).message}`.slice(0, 300) });
  }
}
