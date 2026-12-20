import { spawnSync, spawn } from 'node:child_process';
import { createServer, type Server } from 'node:http';
import { join } from 'node:path';
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { SIGNATURE_HEADER, verify } from '../src/core/signature';

const SECRET = 'c'.repeat(64);
const script = join(__dirname, '..', 'pipelines', 'arms-length-gate.sh');
const gitRoot = join(process.env.ProgramFiles ?? 'C:/Program Files', 'Git');
const testEnv = {
  ...process.env,
  PATH: process.platform === 'win32' ? `${join(gitRoot, 'bin')};${join(gitRoot, 'usr/bin')};${process.env.PATH}` : process.env.PATH,
};
const shell =
  process.env.ARMS_LENGTH_TEST_SHELL ?? (process.platform === 'win32' && existsSync(join(gitRoot, 'bin/bash.exe')) ? join(gitRoot, 'bin/bash.exe') : 'sh');
const tools = [shell, 'curl', 'openssl'].every((t) => spawnSync(t, ['--version'], { stdio: 'ignore', env: testEnv }).error === undefined);

let server: Server;
let url = '';
const seen: { body: Record<string, unknown>; verified: boolean }[] = [];

beforeAll(async () => {
  server = createServer((req, res) => {
    let raw = '';
    req.on('data', (c) => (raw += c));
    req.on('end', () => {
      const check = verify(SECRET, raw, req.headers[SIGNATURE_HEADER] as string | undefined);
      const body = JSON.parse(raw);
      seen.push({ body, verified: check.ok });
      const allow = check.ok && /^(good|[0-9a-f]{40}$)/.test(body.commit);
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify({
          allow,
          verdict: allow ? 'PASS' : 'FAIL',
          message: allow ? "Arm's Length PASS: PAY-7 independently approved; release allowed." : "Arm's Length FAIL: PAY-7 needs an independent approval.",
        }),
      );
    });
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', () => r()));
  const addr = server.address();
  url = `http://127.0.0.1:${typeof addr === 'object' && addr ? addr.port : 0}/`;
});
afterAll(() => server.close());

function run(commit: string, secret = SECRET, cwd = tmpdir()): Promise<{ code: number | null; out: string }> {
  return new Promise((resolve) => {
    const child = spawn(shell, [script, 'production'], {
      cwd,
      env: {
        ...testEnv,
        ARMS_LENGTH_URL: url,
        ARMS_LENGTH_SECRET: secret,
        BITBUCKET_COMMIT: commit,
        BITBUCKET_REPO_FULL_NAME: 'workspace/payments-core',
        BITBUCKET_BUILD_NUMBER: '7',
      },
    });
    let out = '';
    child.stdout.on('data', (d) => (out += d));
    child.stderr.on('data', (d) => (out += d));
    child.on('close', (code) => resolve({ code, out }));
  });
}

describe.skipIf(!tools)('Pipelines release gate script', () => {
  it('signs its request so the app accepts it, and exits 0 on PASS', async () => {
    const r = await run('good1234');
    expect(r.code).toBe(0);
    expect(r.out).toContain('release allowed');
    expect(seen.at(-1)).toEqual({
      body: {
        op: 'deploy-gate',
        repo: 'workspace/payments-core',
        commit: 'good1234',
        environment: 'production',
        build: '7',
        triggeredBy: '',
        history: [],
        reverts: [],
      },
      verified: true,
    });
  });

  it('exits 1 and prints the reason on FAIL', async () => {
    const r = await run('bad5678');
    expect(r.code).toBe(1);
    expect(r.out).toContain('needs an independent approval');
  });

  it('exits 1 when the secret is wrong', async () => {
    const r = await run('good1234', 'd'.repeat(64));
    expect(r.code).toBe(1);
    expect(seen.at(-1)!.verified).toBe(false);
  });

  it('sends the commit history and the reverts it carries', async () => {
    const git = (dir: string, ...args: string[]) =>
      spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd: dir, env: testEnv, encoding: 'utf8' }).stdout.trim();
    const dir = mkdtempSync(join(tmpdir(), 'al-gate-'));
    git(dir, 'init', '-q', '-b', 'main');
    writeFileSync(join(dir, 'f.txt'), 'one\n');
    git(dir, 'add', 'f.txt');
    git(dir, 'commit', '-qm', 'one');
    writeFileSync(join(dir, 'f.txt'), 'two\n');
    git(dir, 'commit', '-qam', 'two');
    const two = git(dir, 'rev-parse', 'HEAD');
    git(dir, 'revert', '--no-edit', 'HEAD');
    const head = git(dir, 'rev-parse', 'HEAD');
    const r = await run(head, SECRET, dir);
    expect(r.code).toBe(0);
    const body = seen.at(-1)!.body;
    expect(body.history).toHaveLength(3);
    expect((body.history as string[])[0]).toBe(`${head} ${two}`);
    expect(body.reverts).toEqual([`${head} ${two}`]);
  });
});
