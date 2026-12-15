# One pull request, end to end, in production

14 December 2026, on a Jira site with Rovo. Arm's Length runs in production there (Jira app 2.7.0, Bitbucket app
4.1.0). The Bitbucket workspace `marc-dvci` is paired with it, and Bitbucket Pipelines runs the release gate in
[`pipelines/arms-length-gate.sh`](../pipelines/arms-length-gate.sh). Three accounts take part:

- **Marc Donovici** reported the work item PAYCORE-1 and directed the coding agent.
- **coder-bot**, the coding agent, is a Bitbucket repository access token.
- **Tom Becker**, a second account, is outside the chain.

Times are UTC. The MCP calls went through `mcp.atlassian.com` with OAuth 2.1 and PKCE, as the signed-in developer.
Every verdict below is the `change-evidence` tool's answer at that moment. All six answers are in
[live-run-evidence.json](live-run-evidence.json).

| Time | What happened | Arm's Length's answer |
|---|---|---|
| 22:14:57 | The coding agent's client calls `declare-agent-work` for PAYCORE-1 over MCP | Marc recorded as the principal of branch `PAYCORE-1-iban-country-check`, in 5.3 s |
| 22:15 | coder-bot commits and opens pull request #2 | |
| 22:17 | Marc approves | **FAIL** under AL-1: "marc-dvci/payments-core#2 needs an approval from someone other than Marc Donovici (requested the change and directed coder-bot)." |
| 22:18 | Tom approves | **PASS**: "independent approval by Tom Becker" |
| 22:19:25 | coder-bot pushes commit `79a599d` to the branch | **FAIL** under AL-2: "Tom Becker approved an earlier commit. The final commit 79a599d… needs a new approval." Bitbucket still shows Tom's approval. |
| 22:20:32 | Tom approves the final commit | **PASS** |
| 22:20:57 | Marc merges | Merge commit `3e5c64a`; the on-merge check passes |
| 22:28:08 | Pipeline #4 runs the release step on `main` | Gate: "Arm's Length PASS: marc-dvci/payments-core#2: independent approval by Tom Becker." The step deploys `3e5c64a`, and Jira records the production deployment on PAYCORE-1 |
| 22:29:09 | coder-bot pushes commit `a0ae5dc` straight to `main`, with no pull request | Tests pass; the gate stops the deployment under AL-7 (pipeline #6) |

Pipeline #5, coder-bot's first push to `main`, stopped at its test step: that change broke a unit test.

| The merged pull request, with Arm's Length's card | The gate in Pipelines |
|---|---|
| ![Pull request #2 merged: Marc Donovici and Tom Becker approved; Arm's Length PASS, independent approval by Tom Becker](images/live-pr-merged.png) | ![Pipeline #6: Arm's Length FAIL under AL-7 for a commit pushed to main without a pull request](images/live-gate-refused.png) ![Pipeline #4: Arm's Length PASS, then the deployment](images/live-gate-allowed.png) |

## Found and fixed during the run

The first run of the release step on the merge commit, pipeline #3, was refused under AL-7. Bitbucket names a pull
request's merge commit by a 12-character prefix (`3e5c64a356ce`), and Pipelines passes the full hash, so the gate
could not match the two. The Bitbucket app now reads the full hash of the merge commit before it sends the pull
request to Jira, and leaves the record incomplete when it cannot
([`bitbucket/src/pullrequest.ts`](../bitbucket/src/pullrequest.ts),
[`tests/bitbucket-merge-commit.test.ts`](../tests/bitbucket-merge-commit.test.ts)). Once Bitbucket app 4.1.0 was
deployed, pipeline #4 ran the same commit through the gate and deployed it.

## Timings

| Call | Time |
|---|---|
| MCP `initialize`, `tools/list` (3 tools) | 130 ms, 357 to 510 ms |
| `declare-agent-work` | 5.3 s |
| `change-evidence` | 1.1 to 3.4 s |
| Release step, gate included | 7 s (pipeline #4), 11 s (pipeline #6) |
