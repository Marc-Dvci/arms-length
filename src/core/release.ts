/**
 * What a release ships. The release gate is asked about one commit, but that commit carries everything merged since the
 * last release the gate allowed: a change refused earlier must not ride along with the next approved one.
 * Pure and deterministic; the Forge side supplies the stored pull requests.
 */

const HASH = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/;
/** Lines of history the gate accepts: `git rev-list --parents -n 500` gives at most 500. */
export const MAX_HISTORY = 1000;

export const isHash = (value: unknown): value is string => typeof value === 'string' && HASH.test(value);

/** Parses `git rev-list --parents` lines ("<commit> <parent> <parent>") into a parent map. Invalid lines are dropped. */
export function parseHistory(lines: unknown): Map<string, string[]> {
  const parents = new Map<string, string[]>();
  if (!Array.isArray(lines)) return parents;
  for (const line of lines.slice(0, MAX_HISTORY)) {
    if (typeof line !== 'string') continue;
    const [commit, ...rest] = line.trim().toLowerCase().split(/\s+/);
    if (isHash(commit) && rest.every(isHash)) parents.set(commit, rest);
  }
  return parents;
}

/** Parses "<reverting commit> <reverted commit>" pairs, as the gate script reads them from "This reverts commit" lines. */
export function parseReverts(pairs: unknown): [string, string][] {
  if (!Array.isArray(pairs)) return [];
  return pairs
    .slice(0, MAX_HISTORY)
    .filter((p): p is string => typeof p === 'string')
    .map((p) => p.trim().toLowerCase().split(/\s+/))
    .filter((p): p is [string, string] => p.length === 2 && isHash(p[0]) && isHash(p[1]));
}

export type Range = { commits: string[] } | { missing: string };

/**
 * The commits a release ships that the last allowed release did not: ancestors of `head`, minus `base` and its ancestors.
 * Fails (missing) when the history sent does not reach far enough to decide.
 */
export function releaseRange(head: string, base: string | undefined, parents: Map<string, string[]>): Range {
  if (!base || base === head) return { commits: [] };
  if (!parents.has(base)) return { missing: base };
  const shipped = new Set<string>();
  const stack = [base];
  while (stack.length) {
    const c = stack.pop()!;
    if (shipped.has(c)) continue;
    shipped.add(c);
    for (const p of parents.get(c) ?? []) stack.push(p);
  }
  const range: string[] = [];
  const seen = new Set<string>();
  const walk = [head];
  while (walk.length) {
    const c = walk.pop()!;
    if (seen.has(c) || shipped.has(c)) continue;
    seen.add(c);
    const ps = parents.get(c);
    if (!ps) return { missing: c };
    range.push(c);
    walk.push(...ps);
  }
  return { commits: range };
}
