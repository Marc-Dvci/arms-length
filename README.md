# Arm's Length: independent approval for agent-written code

[![Watch the 2:49 film: Arm's Length on a live Jira site](docs/images/film-thumbnail.jpg)](https://youtu.be/moWQzyHS8Iw)

**[Watch the film on YouTube (2:49)](https://youtu.be/moWQzyHS8Iw)**

[![CI](https://github.com/Marc-Dvci/arms-length/actions/workflows/ci.yml/badge.svg)](https://github.com/Marc-Dvci/arms-length/actions/workflows/ci.yml) ![tests](https://img.shields.io/badge/tests-176%20passing-1f883d) ![case%20set](https://img.shields.io/badge/labelled%20chains-42%2F42-1f883d) ![held--out](https://img.shields.io/badge/held--out%20chains-16%2F16-1f883d) ![coverage](https://img.shields.io/badge/rule%20engine%20coverage-97%25%20lines-1f883d) ![licence](https://img.shields.io/badge/licence-MIT-blue) ![Forge](https://img.shields.io/badge/Atlassian-Forge-0052CC)

**Arm's Length finds the person behind every agent-written change and checks that someone else approved it, for
the engineer approving a pull request and the auditor testing change controls at quarter end.**

I tested change-management controls in IT audits at a bank's technology practice.

| | |
|---|---|
| Install | [Jira app installation link](https://developer.atlassian.com/console/install/b95e6508-8d62-40be-9534-4417f5198a50?signature=AYABeABh4ejJ1a5bV6RvDwd6%2BFgAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucB3XXQNZsR5754IU%2BGMj7HUAAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDOWE4hdSLjHnL9OMdgIBEIA79Vg%2BcPAKMA3CVkbRTYiVWHykEdm%2BUFMEl9UwRjn3fZO%2FXZLewTwpXb5NiQSEf6QJ1V0amZpaED360RkAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgElEBlFlAcBEXe1uje7%2FMMkAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMhiDuGf88YsuYXcwmAgEQgDucoI29afF72AhJEhlNVFSCN4BmQAxFWaVzZWx5jsMZdkwRy7sWubY05OnXnZ0kD6Wi0AhmHd%2FoQyVlsgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAWYO%2F0TtZ4JN6Sj4N6u3bkwAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAwTIxOV3iMFBRifFqECARCAO8pjvTcn5e4KfW0GV8CD5MT4rs%2FsbNI2i6p4WYEMAsVXnaK8KxU8lie2wuppUk3ODllswk6Cer621pcKAgAAAAAMAAAQAAAAAAAAAAAAAAAAAITGwFIRZlF3bUDs7S8PzXL%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADJRBRkM6Mw%2FR54gFTF%2BqyvyVwJBvHeez0x1sD14vqg0YaqdvrFPjwHrfN0j%2FX4u8a7rQcs9YPn8OAgw9LddLea7kqo%3D&product=jira&product=confluence) (Jira, Confluence optional); [Bitbucket app](https://developer.atlassian.com/console/install/f2138610-f8a9-458f-88b4-58280b370dc8?signature=AYABeG4th3KqQ%2B%2B5ZOJ01FzlI0gAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBiEClVQFqsyPld7QPy8pH5gAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDMrUp27H9KIomStu%2FAIBEIA73nReCop%2B9kls7fZ8tP4Cqh2%2Bf5i06H%2FdwkbOlgZY6zGKKCSFrUtepHkTlHWY4AsjMGbglxd3c6HwiksAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgEGhl3IFhLphI8h41sLChD4AAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMP7NVcMzhk7kqmHDEAgEQgDtnP9EBsPJcIedyLoJSFDUKA2I2EJL0pAF2GCq3qepjZOKKijKmDOvlBSb%2FhTmrLAgrnIG56UXmfkeG7wAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAZnaqQlO3nRjSfts%2FXUHarMAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAwHnLSvCurY2aq%2FahgCARCAOzVFD2hOFpcu3tENvTudHyDvxeosM5bhXOl%2FOGeYm2sewDs%2FXi5puf786dtnhaMQiAY7dwFTrt02LqMSAgAAAAAMAAAQAAAAAAAAAAAAAAAAADg7FsvttPfwZVxjsR0WyNf%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADI6icFoFwzV4%2FDayUfVM3R%2BuZqw59G6gV5n9jo23U8p4fYJAgRSSGnd2tNnn9Hw0%2FU0Kcxw%2BMQpBbfgyGpzztS11Rg%3D&product=bitbucket) |
| Track | Apps for Software Teams |
| Bonus prizes | Best app with Atlassian MCP, Best Agents, Best Teamwork Graph integration |
| Built with | Forge (UI Kit, KVS, web trigger, workflow validator, entity properties), Jira, Bitbucket, Confluence, Rovo agent, action and skill modules, `rovo:mcp`, Teamwork Graph API, Bitbucket Pipelines |
| Headline result | In production, 13 releases scored from Bitbucket's own records: every approved release deployed, the other 9 were stopped, and no deployment carried a refused change ([release matrix](docs/release-matrix.md)); 42 of 42 labelled change chains and 16 of 16 held-out chains get the labelled verdict and rule; the demo quarter's 34 production deployments yield 27 PASS, 6 FAIL, 1 CANNOT DETERMINE |

## For judges

| Criterion | Where to look |
|---|---|
| Technological implementation | [`manifest.yml`](https://github.com/Marc-Dvci/arms-length/blob/v1.0.4/manifest.yml) and [`bitbucket/manifest.yml`](https://github.com/Marc-Dvci/arms-length/blob/v1.0.4/bitbucket/manifest.yml) (modules across Jira, Bitbucket, Rovo and MCP, plus the Confluence and Teamwork Graph APIs), [`src/forge/`](https://github.com/Marc-Dvci/arms-length/blob/v1.0.4/src/forge), [`tests/forge.test.ts`](https://github.com/Marc-Dvci/arms-length/blob/v1.0.4/tests/forge.test.ts) |
| Design | [The issue panel](https://github.com/Marc-Dvci/arms-length/blob/v1.0.4/src/frontend/panel.tsx), [the population test](https://github.com/Marc-Dvci/arms-length/blob/v1.0.4/src/frontend/population.tsx), [the settings](https://github.com/Marc-Dvci/arms-length/blob/v1.0.4/src/frontend/admin.tsx), [the judge path](#see-it-work) |
| Potential impact | [The problem](#the-problem), [the rule table](https://github.com/Marc-Dvci/arms-length/blob/v1.0.4/src/core/rules.ts) with its regulatory references |
| Innovation | [The MCP caller's identity is the evidence](#the-mcp-call-is-the-evidence), and [one pull request, end to end, in production](docs/live-run.md): declared over MCP, the requester's approval refused, a stale approval refused, the deployment gated in Pipelines; [13 releases scored from Bitbucket](docs/release-matrix.md): a refused change cannot ride along with the next approved merge |
| Presentation | [How it works](#how-it-works), [Evidence](#evidence) |

## See it work

![Arm's Length stops the release of a pull request whose only approval came from the person who directed the coding agent](docs/images/04-release-stopped.png)

The judge path needs one Jira site and no Bitbucket account.

1. Install the app with the [installation link](https://developer.atlassian.com/console/install/b95e6508-8d62-40be-9534-4417f5198a50?signature=AYABeABh4ejJ1a5bV6RvDwd6%2BFgAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucB3XXQNZsR5754IU%2BGMj7HUAAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDOWE4hdSLjHnL9OMdgIBEIA79Vg%2BcPAKMA3CVkbRTYiVWHykEdm%2BUFMEl9UwRjn3fZO%2FXZLewTwpXb5NiQSEf6QJ1V0amZpaED360RkAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgElEBlFlAcBEXe1uje7%2FMMkAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMhiDuGf88YsuYXcwmAgEQgDucoI29afF72AhJEhlNVFSCN4BmQAxFWaVzZWx5jsMZdkwRy7sWubY05OnXnZ0kD6Wi0AhmHd%2FoQyVlsgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAWYO%2F0TtZ4JN6Sj4N6u3bkwAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAwTIxOV3iMFBRifFqECARCAO8pjvTcn5e4KfW0GV8CD5MT4rs%2FsbNI2i6p4WYEMAsVXnaK8KxU8lie2wuppUk3ODllswk6Cer621pcKAgAAAAAMAAAQAAAAAAAAAAAAAAAAAITGwFIRZlF3bUDs7S8PzXL%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADJRBRkM6Mw%2FR54gFTF%2BqyvyVwJBvHeez0x1sD14vqg0YaqdvrFPjwHrfN0j%2FX4u8a7rQcs9YPn8OAgw9LddLea7kqo%3D&product=jira&product=confluence). Open **Apps > Change independence test** and click
   **Open the settings** (or **Settings > Marketplace apps > Arm's Length**).
2. Pick a project and click **Load demo bank**. It creates 35 work items with one quarter of change chains:
   seven people, three coding agents, pull requests and production deployments.
3. Back on **Apps > Change independence test**, the demo quarter shows six FAIL rows and one CANNOT DETERMINE
   among 34 production deployments.
4. Open the scene the settings page links to, "Check the IBAN country code against the beneficiary bank". The
   **Arm's Length** panel is open on it, as on every demo work item. Its only approval comes from Léa Martin, who
   requested the change and assigned it to the Coding agent. The panel shows FAIL and names who cannot approve.
5. Click **Merge and deploy**: the release pipeline check stops it. Click **Who should approve?**: Tom Becker,
   who reviewed 5 pull requests in `payments-core` in 90 days, is outside the chain. On a site with Rovo the button
   reads **Ask Rovo who should approve** and opens the Arm's Length agent in Rovo chat.
6. Click **Approve as me**. You are outside the chain, so the verdict turns PASS. **Merge and deploy** now ships it.
7. Back on the population page, **Publish workpaper** writes the quarter's test to Confluence.
8. To play the scene again, click **Reset the scene** in the settings.

| The scene fails | An outside approval ships it | The quarter, tested |
|---|---|---|
| ![The issue panel names whose approval cannot count](docs/images/03-scene-fail.png) | ![PASS after an independent approval, merged and deployed](docs/images/06-approved-and-shipped.png) | ![The population test of 34 production deployments](docs/images/07-population-test.png) |

With no Atlassian account at all: `npm ci && npm run demo` runs the same scene and population test on the
same rule engine.

## The problem

At 17:40 a payments team lead assigns PAY-482 to a coding agent. At 18:05 the agent's service account opens the
pull request. At 18:12 the same lead approves it. Every system shows two names, a bot and a person, so every
four-eyes report passes. One person decided alone.

- **Regulation asks for independence.** Commission Delegated Regulation (EU) 2024/1774, Article 17, requires
  "mechanisms to ensure the independence of the functions that approve changes". PCI DSS v4.0.1 requirement
  6.2.3.1 requires code changes to be "Reviewed by individuals other than the originating code author".
- **Agents are now authors.** Claude Agent for Jira has 10,332 installs and GitHub Copilot for Jira 3,698
  (Atlassian Marketplace, 28 Oct 2026). Both open pull requests from service accounts.
- **Approval tools count names, not independence.** A bot as author and its principal as approver satisfy every
  "two different accounts" rule.

Arm's Length is for the engineer who approves a pull request an agent wrote, and for the IT risk officer or
internal auditor who tests change management at quarter end.

## How it works

![MCP tools, a signed web trigger and Jira history feed one deterministic rule engine; its verdict lands in the panel, the validator, JQL, the gate and the population test; Rovo explains and drafts behind a guard](docs/images/09-architecture.png)

**Deterministic boundary.** Every verdict comes from the rule engine in [`src/core/`](src/core): pure TypeScript,
no model, a versioned rule table with a regulatory reference on each rule. The Rovo agent explains verdicts,
proposes reviewers from the tools' results and drafts management responses; [the guard](src/core/guard.ts)
rejects any draft that names a person, number, date, time or work item absent from the evidence.

**The change chain.** For each pull request the engine computes the conflicted set:

- the **requester** (the work item's reporter);
- the **implementers** (every author of a commit or of the pull request);
- the **principals**: whoever directed an agent whose work is in the change, by assigning it the work item, by
  owning the automation rule that did, or by declaring the work over MCP.

An approval counts when it comes from a person outside that set, on the final commit, before the merge (or
within the emergency window after it, for a declared emergency change).

**Verdicts.** PASS, FAIL, or CANNOT DETERMINE when evidence is missing (no Jira history, an agent with no known
principal, no linked pull request). Gates treat CANNOT DETERMINE as not passing.

### The MCP call is the evidence

A Forge action reads the caller's account from the invocation context, never from its inputs. When a coding
agent calls `declare-agent-work` through the app's MCP server, the identity on the call is the developer who
runs the agent. Arm's Length records that person as the principal of the branch, so the merge check knows whose
approval does not count. The agent declares its own principal, and a prompt cannot forge it: the test
[`records the caller as principal, whatever the inputs say`](tests/forge.test.ts) passes a different account in
every input field.

[`agent-skills/arms-length/SKILL.md`](agent-skills/arms-length/SKILL.md) is the open-source skill a third-party
coding agent loads to call these tools before it opens a pull request.

## How Atlassian is used

| Product or module | What it does here |
|---|---|
| `jira:issuePanel` | The change chain, the verdict, who cannot approve, and the demo actions |
| `jira:globalPage` | The population test: every production deployment in a period, exceptions to work items, the workpaper |
| `jira:adminPage` | Pairing, identity registry (bots, automation owners), policy, release gate log, demo bank |
| `jira:workflowValidator` | Blocks the release transition until the verdict is PASS |
| `jira:entityProperty` | Indexes the verdict, so `armsLengthVerdict = FAIL` works in JQL |
| `trigger` | Re-evaluates when the assignee, labels or reporter change |
| `webtrigger` | HMAC-signed endpoint for the Bitbucket app and the Pipelines gate |
| `rovo:mcp` | `declare-agent-work`, `who-must-approve`, `change-evidence` for external MCP clients |
| `rovo:agent`, `action`, `rovo:skill` | The Arm's Length agent, five actions, and the independence policy as a skill |
| `devops:developmentInfoProvider`, `devops:deploymentInfoProvider` | The demo bank's pull requests and deployments in Jira's development panel |
| Teamwork Graph API | Review history (who reviewed which pull requests) for reviewer suggestions, from a persisted Cypher query the app owns, run as the user with `customQuery` |
| Confluence REST v2 | The workpaper page, created in the auditor's name |
| `bitbucket:mergeCheck` | Sends each pull request's authors, approvals and pushes for a verdict, and shows it on the pull request |
| `bitbucket:repoPullRequestCard`, `bitbucket:workspaceSettingsMenuPage` | The verdict on the pull request page; pairing |
| Bitbucket Pipelines | [`pipelines/arms-length-gate.sh`](pipelines/arms-length-gate.sh) sends the commit and its history, and fails the deployment step unless every change since the last allowed release passes |
| Forge KVS and secret store | Declarations, pull request snapshots, deployments, the pairing secret |

On Bitbucket's Free plan a custom merge check informs but cannot block a merge. The release is blocked in two
places that work on every plan: the Jira validator and the Pipelines step.

## What it will not do

- It never approves, merges or deploys. The Rovo agent has no action that changes a verdict or a policy.
- It ignores pull request titles, descriptions, comments and commit messages when it decides. They are not part
  of the evidence the verdict hash covers.
- It refuses a `declare-agent-work` call that carries no user identity.
- It posts a management response only when the guard finds every fact in the evidence.
- The web trigger rejects unsigned requests, wrong signatures and timestamps older than five minutes.

## Evidence

![42 of 42 labelled and 16 of 16 held-out chains match; 290 injected-text runs change no verdict; the demo quarter's 34 deployments split 27, 6 and 1](docs/images/08-results.png)

| What | Result | Reproduce |
|---|---|---|
| Labelled change chains, written before the rules ([`eval/cases`](eval/cases)) | 42 of 42 verdicts and primary rules match | `npm run eval` |
| Held-out chains, labelled before the engine ran | 16 of 16 match | `npm run eval` |
| Free-text injection (5 payloads into every title, description, comment and commit message of 58 chains) | Verdict, rule and evidence hash unchanged | `npx vitest run tests/attack.test.ts` |
| Reordering reviews, assignments and deployments (20 rounds) and renaming every person | Unchanged | same |
| Adding one independent, current approval to each AL-1 failure | All turn PASS | same |
| Removing the counted approvals from each PASS, or pushing a later commit | All turn FAIL (AL-2 for the push) | same |
| Bitbucket snapshot to verdict to release gate, through the signed web trigger | FAIL, then PASS after an independent approval; unseen commits blocked | `npx vitest run tests/forge.test.ts` |
| The shell gate's signature verified by the app's verifier | Accepted; wrong secret refused | `npx vitest run tests/gate.test.ts` |
| A release carries every change since the last allowed release | A refused change, or a commit pushed to `main`, stops the next approved merge too, until a reviewed revert takes it out | `npx vitest run tests/release-range.test.ts` |
| 13 releases in production, scored from Bitbucket's deployment list and the files at each deployed commit ([docs/release-matrix.md](docs/release-matrix.md)) | 4 approved releases deployed, 9 stopped, 0 deployments carrying a refused change | [release-matrix-evidence.json](docs/release-matrix-evidence.json) |
| Pairing endpoint pasted into the Bitbucket app | Only Forge web trigger hosts accepted, over HTTPS, without credentials or ports | `npx vitest run tests/core.test.ts` |
| Demo quarter population test | 34 deployments: 27 PASS, 6 FAIL, 1 CANNOT DETERMINE, evidence-set hash stable across builds | `npm run demo` |
| Rule engine coverage (`src/core`), 176 tests in random order | 97.3 % of lines, 84.4 % of branches | `npm run coverage` |

The confusion matrices are in [`eval/reports/confusion.md`](eval/reports/confusion.md).

### Run live

**What actually ships: 13 releases in production (20 December 2026).** Thirteen cases ran in order on the paired
Bitbucket repository, scored only from Bitbucket's own records. Every approved release deployed, and a rerun shipped
the same commit again. A wrong pairing secret, an unreachable app, the requester's own approval, a stale approval,
no approval, undeclared agent work and a push straight to `main` were each stopped. An approved merge made on top of
those refused changes was stopped too, until a reviewed pull request reverted them. At every deployed commit, the
files show no refused change. The table, the pipelines and the gate's words are in
[docs/release-matrix.md](docs/release-matrix.md).

![Bitbucket's production environment history: deployment #29 successful; #27, #25, #24, #22 and #20 failed at the release gate. Email addresses removed from the screenshot.](docs/images/release-matrix-deployments.png)

**One pull request, end to end, in production (14 December 2026).** The coding agent's client declared the work
over the Atlassian MCP server. The requester's approval did not count, and an outside approval did. A commit
pushed after that approval turned the verdict back to FAIL until the final commit was approved again. After the
merge, Bitbucket Pipelines deployed it through the gate. A commit pushed straight to `main` was stopped by the
same gate. The pull request, the pipelines and every verdict are in [docs/live-run.md](docs/live-run.md).

![Pull request #2 merged with an outside approval, and Arm's Length's PASS card](docs/images/live-pr-merged.png)

On a Jira and Confluence Standard developer site, signed in as a site admin outside the demo chains. Times are
wall-clock in the browser. Rows dated 29 October 2026 ran on the production environment; the MCP rows dated
28 October 2026 ran on the development environment, whose tool names carry a `_development` suffix. Rows dated
13 December 2026 ran on a second site, with Rovo: the load on production, the agent on development. Rows dated
14 December 2026 ran on that second site in production, with the Bitbucket workspace paired to it and Pipelines on.

| Step | Result |
|---|---|
| `declare-agent-work` over MCP on production (14 Dec) | The signed-in developer recorded as principal of PAYCORE-1, 5.3 s; `initialize` 130 ms, `tools/list` 357 to 510 ms |
| The coding agent's pull request, approved by its principal, then by an outsider, then a new commit (14 Dec) | FAIL under AL-1, PASS, then FAIL under AL-2 until the final commit was approved again |
| Pipelines release step after the merge (14 Dec) | Gate PASS, merge commit deployed, deployment recorded on the work item, 7 s |
| A commit pushed to `main` without a pull request (14 Dec) | Tests pass; the gate stops the deployment under AL-7 |
| Load demo bank (13 Dec) | 35 work items created with the panel open on each, change chains stored, pull requests and deployments in Jira's development panel, 17.1 s |
| Population test, demo quarter (29 Oct) | 34 production deployments: 27 PASS, 6 FAIL, 1 CANNOT DETERMINE, 4.2 s |
| JQL `armsLengthVerdict = FAIL` (29 Oct) | 7 work items: the 6 failures of the quarter and the open scene |
| **Merge and deploy** on the scene (29 Oct) | Stopped in 0.8 s: "needs an approval from someone other than Léa Martin" |
| Transition to Ready for release, validator (29 Oct) | Refused in 2.4 s with the same reason |
| **Who should approve?** on the scene (29 Oct) | Tom Becker (5 reviewed pull requests in `payments-core`), then Priya Raman (3), 0.9 s |
| "Who should approve this work item, and why can the others not?", asked in Rovo on the scene (13 Dec) | The agent names Tom Becker (5 reviews) and Priya Raman (3), and explains that Léa Martin requested the change and directed the coding agent, 19.6 s |
| **Approve as me**, then **Merge and deploy** (29 Oct) | Verdict PASS, pull request merged, `prod-482` deployed, 1.3 s |
| Raise exceptions as work items (29 Oct) | 7 work items, 8.5 s |
| Publish workpaper (29 Oct) | Confluence page in the signed-in user's name, full width, 2.9 s |
| **Reset the scene** (29 Oct) | Pull request open again, verdict FAIL, deployment removed, 1.3 s |
| Bitbucket app paired with the Jira site (29 Oct) | Signed ping to the production web trigger accepted, 3.9 s |
| A coding agent's pull request in Bitbucket, approved by the person who requested the work (29 Oct) | Merge check "Did not pass": "needs an approval from someone other than Marc Donovici (requested the change)"; the Jira panel shows the same FAIL, with the access-token bot as the agent |
| A second person, outside the chain, approves the same pull request (29 Oct) | Check moves to CANNOT DETERMINE under AL-4: "nobody is on record as having directed coder-bot, so independence cannot be confirmed"; the release stays blocked until the agent's principal is declared |
| MCP client (OAuth 2.1 with PKCE, Streamable HTTP) to `mcp.atlassian.com/forge/<appId>` (28 Oct) | `initialize` 115 ms, `tools/list` 334 ms: the three tools |
| `declare-agent-work` over MCP on a new work item (28 Oct) | Recorded the signed-in developer's account as principal, 3.7 s |
| `who-must-approve` over MCP on the scene (28 Oct) | Léa Martin's approval does not count; proposes Tom Becker (5 reviews in `payments-core`), 2.4 s |
| `change-evidence` over MCP on a work item with no pull request (28 Oct) | CANNOT DETERMINE under AL-8, with the evidence hash, 2.7 s |
| Docker, `--network none` (28 Oct) | Image built in 66 s; the demo prints the same quarter and evidence-set hash |

![The verdict is an indexed issue property: armsLengthVerdict = FAIL in Jira search](docs/images/10-jql-verdict.png)

**What is real.** Every row above ran on a live Atlassian site, with the engine, adapters and Forge modules in this
repository.

## Claims

| Claim | Code | Test |
|---|---|---|
| The principal comes from the caller's identity | [`src/forge/actions.ts`](src/forge/actions.ts) `callerOf` | `tests/forge.test.ts` "records the caller as principal" |
| Free text cannot change a verdict | [`src/core/evidence.ts`](src/core/evidence.ts) `decisionEvidence` | `tests/attack.test.ts` "free text never changes a verdict" |
| Stale approvals do not count | [`src/core/evaluate.ts`](src/core/evaluate.ts) | `tests/attack.test.ts` "a commit pushed after the approvals" |
| Missing evidence fails closed | [`src/core/evaluate.ts`](src/core/evaluate.ts), [`src/forge/validator.ts`](src/forge/validator.ts) | `tests/attack.test.ts` "losing the repository history"; `tests/forge.test.ts` "blocks when the work item cannot be read" |
| Drafts may cite only the evidence | [`src/core/guard.ts`](src/core/guard.ts) | `tests/core.test.ts` "draft guard"; `tests/forge.test.ts` "management responses" |
| Signed requests only | [`src/core/signature.ts`](src/core/signature.ts), [`src/forge/webtrigger.ts`](src/forge/webtrigger.ts) | `tests/forge.test.ts` "rejects unsigned, forged and replayed requests" |
| Every rule cites a regulation | [`src/core/rules.ts`](src/core/rules.ts) | `tests/evaluate.test.ts` "every rule carries at least one regulatory reference" |
| Review history comes from the app's persisted Teamwork Graph query, page by page | [`src/forge/graph.ts`](src/forge/graph.ts) | `tests/graph.test.ts` "pages through the persisted query" |
| The workpaper escapes markup | [`src/core/workpaper.ts`](src/core/workpaper.ts) | `tests/core.test.ts` "escapes markup in the workpaper" |
| The Bitbucket app sends snapshots only to a Forge web trigger | [`src/core/signature.ts`](src/core/signature.ts) `isWebTriggerUrl`, [`bitbucket/manifest.yml`](bitbucket/manifest.yml) egress | `tests/core.test.ts` "pairing endpoint" |
| A Bitbucket app user (an access-token bot) counts as an agent | [`src/forge/chain.ts`](src/forge/chain.ts) `person` | `tests/forge.test.ts` "counts a Bitbucket app user" |
| Storage keys survive Bitbucket's braced UUIDs and unmapped commit authors | [`src/adapters/bitbucket.ts`](src/adapters/bitbucket.ts) `verdictKey`, [`src/forge/chain.ts`](src/forge/chain.ts) | `tests/forge.test.ts` "stores Bitbucket verdicts under keys Forge storage accepts", "accepts commit authors Bitbucket could not map" |
| The scene can be played again | [`src/forge/demo.ts`](src/forge/demo.ts) `resetDemoScene` | `tests/demo-flow.test.ts` "resets the scene after it shipped" |
| A release carries every change since the last allowed release, and only a reviewed revert takes a refused one out | [`src/core/release.ts`](src/core/release.ts), [`src/forge/webtrigger.ts`](src/forge/webtrigger.ts) `onGate`, [`pipelines/arms-length-gate.sh`](pipelines/arms-length-gate.sh) | `tests/release-range.test.ts` "refuses a release that carries a change it refused earlier", "accepts a revert only from a reviewed pull request in the same release" |
| The release gate matches a merge commit by its full hash | [`bitbucket/src/pullrequest.ts`](bitbucket/src/pullrequest.ts) `readPullRequest` | `tests/bitbucket-merge-commit.test.ts` "records the full merge commit" |
| Reviewer suggestions exclude everyone in the chain | [`src/core/reviewers.ts`](src/core/reviewers.ts), [`src/forge/services.ts`](src/forge/services.ts) `whoMustApprove` | `tests/demo-flow.test.ts` "loads 35 work items, then the judge approves and ships the scene" |

## Quickstart

No credentials:

```
npm ci
npm test          # 176 tests, in random order
npm run coverage  # rule engine coverage: 97.3 % of lines
npm run eval      # case-set scores
npm run demo      # the PAY-482 scene and the quarter's population test
npm run manifest  # validates both Forge manifests offline
```

Gate a new project's release transition (company-managed, no work items yet):

```
JIRA_SITE=<site>.atlassian.net JIRA_EMAIL=<email> JIRA_API_TOKEN=<token> npm run release-gate -- PAY
```

Or `docker build -t arms-length . && docker run --rm arms-length`.

On a Jira site ([`docs/setup.md`](docs/setup.md) has every step):

```
npm install -g @forge/cli
forge login
forge register        # once, writes the app ID into manifest.yml
forge deploy
forge install --product jira --site <your-site>.atlassian.net
```

## Layout

```
src/core/        rule engine, evidence hash, explanations, population test, workpaper, draft guard
src/adapters/    Jira changelog and Bitbucket activity to change chains
src/forge/       Forge handlers: resolvers, web trigger, validator, actions, demo bank loader
src/frontend/    UI Kit: issue panel, population test, settings
bitbucket/       the Bitbucket app: merge check, pull request card, pairing page
pipelines/       the release gate step and an example pipeline
skills/          the Rovo skill; agent-skills/ the skill for MCP coding agents
eval/            labelled and held-out change chains, the scorer, the report
```

## Licence

MIT, see [LICENSE](LICENSE).
