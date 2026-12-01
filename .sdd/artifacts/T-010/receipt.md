# T-010 receipt: user decisions (2026-12-01)

1. Design: **B**. The checkbox includes. A ✕ button at the row end excludes (`aria-pressed`). The ✕ shows on hover and focus, and always on `(hover: none)`. Add the X key on a focused row. Show "Not X" chips above the grid.
2. Scripts: **keep AND** for included scripts ("Require scripts"). Categories and usage stay OR in each group. Excludes are AND NOT.
3. Parent excluded and child included: **the more specific node wins**. "Not Script" + "Script › Formal" = all non-script families plus the formal scripts.
4. `excludeLatinOnly` becomes a normal "Latin only" item in Scripts that the user can include or exclude. The stored option migrates to "Not Latin only".
5. Reference model: `design/include-exclude/shared.js` (change its script rule from OR to AND).
