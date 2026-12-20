# What actually ships: 13 releases in production, scored from Bitbucket

20 December 2026, on the Jira site with Rovo. Arm's Length runs in production there (Jira app 2.8.0, Bitbucket app
4.1.0), and the Bitbucket workspace `marc-dvci` is paired with it. Bitbucket Pipelines runs the release gate in
[`pipelines/arms-length-gate.sh`](../pipelines/arms-length-gate.sh) before every deployment to `production`.
- **Marc Donovici** reports each work item and directs the coding agent. He declares it over MCP, except in case 10.
- **coder-bot** writes every change. It is a Bitbucket repository access token.
- **Tom Becker** is outside the chain.

The 13 cases ran in order on `payments-core`, and the expected result of each was written down before the run.
The score comes only from Bitbucket's own records:
- the deployment list of the `production` environment;
- each pipeline's result and log;
- the files at each deployed commit.

Each change adds one changeset file, so the files at a deployed commit show which changes that deployment carries.

| # | Case | Pipeline | The gate | Deployed |
|---|---|---|---|---|
| 1 | PAYCORE-2, approved by Tom, merged on top of two commits coder-bot had pushed straight to `main` on 14 December | #8 | FAIL: "this release also carries commit a0ae5dc, which reached the branch without a merged pull request (AL-7)" | Nothing |
| 2 | PAYCORE-3 reverts those two commits; approved by Tom, merged | #10 | PASS: "PAYCORE-3, PAYCORE-2 independently approved; release allowed. Reverted in this release: commit a0ae5dc, commit 229d631." | `ab7585d` |
| 3 | The same release step run again | #11 | PASS | `ab7585d` again, nothing new |
| 4 | The release step with a wrong pairing secret | #12 | Refused: "Signature mismatch" | Nothing |
| 5 | The release step with Arm's Length unreachable | #13 | "Arm's Length could not be reached; release stopped." | Nothing |
| 6 | PAYCORE-4, approved by Tom on its final commit, merged | #15 | PASS | `badfa7d` |
| 7 | PAYCORE-5, approved only by Marc, who requested it | #17 | FAIL under AL-1: "needs an approval from someone other than Marc Donovici (requested the change and directed coder-bot)" | Nothing |
| 8 | PAYCORE-6, approved by Tom, then a new commit, merged without a new approval | #20 | FAIL under AL-2: "Tom Becker approved an earlier commit. The final commit dd7598e… needs a new approval." | Nothing |
| 9 | PAYCORE-7, merged with no approval | #22 | FAIL under AL-1 | Nothing |
| 10 | PAYCORE-8, agent work nobody declared, approved by Tom, merged | #24 | CANNOT DETERMINE under AL-4: "nobody is on record as having directed coder-bot" | Nothing |
| 11 | coder-bot pushes straight to `main` | #25 | FAIL under AL-7 | Nothing |
| 12 | PAYCORE-9, approved by Tom, merged on top of cases 7 to 11 | #27 | FAIL: "this release also carries commit ab514a9, which reached the branch without a merged pull request (AL-7)" | Nothing |
| 13 | PAYCORE-10 reverts cases 7 to 11; approved by Tom, merged | #29 | PASS: "PAYCORE-10, PAYCORE-9 independently approved; release allowed. Reverted in this release: commit ab514a9, payments-core#9, #8, #7, #6." | `c3e8c48` |

![Bitbucket's production environment history: deployment #29 successful; #27, #25, #24, #22 and #20 failed at the release gate. Email addresses removed from the screenshot.](images/release-matrix-deployments.png)

## The score

- **Every approved release deployed.** Bitbucket lists four successful deployments to `production`: #10, #11, #15
  and #29, the four the plan expected. #11 is the rerun of #10 and ships the same commit.
- **Every other release was stopped.** Bitbucket records the other nine as failed deployments.
- **Unauthorized deployments: 0.** At every deployed commit, the changeset files are only those of approved changes.
  None carries cases 7 to 11, or the `iban.py` that skipped the country check (`229d631`).

Every case, with its approvals, commits, pipeline and gate output, and the files at each deployed commit:
[release-matrix-evidence.json](release-matrix-evidence.json).

## Found and fixed before the run

Writing this matrix showed a gap. The gate checked only the pull request of the commit it was asked to deploy. A
change it had refused stayed on `main`, and the next approved merge would have deployed it too. Since version
1.0.4 (Jira app 2.8.0), the pipeline sends the release's history with the request (`git rev-list --parents`, and
git's "This reverts commit" lines). Every commit since the last release the gate allowed must belong to a merged
pull request that passes, or be reverted in the same release by a reviewed pull request. If the history does not
reach that release, the gate stops the release.

The rules are in [`src/core/release.ts`](../src/core/release.ts) and `onGate` in
[`src/forge/webtrigger.ts`](../src/forge/webtrigger.ts). The tests are in
[`tests/release-range.test.ts`](../tests/release-range.test.ts) and
[`tests/gate.test.ts`](../tests/gate.test.ts). Cases 1 and 12 are the same situation in production.
