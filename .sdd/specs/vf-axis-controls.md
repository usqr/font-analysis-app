# Shared axis controls and named instances

**Ledger ID:** T-025   **Agent:** general-purpose   **Depends on:** T-024

## Context
- Plan: `docs/superpowers/plans/2026-12-03-variable-font-analysis.md`, "### Task 4:", with "Global Constraints" and "Review Focus".
- Design: `docs/superpowers/specs/2026-12-03-variable-font-analysis-design.md`.

The user approved both files. Do not redesign. If they contradict the code, block the task.
If the task was reopened, read the latest `review.md` of the review of PR 2 and fix its findings in a new commit.

## Branch
Create the branch: `git switch -c feat/axis-controls feat/compare-axes` (the current branch must be `feat/compare-axes`). If `feat/axis-controls` exists (a reopened task), switch to it.

## Change and contracts
Do all the steps of plan Task 4. The "Interfaces" of that task are the contract for later tasks.

## Out of scope
All other plan tasks.

## Rules
- The branches are stacked: `feat/compare-axes` (exists, checked out) -> `feat/axis-controls` -> `feat/axis-sweep` -> `feat/compare-versions`. The first task of each later PR creates its branch from the preceding one. Never push, merge, rebase, or touch `master`.
- All agents share one working tree. Do not stash, reset or clean it. Uncommitted `.sdd/` files belong to the ledger.
- Before each commit, run `. /tmp/claude-1000/s/901064147741/scratchpad/gitid.sh` in the same shell. It sets the author variables. Do not change the git config.
- End each commit message with these two lines:
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01M9qXXBbpPqSCocb4BL7vBt
  ```
- Stage only the files of the task, by name. Do not commit `google-fonts/` or logs.
- Commit as the plan task says. This replaces the "do not commit" default of the agent contract.
- Use TDD as in the plan. Write the test, see it fail, then implement.
- Run the checks of the plan and report the real results in the receipt. Baseline: 194 unit tests pass, 33 old lint errors. No new lint error is permitted.
- Report a check that fails or cannot run: block the task, or state it in the receipt. Never weaken a test to make it pass.
- Follow `AGENTS.md`. Write documentation prose in ASD-STE100 Simplified Technical English.

## Acceptance criteria
- [ ] axisInput and analyzeHelpers unit tests pass
- [ ] e2e/analyze-axes.spec.ts passes: 640, 9000, Light, x

## Verification
```bash
npx tsx --test test/axisInput.test.ts test/analyzeHelpers.test.ts
npx tsc -b
npx playwright test e2e/analyze-axes.spec.ts
npm run test:unit
npx eslint .
```
