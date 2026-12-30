import { describe, expect, test } from "bun:test";
import { goImport, goImportMeta, libraryFor } from "./goimport";

describe("libraryFor", () => {
  const cases: [string, string | null][] = [
    ["/acp", "acp"],
    ["/acp/", "acp"],
    ["/acpx", null],
    ["/harness", "harness"],
    ["/harness/herdrconv", "harness"],
    ["/harnessx", null],
    ["/progstatus", "progstatus"],
    ["/progstatus/", "progstatus"],
    ["/progstatus/sub/pkg", "progstatus"],
    ["/progstatusx", null],
    ["/vt", "vt"],
    ["/vt/snapshot", "vt"],
    ["/vtx", null],
    ["/swatch", "swatch"],
    ["/swatch/omarchy", "swatch"],
    ["/swatchx", null],
    ["/shot", "shot"],
    ["/shot/mosaic", "shot"],
    ["/shotx", null],
    ["/tml", "tml"],
    ["/tmlx", null],
    ["/loom", "loom"],
    ["/plot", "plot"],
    ["/plotx", null],
    ["/sketch", "sketch"],
    ["/sketch/raster", "sketch"],
    ["/nitpick", "nitpick"],
    ["/nitpick/cmd/nitpick", "nitpick"],
    ["/progresume", "progresume"],
    ["/progresume/cmd/resume-wrap", "progresume"],
    ["/trp", "trp"],
    ["/glint", "glint"],
    ["/cell", "cell"],
    ["/cell/bench", "cell"],
    ["/cellstr", "cellstr"],
    ["/ui", "ui"],
    ["/ui/tea", "ui/tea"],
    ["/ui/chart", "ui/chart"],
    ["/ui/cli/cmd/kit", "ui/cli"],
    ["/ui/new", "ui/new"],
    ["/ui/examples/gallery", "ui/examples"],
    ["/ui/kit", "ui"],
    ["/ui/teax", "ui"],
    ["/uix", null],
    ["/cellx", null],
    ["/trp/session", "trp"],
    ["/trpx", null],
    ["/nitpickx", null],
    ["/docs/progstatus", null],
    ["/", null],
    ["/constructor", null],
    ["/__proto__", null],
  ];
  for (const [path, want] of cases) {
    test(path, () => expect(libraryFor(path)).toBe(want));
  }
});

describe("goImport", () => {
  test("go-get=1 gets the meta tags with the folder", async () => {
    const res = goImport(
      new Request("https://tuios.dev/progstatus/sub?go-get=1"),
    );
    expect(res?.status).toBe(200);
    const body = (await res?.text()) ?? "";
    expect(body).toContain(
      '<meta name="go-import" content="tuios.dev/progstatus git https://github.com/Gaurav-Gosain/tuios progstatus">',
    );
    // The go command reads the head only, so the tag comes before <body>.
    expect(body.indexOf("go-import")).toBeLessThan(body.indexOf("<body>"));
  });

  test("vt names its own folder", async () => {
    const res = goImport(new Request("https://tuios.dev/vt/snapshot?go-get=1"));
    expect(await res?.text()).toContain(
      '<meta name="go-import" content="tuios.dev/vt git https://github.com/Gaurav-Gosain/tuios vt">',
    );
  });

  test("swatch names its own folder", async () => {
    const res = goImport(
      new Request("https://tuios.dev/swatch/teaswatch?go-get=1"),
    );
    expect(await res?.text()).toContain(
      '<meta name="go-import" content="tuios.dev/swatch git https://github.com/Gaurav-Gosain/tuios swatch">',
    );
  });

  test("shot names its own folder", async () => {
    const res = goImport(new Request("https://tuios.dev/shot/mosaic?go-get=1"));
    expect(await res?.text()).toContain(
      '<meta name="go-import" content="tuios.dev/shot git https://github.com/Gaurav-Gosain/tuios shot">',
    );
  });

  test("tml names its own folder", async () => {
    const res = goImport(new Request("https://tuios.dev/tml?go-get=1"));
    expect(await res?.text()).toContain(
      '<meta name="go-import" content="tuios.dev/tml git https://github.com/Gaurav-Gosain/tuios tml">',
    );
  });

  test("acp names its own folder", async () => {
    const res = goImport(new Request("https://tuios.dev/acp?go-get=1"));
    expect(await res?.text()).toContain(
      '<meta name="go-import" content="tuios.dev/acp git https://github.com/Gaurav-Gosain/tuios acp">',
    );
  });

  test("harness names its own folder", async () => {
    const res = goImport(new Request("https://tuios.dev/harness?go-get=1"));
    expect(await res?.text()).toContain(
      '<meta name="go-import" content="tuios.dev/harness git https://github.com/Gaurav-Gosain/tuios harness">',
    );
  });

  test("nitpick names its own folder", async () => {
    const res = goImport(
      new Request("https://tuios.dev/nitpick/cmd/nitpick?go-get=1"),
    );
    expect(await res?.text()).toContain(
      '<meta name="go-import" content="tuios.dev/nitpick git https://github.com/Gaurav-Gosain/tuios nitpick">',
    );
  });

  test("loom, plot and sketch name their own folders", async () => {
    for (const lib of ["loom", "plot", "sketch"]) {
      const res = goImport(new Request(`https://tuios.dev/${lib}?go-get=1`));
      expect(await res?.text()).toContain(
        `<meta name="go-import" content="tuios.dev/${lib} git https://github.com/Gaurav-Gosain/tuios ${lib}">`,
      );
    }
  });

  test("a person is sent to the docs page", () => {
    const res = goImport(new Request("https://tuios.dev/progstatus?x=1"));
    expect(res?.status).toBe(302);
    expect(res?.headers.get("location")).toBe(
      "https://tuios.dev/docs/libraries/progstatus",
    );
  });

  test("other paths and methods pass through", () => {
    expect(goImport(new Request("https://tuios.dev/docs?go-get=1"))).toBe(null);
    expect(
      goImport(new Request("https://tuios.dev/progstatus", { method: "POST" })),
    ).toBe(null);
  });

  test("go-source names the folder for pkg.go.dev", () => {
    expect(goImportMeta("progstatus")).toContain(
      "https://github.com/Gaurav-Gosain/tuios/blob/main/progstatus{/dir}/{file}#L{line}",
    );
  });
});
