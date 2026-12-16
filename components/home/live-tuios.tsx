import Link from "next/link";
import { LiveDemo } from "@/components/docs/live-demo";

/**
 * The real tuios on the home page, compiled to WebAssembly. It is the /learn
 * engine behind LiveDemo, so nothing loads until the reader presses Start.
 */
export function LiveTuios() {
  return (
    <section
      id="try-it"
      className="mx-auto w-full max-w-5xl scroll-mt-16 px-4 pt-24 md:px-6 md:pt-32"
    >
      <div className="mx-auto max-w-2xl text-center">
        <p className="font-mono text-fd-primary text-sm">Try it here</p>
        <h2 className="mt-3 font-bold text-2xl text-fd-foreground md:text-3xl">
          Run tuios in this page
        </h2>
        <p className="mt-4 text-fd-muted-foreground leading-relaxed">
          This is the real tuios, compiled to WebAssembly. Each pane runs a
          small shell in your browser. Use the buttons, or press{" "}
          <kbd>Ctrl+P</kbd> for the command palette. For a guided tour, go to{" "}
          <Link
            href="/learn"
            className="text-fd-foreground underline decoration-fd-primary/50 underline-offset-4 hover:decoration-fd-primary"
          >
            Learn tuios
          </Link>
          .
        </p>
      </div>
      <div className="mt-10">
        <LiveDemo
          title="Start tuios"
          poster="/clips/layouts.webp"
          posterWidth={2090}
          posterHeight={1376}
          setup={[
            {
              command: "set",
              args: ["appearance.master_grid", "false"],
              wait: 100,
            },
            { command: "newWindow", wait: 300 },
            { command: "mode", args: ["terminal"], wait: 150 },
            { command: "type", args: ["fastfetch\r"], wait: 300 },
            { command: "newWindow", wait: 300 },
            { command: "type", args: ["colors\r"], wait: 300 },
            { command: "newWindow", wait: 300 },
            { command: "type", args: ["tree\r"], wait: 200 },
            { command: "mode", args: ["window"] },
          ]}
          controls={[
            { label: "New pane", command: "newWindow" },
            { label: "BSP", command: "layout", args: ["bsp"] },
            {
              label: "Master-stack",
              command: "layout",
              args: ["master-stack"],
            },
            { label: "Scrolling", command: "layout", args: ["scrolling"] },
            { label: "Zoom", command: "action", args: ["toggle_zoom"] },
            { label: "Tokyo Night", command: "theme", args: ["tokyo_night"] },
            { label: "Rose Pine", command: "theme", args: ["rose_pine"] },
          ]}
        />
      </div>
    </section>
  );
}
