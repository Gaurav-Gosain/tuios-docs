"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { MugIcon } from "@/components/kofi";
import { cn } from "@/lib/cn";
import { site } from "@/lib/site";

/**
 * The top of the footer, drawn as the tuios dock (internal/app/render_dock.go
 * in tuios): the mode pill, the workspace pills, the window items and the
 * clock, with the line under the dock. The colours are the dock's own in
 * Catppuccin Latte and Mocha, and a picked site theme's under :root[data-tt]
 * (the .fdock rules in app/global.css).
 */

const items = [
  { text: "docs", href: "/docs" },
  { text: "blog", href: "/blog" },
  { text: "releases", href: "/releases" },
  { text: "gallery", href: "/gallery" },
];

// Round caps, like the half-circle glyphs the dock draws at each end of a pill.
const pill =
  "inline-flex h-[1.5em] shrink-0 items-center whitespace-nowrap rounded-full px-[0.7em] leading-none";

function GridIcon() {
  // The tiling mode's glyph: four tiles.
  return (
    <svg viewBox="0 0 12 12" className="size-[0.85em]" aria-hidden="true">
      <g fill="currentColor">
        <rect x="0.5" y="0.5" width="4.75" height="4.75" rx="0.8" />
        <rect x="6.75" y="0.5" width="4.75" height="4.75" rx="0.8" />
        <rect x="0.5" y="6.75" width="4.75" height="4.75" rx="0.8" />
        <rect x="6.75" y="6.75" width="4.75" height="4.75" rx="0.8" />
      </g>
    </svg>
  );
}

function Clock() {
  const [now, setNow] = useState<string | null>(null);
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat(undefined, {
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
    const tick = () => setNow(fmt.format(new Date()));
    tick();
    const id = setInterval(tick, 15_000);
    return () => clearInterval(id);
  }, []);
  return (
    <span className="fdock-mute shrink-0 tabular-nums" aria-hidden="true">
      {now ?? "--:--"}
    </span>
  );
}

export function FooterDock() {
  const pathname = usePathname() ?? "/";
  const active = items.find(
    (i) => pathname === i.href || pathname.startsWith(`${i.href}/`),
  );
  return (
    <div className="fdock font-mono text-[13px]">
      <nav aria-label="Dock" className="flex h-10 items-center gap-2 sm:gap-3">
        <span className={cn(pill, "fdock-mode")} aria-hidden="true">
          <GridIcon />
        </span>
        <span
          className={cn(pill, "fdock-panel gap-[0.45em]")}
          aria-hidden="true"
        >
          <span className="fdock-dot fdock-dot-on" />
          <span className="fdock-dot" />
          <span className="fdock-dot" />
        </span>
        <ul className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden sm:gap-2">
          {items.map((i) => (
            <li key={i.href} className="hidden md:flex">
              <Link
                href={i.href}
                aria-current={i === active ? "page" : undefined}
                className={cn(
                  pill,
                  i === active ? "fdock-focus" : "fdock-panel fdock-item",
                )}
              >
                {i.text}
              </Link>
            </li>
          ))}
          <li className="flex min-w-0">
            <a
              href={site.kofi}
              target="_blank"
              rel="noopener"
              className={cn(pill, "fdock-panel fdock-item gap-[0.45em]")}
            >
              <MugIcon className="size-[1.1em] shrink-0" />
              Buy Tilly a coffee
            </a>
          </li>
        </ul>
        <Clock />
      </nav>
      <div className="fdock-rule" aria-hidden="true" />
    </div>
  );
}
