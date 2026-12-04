// WOFF2 decompression for the browser, with the wasm binding of wawoff2.
// - Do not import 'wawoff2' in the client. Its CommonJS entry hangs in the Vite
//   build: the bundle drops the last line of the emscripten binding
//   (`module["exports"]=Module`), so the init callback goes on an empty object
//   and the init promise never resolves (T-042). This file runs the binding
//   source itself and gives it the Module object.
// - The binding returns a view into the wasm memory, so copy the bytes.

interface Woff2Binding {
  decompress?: (data: Uint8Array) => Uint8Array | false;
  onRuntimeInitialized?: () => void;
}

type SourceLoader = () => Promise<string>;

const bundledSource: SourceLoader = () =>
  import('wawoff2/build/decompress_binding.js?raw').then((m) => m.default);

const bindings = new Map<SourceLoader, Promise<Woff2Binding>>();

/** Runs the emscripten binding. `process` and `require` are hidden, so the Node branch does not run. */
async function startBinding(load: SourceLoader): Promise<Woff2Binding> {
  const run = new Function('Module', 'module', 'exports', 'require', 'process', '__dirname', await load());
  return new Promise((resolve) => {
    const binding: Woff2Binding = {};
    binding.onRuntimeInitialized = () => resolve(binding);
    run(binding, { exports: {} }, {}, undefined, undefined, undefined);
  });
}

/** Gives the uncompressed font (TTF or OTF) of a WOFF2 file. */
export async function decompressWoff2(data: ArrayBuffer | Uint8Array, load: SourceLoader = bundledSource): Promise<ArrayBuffer> {
  if (!bindings.has(load)) bindings.set(load, startBinding(load));
  const binding = await bindings.get(load)!;
  const out = binding.decompress!(data instanceof Uint8Array ? data : new Uint8Array(data));
  if (!out) throw new Error('Not a valid WOFF2 file');
  return out.slice().buffer as ArrayBuffer;
}
