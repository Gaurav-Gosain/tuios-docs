/**
 * Runs tuios.dev/glint in a Web Worker for the glint playground.
 *
 * public/glint-playground/engine.json names a content-hashed folder with the
 * wasm, the wasm_exec.js of TinyGo and lib/glint/worker.js
 * (scripts/glint-engine.mjs writes it). The worker compiles the wasm once and
 * answers highlight requests.
 */

export type GlintManifest = {
  base: string;
  worker: string;
  wasm: string;
  gz: string;
  gzipBytes: number;
  brotliBytes: number;
  rawBytes: number;
  glint: string;
};

/** The CSS name and the category name of each token class, by number. */
export type ClassTable = { css: string; cat: string }[];

export type Highlight = {
  lang: string;
  error: string;
  /** Per line: end, class, end, class... Ends count UTF-16 code units. */
  lines: number[][];
  /** Per line: the time of one scan in nanoseconds, 0 for no time. */
  ns: number[];
  /** The time of one scan of the whole text in nanoseconds. */
  totalNs: number;
};

const MANIFEST = "/glint-playground/engine.json";

export class GlintEngine {
  private worker: Worker | null = null;
  private ready: Promise<{ classes: ClassTable; langs: string[] }> | null =
    null;
  private pending = new Map<number, (h: Highlight) => void>();
  private next = 1;

  constructor(readonly manifest: GlintManifest) {}

  /** Loads the manifest; null when the site was built without the engine. */
  static async load(): Promise<GlintEngine | null> {
    const res = await fetch(MANIFEST, { cache: "no-cache" });
    if (!res.ok) return null;
    return new GlintEngine((await res.json()) as GlintManifest);
  }

  /** The bytes a browser downloads: the brotli size, else the gzip size. */
  get bytes() {
    return this.manifest.brotliBytes || this.manifest.gzipBytes;
  }

  start() {
    if (this.ready) return this.ready;
    const m = this.manifest;
    const w = new Worker(`${m.base}${m.worker}`);
    this.worker = w;
    this.ready = new Promise((resolve, reject) => {
      w.onmessage = (e: MessageEvent) => {
        const msg = e.data;
        if (msg.type === "ready") {
          const flat = msg.classes as string[];
          const classes: ClassTable = [];
          for (let i = 0; i < flat.length; i += 2) {
            classes.push({ css: flat[i], cat: flat[i + 1] });
          }
          resolve({ classes, langs: msg.langs as string[] });
        } else if (msg.type === "fail") reject(new Error(msg.error));
        else if (msg.type === "result") {
          const done = this.pending.get(msg.id);
          this.pending.delete(msg.id);
          done?.(JSON.parse(msg.json) as Highlight);
        }
      };
      w.onerror = (e) => reject(new Error(e.message || "the worker failed"));
    });
    w.postMessage({ type: "init", base: m.base, wasm: m.wasm, gz: m.gz });
    return this.ready;
  }

  /**
   * Highlights a text. lang is a glint language name, or "" to detect it
   * from file and the first line. ms is the time budget for the line
   * timings; a negative ms skips all timing.
   */
  async highlight(
    text: string,
    lang: string,
    file: string,
    ms: number,
  ): Promise<Highlight> {
    await this.start();
    const id = this.next++;
    return new Promise((resolve) => {
      this.pending.set(id, resolve);
      this.worker?.postMessage({ type: "highlight", id, text, lang, file, ms });
    });
  }

  stop() {
    this.worker?.terminate();
    this.worker = null;
    this.ready = null;
    this.pending.clear();
  }
}
