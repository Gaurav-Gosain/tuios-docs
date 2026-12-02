import { MugIcon } from "@/components/kofi";
import { cn } from "@/lib/cn";
import { site } from "@/lib/site";

/**
 * "Support" in the top navigation, beside GitHub: a small mug and the word.
 * It opens the project's Ko-fi page in a new tab. The compact one sits next
 * to the logo on a narrow screen, where the links fold into the menu.
 */
export function SupportLink({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  return (
    <a
      href={site.kofi}
      target="_blank"
      rel="noopener"
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-fd-primary/40 bg-fd-primary/10 font-medium font-mono text-fd-foreground transition-colors hover:border-fd-primary hover:bg-fd-primary/20",
        compact ? "px-2.5 py-0.5 text-xs" : "px-3 py-1 text-sm",
        className,
      )}
    >
      <MugIcon
        className={cn("text-fd-primary", compact ? "size-3.5" : "size-4")}
      />
      Support
    </a>
  );
}
