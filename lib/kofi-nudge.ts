/**
 * When the docs nudge (components/docs/kofi-nudge.tsx) may show. The rules:
 *
 * - at most once per visit (a visit is a browser session),
 * - never on the first page of a reader's first visit,
 * - never for 30 days after the reader closed it.
 *
 * The state lives in localStorage (the first visit, the close) and in
 * sessionStorage (this visit). Both reads and writes are wrapped, so a browser
 * that blocks storage simply never sees the nudge.
 */

export const CLOSED_FOR_MS = 30 * 24 * 60 * 60 * 1000;
const LOCAL_KEY = "tuios-kofi-nudge";
const SESSION_KEY = "tuios-kofi-nudge-visit";

export type Kept = { first?: number; closed?: number };
export type Visit = { pages: number; shown: boolean; firstVisit: boolean };

/** Counts a page view and says whether the nudge may show on this page. */
export function notePage(
  kept: Kept,
  visit: Visit | null,
  now: number,
): { kept: Kept; visit: Visit; allowed: boolean } {
  const v: Visit = visit
    ? { ...visit }
    : { pages: 0, shown: false, firstVisit: kept.first === undefined };
  const k: Kept = { ...kept, first: kept.first ?? now };
  v.pages += 1;
  const closed = k.closed !== undefined && now - k.closed < CLOSED_FOR_MS;
  const allowed = !closed && !v.shown && !(v.firstVisit && v.pages === 1);
  return { kept: k, visit: v, allowed };
}

type Store = Pick<Storage, "getItem" | "setItem">;

function read<T>(store: () => Store, key: string): T | null {
  try {
    const raw = store().getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(store: () => Store, key: string, value: unknown): boolean {
  try {
    store().setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/** Notes this page view in the browser's storage. False when storage is blocked. */
export function notePageInBrowser(now = Date.now()): boolean {
  const local = () => window.localStorage;
  const session = () => window.sessionStorage;
  const r = notePage(
    read<Kept>(local, LOCAL_KEY) ?? {},
    read<Visit>(session, SESSION_KEY),
    now,
  );
  const saved =
    write(local, LOCAL_KEY, r.kept) && write(session, SESSION_KEY, r.visit);
  return saved && r.allowed;
}

export function markShown(): void {
  const session = () => window.sessionStorage;
  const v = read<Visit>(session, SESSION_KEY);
  if (v) write(session, SESSION_KEY, { ...v, shown: true });
}

export function markClosed(now = Date.now()): void {
  const local = () => window.localStorage;
  write(local, LOCAL_KEY, {
    ...(read<Kept>(local, LOCAL_KEY) ?? {}),
    closed: now,
  });
}
