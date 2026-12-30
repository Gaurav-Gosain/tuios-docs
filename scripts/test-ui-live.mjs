// Browser checks of components/docs/ui-live.tsx, the one-demo-at-a-time
// slot of the live ui gallery. The gallery is a stub on a second origin:
// page "ok-*" reports ready, "fail-*" reports an error, "end-*" reports
// ready and then ended.
//
//   bun scripts/test-ui-live.mjs        (CHROMIUM=path to pick the browser)

import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright-core";

const root = new URL("..", import.meta.url).pathname;
const out = mkdtempSync(join(tmpdir(), "ui-live-test-"));
const requests = [];

function listen(handler) {
  return new Promise((resolve) => {
    const s = createServer(handler);
    s.listen(0, "127.0.0.1", () => resolve(s));
  });
}

const stub = await listen((req, res) => {
  const u = new URL(req.url, "http://x");
  const page = u.searchParams.get("page") ?? "";
  requests.push({ page, theme: u.searchParams.get("theme") });
  const steps = page.startsWith("fail-")
    ? ["error"]
    : page.startsWith("end-")
      ? ["ready", "ended"]
      : ["ready"];
  res.setHeader("content-type", "text/html");
  res.end(`<!doctype html><body style="background:#1e1e2e;color:#cdd6f4">${page}<script>
    const steps = ${JSON.stringify(steps)};
    steps.forEach((type, i) => setTimeout(() => parent.postMessage({ source: "tuios-ui", type }, "*"), 100 + 300 * i));
  </script>`);
});
const origin = `http://127.0.0.1:${stub.address().port}`;

execFileSync(
  "bun",
  [
    "build",
    join(root, "scripts/ui-live-test/harness.tsx"),
    "--outdir",
    out,
    "--target",
    "browser",
    "--define",
    `process.env.NEXT_PUBLIC_UI_LIVE_ORIGIN="${origin}"`,
    "--define",
    'process.env.NODE_ENV="production"',
  ],
  { cwd: root, stdio: ["ignore", "ignore", "inherit"] },
);
const bundle = readFileSync(join(out, "harness.js"));

// The page has no Tailwind build. These rules give the demos the geometry
// they have on the site, which is all the slot depends on.
const css = `
  figure { margin: 24px 0; }
  .relative { position: relative; }
  .absolute { position: absolute; }
  .inset-0 { inset: 0; }
  .inset-x-0 { left: 0; right: 0; }
  .bottom-0 { bottom: 0; }
  .size-full { width: 100%; height: 100%; }
  .overflow-hidden { overflow: hidden; }
  .hidden { display: none; }
  .h-8 { height: 32px; }
  .p-2 { padding: 8px; }
  .aspect-\\[1547\\/1110\\] { aspect-ratio: 1547 / 1110; }
  iframe { border: 0; }
`;

const site = await listen((req, res) => {
  if (req.url.startsWith("/harness.js")) {
    res.setHeader("content-type", "text/javascript");
    res.end(bundle);
    return;
  }
  if (req.url.startsWith("/ui-live/")) {
    res.statusCode = 404;
    res.end();
    return;
  }
  res.setHeader("content-type", "text/html");
  res.end(
    `<!doctype html><html class="dark"><head><style>${css}</style></head><body style="margin:0"><div id="root"></div><script type="module" src="/harness.js"></script></body></html>`,
  );
});
const base = `http://127.0.0.1:${site.address().port}`;

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM ?? "/usr/bin/chromium",
});
const failures = [];

async function check(name, fn) {
  const page = await browser.newPage({
    viewport: { width: 800, height: 1000 },
  });
  requests.length = 0;
  try {
    await fn(page);
    console.log(`PASS ${name}`);
  } catch (e) {
    failures.push(name);
    console.log(`FAIL ${name}\n  ${e.message.split("\n").join("\n  ")}`);
  } finally {
    await page.close();
  }
}

const frameOf = (page, demo) => page.locator(`figure.${demo} iframe`);
const box = (page, demo) =>
  page.evaluate((d) => {
    const r = document
      .querySelector(`figure.${d} .overflow-hidden`)
      .getBoundingClientRect();
    return {
      top: r.top + scrollY,
      bottom: r.bottom + scrollY,
      height: r.height,
    };
  }, demo);

async function waitFor(fn, what, ms = 5000) {
  const end = Date.now() + ms;
  for (;;) {
    if (await fn()) return;
    if (Date.now() > end) throw new Error(`timed out waiting for ${what}`);
    await new Promise((r) => setTimeout(r, 50));
  }
}

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

// B starts below the fold. Scroll so A shows 40 px and B is mostly on the
// screen, then so A leaves and B stays: B crosses no threshold on the way.
async function revealB(page) {
  const a = await box(page, "demo-a");
  const far = await box(page, "demo-b");
  // Put the top of B 10 px under the fold.
  await page.evaluate(
    (h) => {
      document.getElementById("gap").style.height = `${h}px`;
    },
    2000 - (far.top - 1010),
  );
  const b = await box(page, "demo-b");
  const s1 = a.bottom - 40;
  if ((1000 - (b.top - s1)) / b.height < 0.6)
    throw new Error(
      `layout: B is not 60% on the screen: ${JSON.stringify({ a, b, s1 })}`,
    );
  await page.evaluate((y) => scrollTo(0, y), s1);
  await pause(300);
}

await check(
  "a demo fully on the screen starts when the running one leaves",
  async (page) => {
    await page.goto(`${base}/?scenario=slot`);
    await waitFor(
      async () => (await frameOf(page, "demo-a").count()) === 1,
      "demo A to run",
    );
    await revealB(page);
    if ((await frameOf(page, "demo-b").count()) !== 0)
      throw new Error("B ran while A was on the screen");
    const a = await box(page, "demo-a");
    await page.evaluate((y) => scrollTo(0, y), a.bottom + 5);
    await waitFor(
      async () => (await frameOf(page, "demo-b").count()) === 1,
      "demo B to run after A left",
    );
  },
);

await check("a failed demo gives up the slot", async (page) => {
  await page.goto(`${base}/?scenario=failed`);
  await waitFor(
    () => page.getByText("The demo cannot run here").isVisible(),
    "demo A to fail",
  );
  await revealB(page);
  await waitFor(
    async () => (await frameOf(page, "demo-b").count()) === 1,
    "demo B to run while A has failed",
  );
});

await check("a theme change keeps an ended demo ended", async (page) => {
  await page.goto(`${base}/?scenario=theme`);
  await waitFor(
    () => page.getByText("The demo ended").isVisible(),
    "the demo to end",
  );
  const before = requests.length;
  await page.evaluate(() => window.__setTheme("light"));
  await pause(1000);
  if (requests.length !== before)
    throw new Error(
      `the demo started again: ${JSON.stringify(requests.slice(before))}`,
    );
  if (!(await page.getByText("The demo ended").isVisible()))
    throw new Error("the ended button went away");
});

await browser.close();
stub.close();
site.close();
rmSync(out, { recursive: true, force: true });
if (failures.length) {
  console.log(`${failures.length} failed`);
  process.exit(1);
}
console.log("all passed");
