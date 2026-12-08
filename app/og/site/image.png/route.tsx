import { ogImage } from "@/lib/og";

export const revalidate = false;

/** The social card for the landing page and any page without its own. */
export function GET() {
  return ogImage({
    kind: "Terminal UI Operating System",
    title: "A terminal window manager that knows what your agents are doing.",
    // Two lines at the card's size: a longer text ends in an ellipsis.
    description:
      "Tiling panes in the terminal you already use, and sessions that keep running when you detach.",
  });
}
