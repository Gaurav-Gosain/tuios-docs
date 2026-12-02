import { describe, expect, test } from "bun:test";
import { CLOSED_FOR_MS, notePage } from "./kofi-nudge";

const day = 24 * 60 * 60 * 1000;

describe("the docs nudge", () => {
  test("never shows on the first page of the first visit", () => {
    const r = notePage({}, null, 1000);
    expect(r.allowed).toBe(false);
    expect(r.visit.firstVisit).toBe(true);
    expect(notePage(r.kept, r.visit, 2000).allowed).toBe(true);
  });

  test("may show on the first page of a later visit", () => {
    expect(notePage({ first: 1 }, null, 5 * day).allowed).toBe(true);
  });

  test("shows at most once a visit", () => {
    const visit = { pages: 3, shown: true, firstVisit: false };
    expect(notePage({ first: 1 }, visit, 5 * day).allowed).toBe(false);
  });

  test("stays away for 30 days after a close", () => {
    const kept = { first: 1, closed: 10 * day };
    expect(notePage(kept, null, 10 * day + CLOSED_FOR_MS - 1).allowed).toBe(
      false,
    );
    expect(notePage(kept, null, 10 * day + CLOSED_FOR_MS).allowed).toBe(true);
  });
});
