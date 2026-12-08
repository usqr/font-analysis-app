// WOFF2 decompression for the browser, with the wasm binding of wawoff2.
// - Do not import 'wawoff2' in the client. Its CommonJS entry hangs in the Vite
//   build: the binding sets `module.exports` only in its Node branch, so in the
//   browser the init callback goes on an empty object and the init promise
//   never resolves (T-042). This file runs the binding source itself and gives
//   it the Module object.
// - The binding returns a view into the wasm memory, so copy the bytes.
// - `new Function` and wasm need 'unsafe-eval' / 'wasm-unsafe-eval' if a CSP is added.

interface Woff2Binding {
  decompress?: (data: Uint8Array) => Uint8Array | false;
  onRuntimeInitialized?: () => void;
  onAbort?: (what: unknown) => void;
}

type SourceLoader = () => Promise<string>;

const bundledSource: SourceLoader = () =>
  import('wawoff2/build/decompress_binding.js?raw').then((m) => m.default);

const bindings = new Map<SourceLoader, Promise<Woff2Binding>>();

/** Runs the emscripten binding. `process` and `require` are hidden, so the Node branch does not run. */
async function startBinding(load: SourceLoader): Promise<Woff2Binding> {
  const run = new Function('Module', 'module', 'exports', 'require', 'process', '__dirname', await load());
  return new Promise((resolve, reject) => {
    const binding: Woff2Binding = {};
    binding.onRuntimeInitialized = () => resolve(binding);
    binding.onAbort = (what) => reject(new Error(`WOFF2 decoder failed to start: ${String(what)}`));
    try {
      run(binding, { exports: {} }, {}, undefined, undefined, undefined);
    } catch (e) {
      reject(e);
    }
  });
}

/** Starts the binding one time. A failed start is not kept, so the next call tries again. */
function bindingFor(load: SourceLoader): Promise<Woff2Binding> {
  const cached = bindings.get(load);
  if (cached) return cached;
  const started = startBinding(load);
  bindings.set(load, started);
  started.catch(() => bindings.delete(load));
  return started;
}

/** Gives the uncompressed font (TTF or OTF) of a WOFF2 file. `load` is for tests only. */
export async function decompressWoff2(data: ArrayBuffer | Uint8Array, load: SourceLoader = bundledSource): Promise<ArrayBuffer> {
  const binding = await bindingFor(load);
  if (!binding.decompress) throw new Error('WOFF2 decoder has no decompress function');
  const out = binding.decompress(data instanceof Uint8Array ? data : new Uint8Array(data));
  if (!out) throw new Error('Not a valid WOFF2 file');
  // Copy at once: the next call writes over the same wasm buffer.
  return out.slice().buffer as ArrayBuffer;
}
