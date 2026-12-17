import {
  AppWindow,
  ArrowRight,
  Blocks,
  Cable,
  Highlighter,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

/**
 * The home page section for work that is on tuios main and in no release
 * yet. Each row shows a real frame from the pull request that added it.
 * Remove a row's badge, or the whole section, once a release ships it.
 */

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
        The rail groups your panes by repository. Each project lists its panes,
        and an agent that waits shows its state on the row. After an update,
        tuios shows the release notes once.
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
        Each command line shows when it started, how long it ran and its exit
        code, at the right edge of the pane. An agent turn shows when it started
        and when it finished. Press <code>Ctrl+B t m</code> to show them.
      </>
    ),
  },
  {
    title: "tuios on your phone",
    badge: "Not released yet",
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
        Pair an Android phone with <code>tuios pair</code>. Allow or deny an
        approval from the Inbox or from a notification. Read an agent&apos;s
        thread, and type into a pane with the key bar. On a tablet, the panes
        show as tiles.
      </>
    ),
  },
];

export function NewOnMain({ release }: { release?: string }) {
  return (
    <section
      id="new-on-main"
      className="mx-auto w-full max-w-6xl scroll-mt-16 px-4 pt-24 md:px-6 md:pt-32"
    >
      <div className="mx-auto max-w-2xl text-center">
        <p className="font-mono text-fd-primary text-sm">New on main</p>
        <h2 className="mt-3 font-bold text-2xl text-fd-foreground md:text-3xl">
          {release ? `What comes after ${release}` : "What comes next"}
        </h2>
        <p className="mt-4 text-fd-muted-foreground leading-relaxed">
          These parts are on the main branch now. The next release has them. To
          try them today,{" "}
          <Link
            href="/docs/getting-started#build-from-source"
            className="text-fd-foreground underline decoration-fd-primary/50 underline-offset-4 hover:decoration-fd-primary"
          >
            build tuios from source
          </Link>
          .
        </p>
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
            icon={<AppWindow />}
            title="guios, the Mac app"
            badge="Not released yet"
            href="/docs/guios"
            more="guios"
          >
            guios is a desktop app for macOS. It attaches to the same daemon and
            sessions as the terminal client. It shows your agents, their changes
            and their thread, and it sends native notifications from the Inbox.
          </Card>
          <Card
            icon={<Blocks />}
            title="tuios and Rex"
            badge="New in v0.14.0"
            href="/docs/rex"
            more="tuios in Rex"
          >
            Rex can show tuios, and tuios can show Rex. The tuios actions are in
            the Rex command palette, and Rex blocks show in the tuios rail. In
            backend mode, each Rex split is a tuios pane, and the pane keeps
            running when Rex stops.
          </Card>
          <Card
            icon={<Highlighter />}
            title="glint, a faster highlighter"
            badge="New in v0.14.0"
            href="/docs/libraries/glint#try-it"
            more="Try glint in your browser"
          >
            The diff view, the review view, quick look and code blocks now use
            glint. It colours one line at a time from a small state, so an edit
            colours only the lines that changed. The tuios binary is about 584
            KiB smaller.
          </Card>
          <Card
            icon={<Cable />}
            title="tuios:// over QUIC"
            badge="Experimental, off by default"
            href="/docs/trp"
            more="tuios://"
          >
            <code>tuios connect</code> attaches to the daemon of another machine
            over QUIC, or over TLS on TCP when UDP is blocked. After a lost
            connection, the client connects again and the session continues. An
            agent token gives a program access to one session for a limited
            time, with only the grants that you name.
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
