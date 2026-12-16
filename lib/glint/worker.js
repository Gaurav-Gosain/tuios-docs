// The Web Worker of the glint playground. It runs tuios.dev/glint, compiled
// to WebAssembly by TinyGo, off the main thread, so a slow scan never holds up
// typing. scripts/glint-engine.mjs copies it into the engine folder next to
// the wasm.
//
// Messages in:  {type: "init", base, wasm, gz}
//               {type: "highlight", id, text, lang, file, ms}
// Messages out: {type: "ready", classes, langs}
//               {type: "fail", error}
//               {type: "result", id, json}
// json is the answer of glint.highlight, a JSON string (tools/glint-wasm).

/* eslint-disable no-restricted-globals */
let ready = null;

self.onmessage = async (event) => {
  const msg = event.data;
  if (msg.type === "init") {
    ready = start(msg.base, msg.wasm, msg.gz);
    try {
      await ready;
      self.postMessage({
        type: "ready",
        classes: JSON.parse(self.glint.classes()),
        langs: JSON.parse(self.glint.langs()),
      });
    } catch (err) {
      self.postMessage({ type: "fail", error: String(err?.message ?? err) });
    }
    return;
  }
  if (msg.type === "highlight") {
    try {
      await ready;
    } catch {
      return;
    }
    let json;
    try {
      json = self.glint.highlight(msg.text, msg.lang, msg.file, msg.ms);
    } catch (err) {
      json = JSON.stringify({ error: String(err?.message ?? err) });
    }
    self.postMessage({ type: "result", id: msg.id, json });
  }
};

async function start(base, wasm, gz) {
  importScripts(`${base}wasm_exec.js`);
  const go = new self.Go();
  const module = await compile(base, wasm, gz);
  const api = new Promise((resolve) => {
    self.onGlintReady = resolve;
  });
  const instance = await WebAssembly.instantiate(module, go.importObject);
  go.run(instance);
  await api;
}

// The site's Worker answers <base>glint.wasm with the brotli or the gzip file
// and the right Content-Encoding. A host without it, such as next dev, has no
// such file, and then the gzip file is unpacked here.
async function compile(base, wasm, gz) {
  try {
    const res = await fetch(`${base}${wasm}`);
    if (res.ok) {
      return await WebAssembly.compile(await res.arrayBuffer());
    }
  } catch {
    // Fall back to the gzip file below.
  }
  const res = await fetch(`${base}${gz}`);
  if (!res.ok) throw new Error(`cannot load ${gz}: ${res.status}`);
  const body = res.body.pipeThrough(new DecompressionStream("gzip"));
  return WebAssembly.compile(await new Response(body).arrayBuffer());
}
