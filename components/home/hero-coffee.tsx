import type { CSSProperties } from "react";
import { TillyCoffee } from "@/components/kofi";
import { site } from "@/lib/site";

/**
 * One small floating window more in the exploded hero, over the empty foot of
 * the tests pane: Tilly with a mug, and a link to the project's Ko-fi page.
 * It is drawn in the cells of the frame, with the border, the window buttons
 * and the title pill a tuios window has, and it floats with the scratch
 * terminal. The figure is aria-hidden, so the link takes no focus here: the
 * footer has the same link for the keyboard and for screen readers.
 */

/** Where the window sits on the 140 × 44 frame, in cells. */
export const COFFEE_RECT = { x: 86, y: 33, w: 22, h: 8 };

const TITLE = " coffee ";
const INNER = COFFEE_RECT.w - 2;
const row = (text = "") => `│${text.padEnd(INNER, " ")}│`;

/** The window's rows of text. lib/terminal-frame.test.ts checks they line up. */
export const COFFEE_ROWS = [
  `╭ ● ● ● ${"─".repeat(INNER - 6 - TITLE.length - 1)}${TITLE}╮`,
  row(),
  row("          Buy Tilly"),
  row("          a coffee"),
  row(),
  row("          ko-fi.com"),
  row(),
  `╰${"─".repeat(INNER)}╯`,
];

// The window buttons, in the order tuios draws them.
const DOTS = ["xh-coffee-close", "xh-coffee-min", "xh-coffee-max"];

/** One row as runs: the border, the buttons and the title pill in colour. */
function Row({ text, y }: { text: string; y: number }) {
  let dot = 0;
  return (
    <div className="xh-row">
      {text.split(/( coffee |●|[─-╿]+)/u).map((part, i) => {
        if (!part) return null;
        const key = `${y}-${i}`;
        if (part === TITLE && y === 0) {
          return (
            <span key={key} className="xh-coffee-pill">
              {part}
            </span>
          );
        }
        if (part === "●") {
          return (
            <span key={key} className={DOTS[dot++]}>
              {part}
            </span>
          );
        }
        if (/^[─-╿]+$/u.test(part)) {
          return (
            <span key={key} className="xh-coffee-edge">
              {part}
            </span>
          );
        }
        return (
          <span key={key} className={y === 5 ? "xh-coffee-dim" : undefined}>
            {part}
          </span>
        );
      })}
    </div>
  );
}

export function CoffeeWindow() {
  const r = COFFEE_RECT;
  return (
    <a
      href={site.kofi}
      target="_blank"
      rel="noopener"
      tabIndex={-1}
      className="xh-sheet xh-coffee"
      data-anim=""
      style={
        {
          "--x": r.x,
          "--y": r.y,
          "--w": r.w,
          "--h": r.h,
          animationName: "xh-focus-scratch",
        } as CSSProperties
      }
    >
      <div className="xh-ground" data-anim="" />
      <div className="xh-text">
        {COFFEE_ROWS.map((text, y) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: rows are fixed
          <Row key={y} text={text} y={y} />
        ))}
      </div>
      <TillyCoffee className="xh-coffee-tilly" title="Tilly with a mug" />
      <div className="xh-edge" data-anim="" />
    </a>
  );
}
