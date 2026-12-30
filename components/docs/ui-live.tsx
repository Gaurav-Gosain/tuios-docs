"use client";

import { ExternalLink, MousePointerClick, RotateCcw } from "lucide-react";
import { useTheme } from "next-themes";
import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { cn } from "@/lib/cn";

/**
 * The live gallery of tuios.dev/ui. It runs as WebAssembly at ui.tuios.dev,
 * so the frame needs no server session. Set NEXT_PUBLIC_UI_LIVE_ORIGIN to
 * point the docs at a local build.
 */
const ORIGIN = (
  process.env.NEXT_PUBLIC_UI_LIVE_ORIGIN ?? "https://ui.tuios.dev"
).replace(/\/$/, "");

/** How long the gallery may take to start before the frame shows the picture. */
const START_MS = 15000;

/*
 * One demo runs at a time. A demo starts when most of it scrolls into view
 * and no other demo is on the screen, or when the reader clicks it. A demo
 * that leaves the screen stops: its frame goes away, so the gallery does no
 * work and wakes nothing while the reader is elsewhere. A demo that leaves
 * the screen or fails gives the slot to a demo that is mostly on the screen.
 */
const SHOWN = 0.6;
let active: string | null = null;
const visible = new Set<string>();
// The last intersection ratio of each demo. The observer fires only when a
// threshold is crossed, so a demo that stays fully on the screen while the
// running one leaves gets no event of its own.
const ratios = new Map<string, number>();
const failed = new Set<string>();
const listeners = new Set<() => void>();
function setActive(id: string | null) {
  if (active === id) return;
  active = id;
  for (const l of listeners) l();
}
function release(id: string) {
  if (active !== id) return;
  let next: string | null = null;
  for (const [other, ratio] of ratios) {
    if (other !== id && ratio >= SHOWN && !failed.has(other)) {
      next = other;
      break;
    }
  }
  setActive(next);
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}
const getActive = () => active;
const getNone = () => null;

type State = "poster" | "loading" | "ready" | "failed" | "ended";

/** The file name of the picture of a gallery page. */
function slug(page: string) {
  return page.replace(/\s+/g, "-");
}

/**
 * A page of the tuios/ui gallery, live in the docs. Until it runs, and when
 * it cannot run, the frame shows a picture of the same page. The picture
 * comes from scripts/ui-gallery-posters.sh.
 */
