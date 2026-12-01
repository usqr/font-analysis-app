# T-019: Monospace is never Text

The T-008 review (`.sdd/artifacts/T-008/review.md`) found that Atkinson Hyperlegible Mono is classified as Text. The user decided at T-004 that monospace families are never Text. Apply the monospace exclusion to all paths of the Text rule, including the `/Purpose/Easy Reading` path.

- Change only `src/lib/filters/taxonomy.ts` and `test/taxonomy.test.ts`.
- Add a regression test: Atkinson Hyperlegible Mono is not Text, Atkinson Hyperlegible is Text.
- Also fix any other T-008 nit in `taxonomy.ts` that is small and safe; list the rest in the receipt.
