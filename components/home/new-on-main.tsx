import {
  ArrowRight,
  Blocks,
  Cable,
  FolderOpen,
  Highlighter,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

type Frame = {
  /** File name in public/home, without "-half" or ".webp". */
  src: string;
  /** A second file for the light theme, when the frame has one. */
  light?: string;
  width: number;
  height: number;
  alt: string;
};

type Row = {
  title: string;
  badge: string;
  href: string;
  more: string;
  frame: Frame;
  body: ReactNode;
};

const rows: Row[] = [
  {
    title: "Projects in the rail",
    badge: "New in v0.14.0",
    href: "/docs/session-rail#projects",
    more: "The session rail",
    frame: {
      src: "projects",
      width: 2222,
      height: 1462,
      alt: "The tuios rail with a projects section. The api and web projects each list their panes and agents.",
    },
    body: (
      <>
        The rail groups panes by repository. Open a project to see its panes and
        find agents that need an answer.
      </>
    ),
  },
  {
    title: "Time marks",
    badge: "New in v0.14.0",
    href: "/docs/time-marks",
    more: "Time marks",
    frame: {
      src: "time-marks",
      light: "time-marks-light",
      width: 1868,
      height: 1340,
      alt: "A shell pane with time marks on. Each command line ends with its start time, how long it ran and its exit code. A Claude Code turn shows when it started and how long it took.",
    },
    body: (
      <>
        Press <code>Ctrl+B t m</code> to see when each command ran, how long it
        took and its exit code. Time marks also show when each agent turn
        started and ended.
      </>
    ),
  },
  {
    title: "Phone app alpha",
    badge: "New in v0.14.0",
    href: "/docs/phones",
    more: "Phones",
    frame: {
      src: "phone-dark",
      light: "phone-light",
      width: 1622,
      height: 1153,
      alt: "The Android app: the Inbox with an approval card, the approve sheet, and a pane with the key bar.",
    },
    body: (
      <>
        Use a test machine. Run <code>tuios pair</code> and choose{" "}
        <strong>Only look</strong> to check agent activity and view a terminal.
        The alpha can lose drafts or send an incomplete command.
      </>
    ),
  },
];

export function NewOnMain() {
  return (
    <section
      id="new-on-main"
      className="mx-auto w-full max-w-6xl scroll-mt-16 px-4 pt-24 md:px-6 md:pt-32"
    >
      <div className="mx-auto max-w-2xl text-center">
        <h2 className="font-bold text-2xl text-fd-foreground md:text-3xl">
          What’s new in v0.14.0
        </h2>
        <MoreLink href="/releases/v0-14-0">Read the release notes</MoreLink>
      </div>

      <div className="mt-14 flex flex-col gap-16 md:gap-24">
        {rows.map((row, index) => (
          <article
            key={row.title}
            className={`grid items-center gap-6 lg:gap-12 ${index % 2 === 1 ? "lg:grid-cols-[1.5fr_1fr]" : "lg:grid-cols-[1fr_1.5fr]"}`}
          >
            <div className={index % 2 === 1 ? "lg:order-2" : undefined}>
              <span className="inline-flex rounded-full border border-fd-primary/40 bg-fd-primary/10 px-2.5 py-0.5 font-mono text-fd-primary text-xs">
                {row.badge}
              </span>
              <h3 className="mt-3 font-bold text-fd-foreground text-xl md:text-2xl">
                {row.title}
              </h3>
              <p className="mt-3 text-fd-muted-foreground leading-relaxed [&_code]:rounded [&_code]:bg-fd-accent/60 [&_code]:px-1 [&_code]:py-0.5 [&_code]:text-[0.8125rem] [&_code]:text-fd-foreground">
                {row.body}
              </p>
              <MoreLink href={row.href}>{row.more}</MoreLink>
            </div>
            <FrameImage frame={row.frame} />
          </article>
        ))}

        <div className="grid gap-4 md:grid-cols-2">
          <Card
            icon={<FolderOpen />}
            title="Files and review"
            badge="New in v0.14.0"
            href="/docs/files-view"
            more="Browse files"
          >
            Press <code>Ctrl+B f</code> to open the folder of the current pane.
            Select a changed file and press <code>v</code> to review the edits.
          </Card>
          <Card
            icon={<Blocks />}
            title="tuios and Rex"
            badge="New in v0.14.0"
            href="/docs/rex"
            more="tuios in Rex"
          >
            Find tuios actions in the Rex command palette. With the bridge on,
            Rex and tuios keep focus and workspaces in sync.
          </Card>
          <Card
            icon={<Highlighter />}
            title="glint, a faster highlighter"
            badge="New in v0.14.0"
            href="/docs/libraries/glint#try-it"
            more="Try glint in your browser"
          >
            The review, diff view, quick look and code blocks use glint. It
            highlights code one line at a time and recognizes embedded scripts.
          </Card>
          <Card
            icon={<Cable />}
            title="tuios:// over QUIC"
            badge="Experimental, off by default"
            href="/docs/trp"
            more="tuios://"
          >
            <code>tuios connect</code> opens a remote session over QUIC. If UDP
            fails, tuios uses TLS over TCP. The client can reconnect after a
            network interruption.
          </Card>
        </div>
      </div>
    </section>
  );
}

function Card({
  icon,
  title,
  badge,
  href,
  more,
  children,
}: {
  icon: ReactNode;
  title: string;
  badge: string;
  href: string;
  more: string;
  children: ReactNode;
}) {
  return (
    <article className="flex flex-col rounded-xl border border-fd-border bg-fd-card p-6 md:p-8">
      <span className="inline-flex size-9 items-center justify-center rounded-lg bg-fd-primary/10 text-fd-primary [&_svg]:size-4.5">
        {icon}
      </span>
      <span className="mt-4 inline-flex self-start rounded-full border border-fd-primary/40 bg-fd-primary/10 px-2.5 py-0.5 font-mono text-fd-primary text-xs">
        {badge}
      </span>
      <h3 className="mt-3 font-bold text-fd-foreground text-xl">{title}</h3>
      <p className="mt-3 flex-1 text-fd-muted-foreground leading-relaxed [&_code]:rounded [&_code]:bg-fd-accent/60 [&_code]:px-1 [&_code]:py-0.5 [&_code]:text-[0.8125rem] [&_code]:text-fd-foreground">
        {children}
      </p>
      <MoreLink href={href}>{more}</MoreLink>
    </article>
  );
}

function MoreLink({ href, children }: { href: string; children: ReactNode }) {
  const external = href.startsWith("http");
  const className =
    "group mt-4 inline-flex items-center gap-1 font-mono text-fd-primary text-sm hover:underline hover:underline-offset-4";
  const inner = (
    <>
      {children}
      <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
    </>
  );
  return external ? (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
    >
      {inner}
    </a>
  ) : (
    <Link href={href} className={className}>
      {inner}
    </Link>
  );
}

function FrameImage({ frame }: { frame: Frame }) {
  const img = (name: string, className: string) => (
    // biome-ignore lint/performance/noImgElement: a static export has no image optimizer, and these are already sized WebP files
    <img
      src={`/home/${name}.webp`}
      srcSet={`/home/${name}-half.webp ${Math.round(frame.width / 2)}w, /home/${name}.webp ${frame.width}w`}
      sizes="(min-width: 1024px) 640px, calc(100vw - 32px)"
      width={frame.width}
      height={frame.height}
      alt={frame.alt}
      loading="lazy"
      decoding="async"
      className={`h-auto w-full ${className}`}
    />
  );
  return (
    <div className="overflow-hidden rounded-xl border border-fd-border bg-fd-card shadow-sm">
      {frame.light ? (
        <>
          {img(frame.light, "dark:hidden")}
          {img(frame.src, "hidden dark:block")}
        </>
      ) : (
        img(frame.src, "block")
      )}
    </div>
  );
}