export function UiLive({
  page,
  title,
  keys,
  className,
}: {
  /** The gallery page to open, as its tab names it, such as "dialog". */
  page: string;
  /** The accessible name of the frame. */
  title: string;
  /** What to try in the demo, shown under it. */
  keys?: string;
  className?: string;
}) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const current = useSyncExternalStore(subscribe, getActive, getNone);
  const on = current === id;
  const { resolvedTheme } = useTheme();
  const theme = resolvedTheme === "light" ? "light" : "mocha";
  const [state, setState] = useState<State>("poster");
  const [focused, setFocused] = useState(false);
  const [run, setRun] = useState(0);

  useEffect(() => {
    const el = box.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([e]) => {
        ratios.set(id, e.intersectionRatio);
        if (e.intersectionRatio === 0) {
          visible.delete(id);
          release(id);
          return;
        }
        visible.add(id);
        if (
          e.intersectionRatio >= SHOWN &&
          !failed.has(id) &&
          (active === null || !visible.has(active))
        ) {
          setActive(id);
        }
      },
      { threshold: [0, SHOWN] },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      visible.delete(id);
      ratios.delete(id);
      release(id);
      failed.delete(id);
    };
  }, [id]);

  // A failed demo shows its picture and gives up the slot.
  useEffect(() => {
    if (state !== "failed") return;
    failed.add(id);
    release(id);
  }, [state, id]);

  // A theme change loads the frame again, but an ended demo starts again
  // only on a click, which changes run.
  const stateNow = useRef(state);
  stateNow.current = state;
  const lastRun = useRef(run);

  // run and theme give the frame a new key, so the frame loads again and the
  // start timer and the listeners start again with it.
  // biome-ignore lint/correctness/useExhaustiveDependencies: run and theme restart the frame
  useEffect(() => {
    if (!on) {
      setState((s) => (s === "failed" ? s : "poster"));
      setFocused(false);
      return;
    }
    if (stateNow.current === "ended" && lastRun.current === run) return;
    lastRun.current = run;
    if (typeof WebAssembly !== "object") {
      setState("failed");
      return;
    }
    setState("loading");
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== ORIGIN || e.source !== frame.current?.contentWindow)
        return;
      const type = e.data?.source === "tuios-ui" ? e.data.type : null;
      if (type === "ready") setState("ready");
      else if (type === "error") setState("failed");
      else if (type === "ended") setState("ended");
    };
    // A frame takes the keys after a click, and the page sees only that its
    // window lost the focus.
    const onBlur = () =>
      setTimeout(() => {
        setFocused(document.activeElement === frame.current);
      });
    const onFocus = () => setFocused(false);
    window.addEventListener("message", onMessage);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    const timer = setTimeout(
      () => setState((s) => (s === "loading" ? "failed" : s)),
      START_MS,
    );
    return () => {
      clearTimeout(timer);
      window.removeEventListener("message", onMessage);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
    };
  }, [on, run, theme]);

  const src = `${ORIGIN}/?${new URLSearchParams({ page, theme, embed: "1" })}`;
  const poster = `/ui-live/${slug(page)}`;
  const live = on && state !== "failed" && state !== "ended";

  return (
    <figure className={cn("not-prose my-6", className)}>
      {/*
       * The window card of every terminal picture in the docs: the wash, the
       * title bar and the same ground on all four sides of the screen. The
       * values match tools/libshots (dressWindow), so a live demo and a
       * library picture on one page look like one set.
       */}
      <div className="rounded-xl bg-gradient-to-br from-[#d9cdf3] to-[#c9d8f5] p-2 sm:p-3 dark:from-[#3b3357] dark:to-[#26375a]">
        <div
          ref={box}
          className={cn(
            "overflow-hidden rounded-[10px] bg-[#eff1f5] shadow-lg ring-1 transition-shadow dark:bg-[#1e1e2e]",
            focused
              ? "ring-2 ring-fd-primary"
              : "ring-black/10 dark:ring-white/10",
          )}
        >
          <div className="relative flex h-8 items-center gap-2 border-b border-[#d4d7df] px-3 dark:border-[#2e2f3e]">
            <span className="size-3 rounded-full bg-[#ff5f57]" />
            <span className="size-3 rounded-full bg-[#febc2e]" />
            <span className="size-3 rounded-full bg-[#28c840]" />
            <span className="pointer-events-none absolute inset-x-0 truncate px-20 text-center font-mono text-xs text-[#7a7d91] dark:text-[#979db6]">
              tuios/ui · {page}
            </span>
          </div>
          <div className="p-2 sm:p-3">
            <div className="relative aspect-[1547/1110] overflow-hidden">
              {/* biome-ignore lint/performance/noImgElement: a static export has no image optimizer, and the pictures are sized WebP files */}
              <img
                src={`${poster}-light.webp`}
                alt=""
                loading="lazy"
                decoding="async"
                className="absolute inset-0 block size-full object-cover object-left-top dark:hidden"
              />
              {/* biome-ignore lint/performance/noImgElement: as above */}
              <img
                src={`${poster}.webp`}
                alt=""
                loading="lazy"
                decoding="async"
                className="absolute inset-0 hidden size-full object-cover object-left-top dark:block"
              />
              {live ? (
                <iframe
                  key={`${theme}-${run}`}
                  ref={frame}
                  src={src}
                  title={title}
                  allow="clipboard-write"
                  className={cn(
                    "absolute inset-0 size-full border-0 transition-opacity duration-300",
                    state === "ready" ? "opacity-100" : "opacity-0",
                  )}
                />
              ) : null}
              {!live || state === "loading" ? (
                <div className="absolute inset-x-0 bottom-0 flex justify-center p-3">
                  {state === "failed" ? (
                    <a
                      href={`${ORIGIN}/?${new URLSearchParams({ page })}`}
                      target="_blank"
                      rel="noopener"
                      className="inline-flex items-center gap-2 rounded-full border border-fd-border bg-fd-card/95 px-4 py-2 text-sm text-fd-card-foreground shadow-sm hover:bg-fd-accent"
                    >
                      <ExternalLink className="size-4" aria-hidden="true" />
                      The demo cannot run here. Open it at ui.tuios.dev.
                    </a>
                  ) : state === "ended" ? (
                    <button
                      type="button"
                      onClick={() => {
                        setRun((n) => n + 1);
                        setActive(id);
                      }}
                      className="inline-flex items-center gap-2 rounded-full bg-fd-primary px-4 py-2 text-sm font-medium text-fd-primary-foreground shadow-sm"
                    >
                      <RotateCcw className="size-4" aria-hidden="true" />
                      The demo ended. Start it again.
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setActive(id)}
                      className="inline-flex items-center gap-2 rounded-full border border-fd-border bg-fd-card/95 px-4 py-2 text-sm text-fd-card-foreground shadow-sm hover:bg-fd-accent"
                    >
                      <MousePointerClick
                        className="size-4"
                        aria-hidden="true"
                      />
                      {state === "loading"
                        ? "Starting the demo"
                        : "Run the demo"}
                    </button>
                  )}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
      <figcaption className="mt-2 text-sm text-fd-muted-foreground">
        {state === "failed"
          ? "A picture of the demo."
          : focused
            ? "The demo has the keys. Click outside it to give them back to the page."
            : "Click the demo to use the keys and the mouse."}
        {keys && state !== "failed" ? ` ${keys}` : null}
      </figcaption>
    </figure>
  );
}
