/**
 * Renders the still pictures of the coffee Tilly: the 3D model with its mug,
 * in the site's light and dark lighting, as public/tilly/coffee-light.webp and
 * coffee-dark.webp. A phone, a touch screen and reduced motion get these
 * instead of the live model (CoffeeTilly in components/tilly-3d/tilly-3d.tsx).
 *
 *   bun scripts/tilly-coffee-still.ts [path to chromium]
 *
 * It bundles components/tilly-3d/scene.ts for the browser, draws one frame
 * with reduced motion (no wander, no sip, the steam half risen) on a clear
 * canvas in headless Chromium, and saves it. Run it again after changing the
 * model, the mug or the lighting.
 */
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { chromium } from "playwright-core";
import sharp from "sharp";

const root = path.resolve(import.meta.dir, "..");
const exe = process.argv[2] ?? process.env.CHROME ?? "/usr/bin/chromium";
const dir = await mkdtemp(path.join(tmpdir(), "tilly-coffee-"));

try {
  const built = await Bun.build({
    entrypoints: [path.join(root, "components/tilly-3d/scene.ts")],
    target: "browser",
    format: "esm",
    minify: true,
  });
  if (!built.success) throw new AggregateError(built.logs, "bundle failed");
  await writeFile(path.join(dir, "scene.js"), await built.outputs[0].text());
  await writeFile(
    path.join(dir, "index.html"),
    `<!doctype html><html><body style="margin:0;background:transparent">
<div style="position:relative;width:280px;height:256px">
  <div id="anchor" style="position:absolute;left:0;top:0;width:240px;height:256px"></div>
  <canvas id="c" style="position:absolute;left:0;top:0;width:280px;height:256px"></canvas>
</div>
<script type="module">
  import { createTilly } from "./scene.js";
  window.draw = async (dark) => {
    const c = document.getElementById("c");
    await createTilly({
      canvas: c,
      anchor: document.getElementById("anchor"),
      variant: "coffee",
      modelUrl: "/tilly.glb",
      reducedMotion: true,
      mug: true,
      dark,
    });
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  };
</script></body></html>`,
  );

  const files: Record<string, string> = {
    "/index.html": path.join(dir, "index.html"),
    "/scene.js": path.join(dir, "scene.js"),
    "/tilly.glb": path.join(root, "public/tilly/tilly.glb"),
  };
  const server = Bun.serve({
    port: 0,
    fetch(req) {
      const f = files[new URL(req.url).pathname];
      return f ? new Response(Bun.file(f)) : new Response("", { status: 404 });
    },
  });

  const browser = await chromium.launch({
    executablePath: exe,
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  for (const theme of ["light", "dark"] as const) {
    const page = await browser.newPage({
      viewport: { width: 280, height: 256 },
      deviceScaleFactor: 2,
    });
    await page.goto(`http://localhost:${server.port}/index.html`);
    await page.evaluate(
      (d) => (window as unknown as { draw(d: boolean): Promise<void> }).draw(d),
      theme === "dark",
    );
    const png = await page.locator("#c").screenshot({ omitBackground: true });
    const out = path.join(root, `public/tilly/coffee-${theme}.webp`);
    await sharp(png).webp({ quality: 88, alphaQuality: 90 }).toFile(out);
    console.log("wrote", path.relative(root, out));
    await page.close();
  }
  await browser.close();
  server.stop(true);
} finally {
  await rm(dir, { recursive: true, force: true });
}
