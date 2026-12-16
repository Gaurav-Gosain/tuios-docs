"use client";

import { Play } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import { EXAMPLES } from "@/lib/glint/examples";
import "./glint-playground.css";

/**
 * The stage loads only after the press: its chunk holds the editor, and it
 * fetches the engine itself. Before that the page loads no WebAssembly.
 */
const GlintStage = dynamic(
  () => import("./glint-stage").then((m) => m.GlintStage),
  { ssr: false },
);

/**
 * The glint playground: type or paste code, pick a language, and see
 * tuios.dev/glint highlight it with the time of each line. glint runs as
 * WebAssembly in a Web Worker (lib/glint/engine.ts).
 */
export function GlintPlayground() {
  const [started, setStarted] = useState(false);
  if (started) return <GlintStage />;
  return (
    <figure className="not-prose glint-pg my-6">
      <div className="relative overflow-hidden rounded-xl border border-fd-border bg-fd-card">
        <pre
          aria-hidden="true"
          className="glint-pg-code m-0 max-h-72 overflow-hidden p-4 opacity-40"
        >
          {EXAMPLES[0].text}
        </pre>
        <div className="absolute inset-0 flex items-center justify-center p-4">
          <div className="flex flex-col items-center gap-3 rounded-xl border border-fd-border bg-fd-background/90 px-5 py-4 text-center shadow-lg backdrop-blur-sm">
            <button
              type="button"
              onClick={() => setStarted(true)}
              className="inline-flex items-center gap-2 rounded-full bg-fd-primary px-5 py-2.5 font-medium text-fd-primary-foreground shadow transition-transform hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-fd-primary focus-visible:outline-offset-2"
            >
              <Play className="size-4" aria-hidden="true" />
              Start the playground
            </button>
            <p className="max-w-sm text-fd-muted-foreground text-sm">
              Runs glint in this page as WebAssembly. It downloads about 110 KB
              once and sends nothing to a server.
            </p>
          </div>
        </div>
      </div>
    </figure>
  );
}
