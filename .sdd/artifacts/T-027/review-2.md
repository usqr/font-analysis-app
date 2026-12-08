# Second review of PR 2 (T-027)

Verdict: **Ready with nits**. 0 blocking findings, 4 non-blocking findings.
Scope: 9467a46 and 813b9ea, against `review.md`. The first review covers the rest of the branch diff.

## Blocking findings of the first review

- **B1 is fixed.** `src/components/analyze/AnalysisPanel.tsx:36` uses `allAxisValues`. The test at `e2e/analyze-axes.spec.ts:97` passes at 813b9ea and fails on the source of 703a172.
- **B2 is fixed.** `src/components/analyze/useAxesUrl.ts:33-39` uses a ref that is valid for one parameter change. The test at `e2e/analyze-axes.spec.ts:230` passes at 813b9ea. On 703a172 it fails (400, expected 520).
- On 703a172, the new spec gives 6 failures: B1, N1, N2, N3, N4 and B2. The unit file gives 3 failures. The test of N6 passes on 703a172, as the receipt says. The N6 result with the guard removed is not repeated here.

## Non-blocking

- **R1 (not from this branch).** `e2e-static/static-build.spec.ts:83`: the test "compare shows two weights of a variable font from the tray" is flaky. It is now T-038.
  - The button gets no pointer events, because its tile does not have the hover. In the failure image, the grid is scrolled and the hover is on a different tile ("Agu Display", not "42dot Sans"). From the image and the call log, the scroll after `card.hover()` is the probable cause. It is not proved.
  - Rates: 813b9ea failed 3 of 12 repeats, and 1 full run. 8d47f04 (before this branch) failed 1 of 12 repeats with the same test. Thus the problem is older than the branch. The sample is too small to prove equal rates. The branch does not change `library.css` or the Library components. It does change `ui.css`, which the Library page also loads.
- **R2.** `src/components/analyze/useAxesUrl.ts:47`: if React shows the old parameter again before it shows the write (a fast Back), `changed` stays false and the ref keeps its value. Then a later link with that value looks like a write, and the app writes over it. This is from code reading only. The receipt of T-036 names the risk.
- **R3.** `src/components/AnalyzeView.tsx`: after a parse failure, the page shows the earlier font under the URL of the damaged font, with no error text. The heading was the same on 703a172. The URL part (N1) is fixed.
- **R4.** `src/components/axes/AxisControls.tsx:20`: two instances with the same name and the same values keep one label, and the second can never show as selected. No effect on the axes. A test fixes the names (`test/analyzeHelpers.test.ts:79`).

## No new problem found in 9467a46

- Race of the new ref: 50 slider changes with gaps of 70 to 140 ms, and 25 changes with a CPU slowdown of 3. The slider did not go back, and the URL had the last value. A slowdown of 6 ran into the test limit on both 813b9ea and 703a172, so it gives no result.
- Damaged font, then a slider change, then Back: the URL of the damaged font gets no axes, and Back gives 640.
- The other answers of T-036 (N5 declined, N7 documented, N8 moved to a hook) are acceptable.

## The wait of T-037 does not weaken the test

- `.compare-page` is the single root of `CompareView.tsx:155`, also in the failed state. Thus the wait is not empty. Retries, limits and `toBe(1)` did not change.
- Mutated copies of the product: no mutation passed. No cache failed (received 4, expected 1). A failed load that stays in the cache failed.
