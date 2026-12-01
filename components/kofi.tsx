import { TillyFigure } from "@/components/learn/tilly-figure";

/**
 * Ko-fi on the site: Tilly with a mug, and the small mug of the footer dock.
 * Both are drawn here, as SVG: the site uses no emoji and no icon font for
 * them. The link itself is site.kofi in lib/site.ts.
 */

// Tilly's own outline and shell colour (components/learn/tilly-figure.tsx),
// so the hand that holds the mug is the same drawing as the arm under it.
const OUTLINE = "#11111b";
const SHELL = "#cba6f7";
const MUG = "#f9e2af";
const BAND = "#f5c2e7";
const COFFEE = "#6f4a3a";
const STEAM = "#a6adc8";

const STEAM_CSS = `
.tilly-steam path{animation:tilly-steam 2.8s ease-in-out infinite;transform-box:fill-box;transform-origin:50% 100%}
.tilly-steam path:nth-child(2){animation-delay:-0.9s}
.tilly-steam path:nth-child(3){animation-delay:-1.8s}
@keyframes tilly-steam{0%{opacity:0;transform:translateY(3px)}35%{opacity:.8}100%{opacity:0;transform:translateY(-4px)}}
@media (prefers-reduced-motion:reduce){.tilly-steam path{animation:none;opacity:.6}}
`;

/** The mug in Tilly's right hand, in the figure's own units. */
function Mug() {
  return (
    <g data-part="mug">
      <style>{STEAM_CSS}</style>
      <g
        className="tilly-steam"
        fill="none"
        stroke={STEAM}
        strokeWidth="2"
        strokeLinecap="round"
      >
        <path d="M117 60 q-2.5 -3.5 0 -6.5 q2.5 -3 0 -6.5" />
        <path d="M122.5 59 q-2.5 -3.5 0 -6.5 q2.5 -3 0 -6.5" />
        <path d="M128 60 q-2.5 -3.5 0 -6.5 q2.5 -3 0 -6.5" />
      </g>
      <rect
        x="111"
        y="63"
        width="22"
        height="25"
        rx="4.5"
        fill={MUG}
        stroke={OUTLINE}
        strokeWidth="2.4"
      />
      <rect x="114" y="65.5" width="16" height="3.6" rx="1.8" fill={COFFEE} />
      <rect x="112.2" y="74" width="19.6" height="4.5" fill={BAND} />
      <ellipse
        cx="108"
        cy="77"
        rx="7.5"
        ry="9"
        fill={SHELL}
        stroke={OUTLINE}
        strokeWidth="2.2"
      />
    </g>
  );
}

/** Tilly with a mug of coffee. */
export function TillyCoffee({
  className,
  title = "Tilly, the tuios mascot, holds a mug of coffee",
}: {
  className?: string;
  title?: string;
}) {
  return (
    <TillyFigure
      className={className}
      title={title}
      viewBox="0 0 140 128"
      holding={<Mug />}
    />
  );
}

/** A small mug for a dock item, in the text colour. */
export function MugIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2.5 6.5h8v4.5a2.5 2.5 0 0 1-2.5 2.5H5a2.5 2.5 0 0 1-2.5-2.5z" />
      <path d="M10.5 7.5h1a1.75 1.75 0 0 1 0 3.5h-1" />
      <path d="M5 2.5c-.5.6-.5 1.4 0 2M8 2.5c-.5.6-.5 1.4 0 2" />
    </svg>
  );
}
