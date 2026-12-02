"use client";

import { X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { TillyCoffee } from "@/components/kofi";
import { markClosed, markShown, notePageInBrowser } from "@/lib/kofi-nudge";
import { site } from "@/lib/site";

/**
 * On a docs page, after the reader has been there 40 s or has scrolled past
 * the middle, Tilly peeks in from the right edge with a mug and one line.
 * lib/kofi-nudge.ts decides when that may happen. The nudge only uses free
 * space: the empty foot of the table of contents column, or the margin right
 * of it. Where neither is wide and tall enough, it does not show.
 */

const WAIT_MS = 40_000;
const WIDTH = 232;
const HEIGHT = 196;
const GAP = 16;

type Spot = { right: number; bottom: number; width: number };

/** Free space for the nudge, or null when it would cover the page. */
function findSpot(): Spot | null {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const toc = document.getElementById("nd-toc");
  const page = document.getElementById("nd-page");
  const tocBox = toc?.getBoundingClientRect();
  if (toc && tocBox && tocBox.width > 0) {
    // The lowest thing the table of contents shows.
    let used = tocBox.top;
    for (const el of toc.querySelectorAll("a, p, h2, h3, button, svg, li")) {
      const r = el.getBoundingClientRect();
      if (r.height > 0 && r.bottom > used) used = r.bottom;
    }
    const free = vh - used - GAP;
    const width = Math.min(WIDTH, tocBox.width - 2 * GAP);
    if (free >= HEIGHT && width >= WIDTH - 24) {
      return { right: vw - tocBox.right + GAP, bottom: GAP, width };
    }
  }
  const edge = Math.max(
    tocBox && tocBox.width > 0 ? tocBox.right : 0,
    page?.getBoundingClientRect().right ?? vw,
  );
  const margin = vw - edge - 2 * GAP;
  if (margin >= WIDTH - 24) {
    return { right: GAP, bottom: GAP, width: Math.min(WIDTH, margin) };
  }
  return null;
}

export function KofiNudge() {
  const pathname = usePathname();
  const [spot, setSpot] = useState<Spot | null>(null);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => {
    markClosed();
    setOpen(false);
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: each page view counts, so the effect runs again when the path changes
  useEffect(() => {
    if (!notePageInBrowser()) return;
    let done = false;
    const show = () => {
      if (done) return;
      const s = findSpot();
      if (!s) return;
      done = true;
      markShown();
      setSpot(s);
      setOpen(true);
      cleanup();
    };
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (max > 0 && window.scrollY / max > 0.5) show();
    };
    const timer = window.setTimeout(show, WAIT_MS);
    window.addEventListener("scroll", onScroll, { passive: true });
    function cleanup() {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
    }
    return () => {
      cleanup();
      setOpen(false);
    };
  }, [pathname]);

  // The layout can change under it: a resize, or the table of contents
  // growing. Leave as soon as the spot is gone.
  useEffect(() => {
    if (!open) return;
    const check = () => {
      const s = findSpot();
      if (s) setSpot(s);
      else setOpen(false);
    };
    window.addEventListener("resize", check);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("resize", check);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  if (!open || !spot) return null;
  return (
    <aside
      aria-label="Support tuios"
      className="kofi-nudge fixed z-30 flex items-end"
      style={{ right: spot.right, bottom: spot.bottom, width: spot.width }}
    >
      <div className="relative w-full rounded-xl border border-fd-border bg-fd-popover p-3 pe-8 text-fd-popover-foreground text-sm shadow-lg">
        <p className="leading-snug">Tilly runs on coffee. Buy one?</p>
        <a
          href={site.kofi}
          target="_blank"
          rel="noopener"
          className="mt-2 inline-flex rounded-md bg-fd-primary px-2.5 py-1 font-medium font-mono text-fd-primary-foreground text-xs transition-opacity hover:opacity-90"
        >
          Buy Tilly a coffee
        </a>
        <button
          type="button"
          aria-label="Close"
          onClick={close}
          className="absolute top-1.5 right-1.5 rounded p-1 text-fd-muted-foreground hover:bg-fd-accent hover:text-fd-accent-foreground focus-visible:outline-2 focus-visible:outline-fd-primary"
        >
          <X className="size-3.5" />
        </button>
        <TillyCoffee
          className="kofi-nudge-tilly pointer-events-none absolute -top-16 right-2 h-16 w-auto"
          title="Tilly holds a mug of coffee"
        />
      </div>
    </aside>
  );
}
