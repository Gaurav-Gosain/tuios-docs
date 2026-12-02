import { MugIcon } from "@/components/kofi";
import { CoffeeTilly } from "@/components/tilly-3d/tilly-3d";
import { site } from "@/lib/site";

/**
 * The home page's support card, under the hero: the 3D Tilly with a mug,
 * one line about how tuios is funded, and the Ko-fi button.
 */
export function SupportSection() {
  return (
    <section
      aria-labelledby="support-title"
      className="mx-auto mt-14 w-full max-w-3xl px-4 md:px-6"
    >
      <div className="flex flex-col items-center gap-6 rounded-2xl border border-fd-border bg-fd-card/70 px-6 py-7 text-center backdrop-blur sm:flex-row sm:gap-8 sm:px-8 sm:text-left">
        <CoffeeTilly
          href={site.kofi}
          className="h-28 w-[6.5625rem] sm:h-32 sm:w-[7.5rem]"
        />
        <div className="min-w-0 flex-1 sm:ps-6">
          <p className="font-mono text-fd-primary text-sm">Support tuios</p>
          <h2
            id="support-title"
            className="mt-1 font-bold text-fd-foreground text-xl md:text-2xl"
          >
            Tilly runs on coffee
          </h2>
          <p className="mt-2 text-fd-muted-foreground leading-relaxed">
            tuios is free and built in the open. Ko-fi is how it is funded. One
            coffee keeps Tilly going.
          </p>
          <a
            href={site.kofi}
            target="_blank"
            rel="noopener"
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-fd-primary px-4 py-2 font-medium font-mono text-fd-primary-foreground text-sm shadow-sm transition-opacity hover:opacity-90"
          >
            <MugIcon className="size-4" />
            Buy Tilly a coffee
          </a>
        </div>
      </div>
    </section>
  );
}
