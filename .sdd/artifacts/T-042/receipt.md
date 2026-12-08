# Receipt — T-042 WOFF2 upload hangs, also on the base branch (T-030 P1)

**Agent:** woff2   **Status:** done   **Attempt:** 1

Branch `fix/woff2-upload` (from `master` d432d6b), commit `0a5752e`, worktree
`/tmp/claude-1000/s/901064147741/scratchpad/woff2`. Not pushed.

## Root cause
- The Vite build (Vite 6.4.1, CommonJS transform) drops the last statement of
  `node_modules/wawoff2/build/decompress_binding.js`: `module["exports"]=Module`.
  The unminified build shows `run(); })(decompress_binding)` with no assignment,
  also with `treeshake: false`. In the browser, the web branch of the binding
  does not set `module.exports`. Thus `require('./build/decompress_binding.js')`
  gives `{}`.
- `wawoff2/decompress.js` sets `onRuntimeInitialized` on that empty object. The
  runtime never calls it, so `await runtimeInit` waits forever. The main thread
  stays free (page.evaluate answers), so no error and no message show.
- Second fault (review P1): the binding returns a `Uint8Array` view into the
  16 MB wasm memory. `out.buffer` is the whole memory. In Node, `parse` of it
  throws "Unsupported OpenType signature".

## What changed
- `src/lib/woff2.ts` (new) — `decompressWoff2(data, load?)`. It loads the binding
  source lazily with `?raw`, runs it with `new Function` and gives it the
  `Module` object (`onRuntimeInitialized` set first). `process`, `require` and
  `__dirname` are hidden, so the Node branch does not run. The result is copied
  (`out.slice().buffer`). A bad file throws "Not a valid WOFF2 file".
- `src/components/FontUploader.tsx` — uses `decompressWoff2`. No `wawoff2`
  import in the client now.
- `test/woff2.test.ts` (new) — the result is the font, not the wasm memory, and
  it parses; a non-WOFF2 file rejects.
- `e2e-static/static-build.spec.ts` — new test "analyze loads an uploaded WOFF2
  file": it uploads Akshar as WOFF2 and expects the "Akshar Light" heading, no
  alert and no page error. It failed on master (heading not found in 30 s).
- Side effect: the main JS bundle went from 1.85 MB to 0.61 MB. The compress
  binding is no longer bundled, and the decompress binding (0.32 MB) is a lazy
  chunk.

## Acceptance criteria
- [x] Root cause found and a WOFF2 upload loads — new e2e test passes on the
  Pages build; it failed before the fix.

## Verification run
```
$ npm run test:unit
ℹ tests 196  ℹ pass 196  ℹ fail 0
$ npx eslint .
✖ 33 problems (33 errors, 0 warnings)   # the 33 old errors; changed files are clean
$ npm run build:pages
exit 0
$ npm run test:static
8 passed (1.3m)   # includes "analyze loads an uploaded WOFF2 file" (2.7s)
```

## Not done / deliberately deferred
- The dev server (`npm run dev`) was not checked. Port 3001 was in use by the
  main tree, and the quick check did not reach the upload input. The `?raw`
  import is native to Vite, so dev and build use the same path.
- The Axes tab on an uploaded WOFF2 (T-030) is not on this branch. Check it
  after T-030 rebases on this fix.
- The server (`server/scanner.ts`, `server/index.ts`) still uses `wawoff2` in
  Node, where the export works. Not changed.

## For the reviewer
- `new Function` runs the vendored binding source. The app has no CSP; a
  future CSP needs `'unsafe-eval'` (wasm already needs `'wasm-unsafe-eval'`).
- The binding cache key is the loader function; the browser has one loader,
  so the wasm starts one time.

## Follow-ups filed
- none
