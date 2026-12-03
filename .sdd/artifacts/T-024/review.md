# Review of PR 1 (T-024)

Verdict: **Ready with nits**. 0 blocking findings, 6 non-blocking findings.
Scope: `git diff master...feat/compare-axes` at 0d9ec59. I read the code and test diffs. I read the plan only through Task 3, and the design through "Left to the builder".

## Findings

- **Non-blocking.** `src/components/CompareView.tsx:65` (`loadedFonts`) and `:32` (`loadParsed`): no committed test covers the merge of two versions that become equal after the load, the cache, or the retry after a failed load. A probe shows that the merge works (see the receipt). I did not examine the cache and the retry in a browser. Suggested test: open `id@9000,id@700` and expect one font.
- **Non-blocking.** `e2e/compare-axes.spec.ts:20`: the old form is used only for 300, the default weight of Akshar. If the parser dropped `id@300`, this test would still pass. Suggested change: use `id@700,id@wght:300`.
- **Non-blocking.** `src/lib/comparedFont.ts:45`: `weightLabel` gives the nearest name. Thus `id@640,id@600` shows "Akshar SemiBold" two times, also in the labels of the legend. The plan asks for `weightLabel`, so this agrees with the plan. Users cannot tell these versions apart by text. Solve it before free weights come (PR 2 and PR 4).
- **Non-blocking.** `src/lib/comparedFont.ts:44`: the axis label has no "Italic". An upright and an italic file of one family, both at `CTRS 50`, get the same label. This also agrees with the plan.
- **Non-blocking.** `src/components/CompareView.tsx:67`: colors now come from the position after failed fonts are removed. Before, a failed font did not change the colors of the later fonts. The plan does not name this change.
- **Non-blocking.** `src/lib/fontInstance.ts:83` and `src/components/LibraryView.tsx:246`: a tag can contain `&`, `#`, `%` or `+`, as the plan permits, but the URL is not encoded. The round trip would fail for such a tag. The Library gives only `wght` now, so this PR cannot cause it. Encode the URL before PR 4 adds free axes.

## Static test change (0d9ec59, `e2e-static/static-build.spec.ts:90`)

**Legitimate update, not a weakened test.**
- The app now writes `id@wght:700`. The plan and the design require this key form.
- The pattern still has both anchors, two ids, and a required number for each. It adds the literal `wght:`. The old pattern must fail on the correct new URL.
- The change was necessary outside the file list of plan Task 3. T-023 reported it.

**Old `id@700` links still have coverage.**
- The static test never opened an old link. It only checked the URL that the app writes.
- Unit tests cover the old form as an input: `test/compareEntries.test.ts` ("the old weight form is an input") and `test/familyFaces.test.ts` ("the compare parameter keeps weights of variable files").
- I removed the old form from a scratch copy. Both tests failed, and 16 passed.
- The browser probe opened `id@700`: one font, "Akshar Bold", x-height 520.
- The browser coverage is weak (see the second finding).

## Review Focus

- Item 1 (damaged URL): pass. The e2e test and the unit tests pass.
- Item 2 (one font two times): pass. The e2e test shows 500 and 520, and each text sets `wght` and `CTRS`.

## Complexity, lint, scope

- No changed function is longer or more nested than the limit. `CompareView` and `CompareStage` were already longer than 40 lines, and they did not grow in nesting.
- ESLint: 33 errors, the baseline count. I did not compare the list of errors with `master`.
- Scope: each changed file belongs to the plan, apart from the static test above.
