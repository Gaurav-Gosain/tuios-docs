"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  type ClassTable,
  GlintEngine,
  type Highlight,
} from "@/lib/glint/engine";
import { EXAMPLES } from "@/lib/glint/examples";

/** The wait after a key before a highlight. */
const DEBOUNCE = 40;
/** The wait after the last key before the timing run. */
const MEASURE_DELAY = 450;
/** The time budget of the line timings, in ms. */
const MEASURE_BUDGET = 150;
/** The longest text the playground takes, in characters. */
const MAX_TEXT = 200_000;

type Status =
  | { phase: "loading" }
  | { phase: "missing" }
  | { phase: "failed"; message: string }
  | { phase: "ready" };

function formatNs(ns: number) {
  if (ns >= 1_000_000) return `${(ns / 1_000_000).toFixed(2)} ms`;
  if (ns >= 10_000) return `${Math.round(ns / 1000)} µs`;
  if (ns >= 1000) return `${(ns / 1000).toFixed(1)} µs`;
  return `${Math.round(ns)} ns`;
}

function formatBytes(n: number) {
  return n >= 1024 * 1024
    ? `${(n / 1024 / 1024).toFixed(1)} MB`
    : `${Math.round(n / 1024)} KB`;
}

/** The spans of one line: each run of text with its class names. */
function Line({
  text,
  toks,
  classes,
}: {
  text: string;
  toks: number[] | undefined;
  classes: ClassTable;
}) {
  if (!toks || toks.length === 0) return <>{text || " "}</>;
  const out = [];
  let start = 0;
  for (let i = 0; i < toks.length; i += 2) {
    const end = Math.min(toks[i], text.length);
    const c = classes[toks[i + 1]];
    if (end > start) {
      const part = text.slice(start, end);
      out.push(
        c?.css ? (
          <span key={start} className={`g-${c.css} g-${c.cat}`}>
            {part}
          </span>
        ) : (
          part
        ),
      );
    }
    start = Math.max(start, end);
  }
  if (start < text.length) out.push(text.slice(start));
  return <>{out.length ? out : " "}</>;
}

