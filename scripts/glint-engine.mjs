// Builds the glint playground engine (/docs/libraries/glint) and copies it
// into public/glint-playground.
//
//   bun scripts/glint-engine.mjs
//
// It builds tools/glint-wasm with TinyGo (TINYGO, else the tinygo on PATH):
// tuios.dev/glint at the version in tools/glint-wasm/go.mod, with a small
// JavaScript API. TinyGo makes a wasm about a fifth of the size Go makes.
// The deploy workflow runs it, and it works the same on a local machine.
//
// It works like scripts/sketch-engine.mjs. The files go under
// public/glint-playground/engine/<hash>/ with lib/glint/worker.js and the
// wasm_exec.js of that TinyGo, named by the hash of the gzipped wasm and the
// worker, so they can be cached forever. public/glint-playground/engine.json
// names that folder and is the one file the page fetches first. The Worker
// answers <folder>/glint.wasm with the brotli or the gzip twin
// (worker/engine.ts).
import { createHash } from "node:crypto";
import {
  copyFile,
  mkdir,
  readFile,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import path from "node:path";
import { brotliCompressSync, constants, gzipSync } from "node:zlib";

const tinygo = process.env.TINYGO || "tinygo";
const tool = path.resolve("tools/glint-wasm");
const out = path.resolve(".glint-build");
await mkdir(out, { recursive: true });

function run(cmd, opts = {}) {
  const r = Bun.spawnSync(cmd, { stdout: "pipe", stderr: "pipe", ...opts });
  if (!r.success) {
    throw new Error(
      `${cmd.join(" ")}: ${r.stderr.toString() || r.stdout.toString()}`,
    );
  }
  return r.stdout.toString().trim();
}

const raw = path.join(out, "glint.wasm");
run(
  [
    tinygo,
    "build",
    "-target",
    "wasm",
    "-no-debug",
    "-opt",
    "2",
    "-o",
    raw,
    ".",
  ],
  { cwd: tool, env: { ...process.env, GOWORK: "off" } },
);
const root = run([tinygo, "env", "TINYGOROOT"]);
const bytes = await readFile(raw);
const gz = gzipSync(bytes, { level: 9 });
const br = brotliCompressSync(bytes, {
  params: { [constants.BROTLI_PARAM_QUALITY]: 11 },
});
const worker = path.resolve("lib/glint/worker.js");
const hash = createHash("sha256")
  .update(gz)
  .update(await readFile(worker))
  .digest("hex")
  .slice(0, 12);

const pub = path.resolve("public/glint-playground");
const dir = path.join(pub, "engine", hash);
await rm(path.join(pub, "engine"), { recursive: true, force: true });
await mkdir(dir, { recursive: true });
await writeFile(path.join(dir, "glint.wasm.gz"), gz);
await writeFile(path.join(dir, "glint.wasm.br"), br);
await copyFile(
  path.join(root, "targets", "wasm_exec.js"),
  path.join(dir, "wasm_exec.js"),
);
await copyFile(worker, path.join(dir, "worker.js"));

const mod = await readFile(path.join(tool, "go.mod"), "utf8");
const version = /tuios\.dev\/glint (\S+)/.exec(mod)?.[1] ?? "";
const manifest = {
  base: `/glint-playground/engine/${hash}/`,
  worker: "worker.js",
  wasm: "glint.wasm",
  gz: "glint.wasm.gz",
  gzipBytes: gz.length,
  brotliBytes: br.length,
  rawBytes: (await stat(raw)).size,
  glint: version,
};
await writeFile(
  path.join(pub, "engine.json"),
  `${JSON.stringify(manifest, null, 2)}\n`,
);
console.log(
  `glint-engine: ${manifest.base} raw ${manifest.rawBytes}, gzip ${manifest.gzipBytes}, brotli ${manifest.brotliBytes} bytes`,
);