export function GlintStage() {
  const engine = useRef<GlintEngine | null>(null);
  const [status, setStatus] = useState<Status>({ phase: "loading" });
  const [classes, setClasses] = useState<ClassTable>([]);
  const [langs, setLangs] = useState<string[]>([]);
  const [example, setExample] = useState(EXAMPLES[0].id);
  const [text, setText] = useState(EXAMPLES[0].text);
  const [lang, setLang] = useState("");
  const [shown, setShown] = useState<Highlight | null>(null);
  const [timed, setTimed] = useState<Highlight | null>(null);
  const [loadMs, setLoadMs] = useState(0);
  const latest = useRef(0);
  const area = useRef<HTMLTextAreaElement>(null);

  const file = EXAMPLES.find((e) => e.id === example)?.file ?? "";

  useEffect(() => {
    let live = true;
    const t0 = performance.now();
    GlintEngine.load()
      .then(async (e) => {
        if (!e) {
          if (live) setStatus({ phase: "missing" });
          return;
        }
        engine.current = e;
        const { classes, langs } = await e.start();
        if (!live) return;
        setClasses(classes);
        setLangs([...langs].filter((l) => l && l !== "none").sort());
        setLoadMs(performance.now() - t0);
        setStatus({ phase: "ready" });
      })
      .catch((err) => {
        if (live)
          setStatus({ phase: "failed", message: String(err?.message ?? err) });
      });
    return () => {
      live = false;
      engine.current?.stop();
    };
  }, []);

  const run = useCallback(
    async (measure: boolean) => {
      const e = engine.current;
      if (!e || status.phase !== "ready") return;
      const id = ++latest.current;
      const h = await e.highlight(
        text.slice(0, MAX_TEXT),
        lang,
        file,
        measure ? MEASURE_BUDGET : -1,
      );
      if (id !== latest.current) return;
      setShown(h);
      if (measure) setTimed(h);
    },
    [text, lang, file, status.phase],
  );

  useEffect(() => {
    setTimed(null);
    const a = window.setTimeout(() => run(false), DEBOUNCE);
    const b = window.setTimeout(() => run(true), MEASURE_DELAY);
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
  }, [run]);

  const lines = useMemo(() => text.split("\n"), [text]);
  const ns = timed?.ns ?? [];
  const peak = Math.max(1, ...ns);
  const timedLines = ns.filter((v) => v > 0);
  const avg = timed && lines.length ? timed.totalNs / lines.length : 0;
  let slowest = -1;
  for (let i = 0; i < ns.length; i++)
    if (slowest < 0 || ns[i] > ns[slowest]) slowest = i;

  if (status.phase === "missing" || status.phase === "failed") {
    return (
      <figure className="not-prose glint-pg my-6 rounded-xl border border-fd-border bg-fd-card p-4 text-fd-muted-foreground text-sm">
        {status.phase === "missing"
          ? "This build of the site has no glint engine. Run bun scripts/glint-engine.mjs, then reload the page."
          : `The glint engine did not load: ${status.message}. Reload the page to try again.`}
      </figure>
    );
  }

  return (
    <figure className="not-prose glint-pg my-6 overflow-hidden rounded-xl border border-fd-border bg-fd-card">
      <div className="flex flex-wrap items-center gap-2 border-fd-border border-b px-3 py-2 text-sm">
        <label className="flex items-center gap-1.5">
          <span className="text-fd-muted-foreground">Example</span>
          <select
            className="glint-pg-select"
            value={example}
            onChange={(e) => {
              const ex = EXAMPLES.find((x) => x.id === e.target.value);
              if (!ex) return;
              setExample(ex.id);
              setText(ex.text);
              setLang("");
            }}
          >
            {EXAMPLES.map((e) => (
              <option key={e.id} value={e.id}>
                {e.title}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-1.5">
          <span className="text-fd-muted-foreground">Language</span>
          <select
            className="glint-pg-select"
            value={lang}
            onChange={(e) => setLang(e.target.value)}
          >
            <option value="">
              Detect{shown?.lang && !lang ? ` (${shown.lang})` : ""}
            </option>
            {langs.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <span className="ms-auto text-fd-muted-foreground text-xs">
          {status.phase === "loading"
            ? "Loading glint..."
            : `${formatBytes(engine.current?.bytes ?? 0)} of WebAssembly, ready in ${Math.round(loadMs)} ms`}
        </span>
      </div>
      <div className="glint-pg-scroll">
        <div className="glint-pg-grid">
          <div className="glint-pg-gutter" aria-hidden="true">
            {lines.map((_, i) => (
              <div
                // biome-ignore lint/suspicious/noArrayIndexKey: a line has no identity but its number
                key={i}
                className={i === slowest && timed ? "glint-pg-slow" : undefined}
              >
                <span className="glint-pg-no">{i + 1}</span>
                <span className="glint-pg-ns">
                  {ns[i] > 0 ? (
                    <>
                      <span
                        className="glint-pg-bar"
                        style={{
                          width: `${Math.max(4, (ns[i] / peak) * 100)}%`,
                        }}
                      />
                      <span className="glint-pg-nsv">{formatNs(ns[i])}</span>
                    </>
                  ) : null}
                </span>
              </div>
            ))}
          </div>
          <div className="glint-pg-edit">
            <pre className="glint-pg-code" aria-hidden="true">
              {lines.map((l, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: a line has no identity but its number
                <div key={i}>
                  <Line text={l} toks={shown?.lines[i]} classes={classes} />
                </div>
              ))}
            </pre>
            <textarea
              ref={area}
              className="glint-pg-input"
              value={text}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="off"
              wrap="off"
              aria-label="Code to highlight"
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== "Tab" || e.shiftKey) return;
                e.preventDefault();
                const el = e.currentTarget;
                const { selectionStart: s, selectionEnd: end } = el;
                const next = `${text.slice(0, s)}\t${text.slice(end)}`;
                setText(next);
                requestAnimationFrame(() => {
                  el.selectionStart = el.selectionEnd = s + 1;
                });
              }}
            />
          </div>
        </div>
      </div>
      <figcaption className="flex flex-wrap gap-x-4 gap-y-1 border-fd-border border-t px-3 py-2 text-fd-muted-foreground text-xs">
        <span>
          {shown?.lang ?? "..."} · {lines.length} lines
        </span>
        {timed ? (
          <>
            <span>
              Whole text:{" "}
              <b className="text-fd-foreground">{formatNs(timed.totalNs)}</b>
            </span>
            <span>
              Per line: <b className="text-fd-foreground">{formatNs(avg)}</b>
            </span>
            {slowest >= 0 && ns[slowest] > 0 ? (
              <span>
                Slowest: line {slowest + 1}, {formatNs(ns[slowest])}
              </span>
            ) : null}
            {timedLines.length < lines.length ? (
              <span>
                Timed {timedLines.length} of {lines.length} lines
              </span>
            ) : null}
          </>
        ) : (
          <span>Timing...</span>
        )}
        <span className="ms-auto">
          Times are WebAssembly in this tab. Native Go is faster.
        </span>
      </figcaption>
    </figure>
  );
}
