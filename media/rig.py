#!/usr/bin/env python3
"""Run one docs media scene against a real tuios and record it.

Usage: rig.py SCENE_DIR BUILD_DIR [--theme ID]

A scene is a folder under media/scenes/ with:

  scene.json   {"cols", "rows", "shots": [names], "clip": bool, "tail": s}
  setup.tape   optional. Played first. It is not part of a clip.
  scene.tape   played second. A clip covers this tape and "tail" seconds.
               "steps" in scene.json replaces it with a list of tape names
               and pastes, {"paste": TEXT} or {"paste_file": PATH in the
               work folder}, which the rig writes to the client as the
               terminal would, and {"keys": TEXT}, written as typed keys,
               for a prompt that answers only the person's keys.
               A shot scene ends its tape with `Action screenshot_screen`,
               once per name in "shots".
  setup.sh     optional. Runs before tuios starts, in the scene's work
               folder, with the scene's environment. Use it for fixtures.
  config.toml  optional. Appended to media/base.toml.
  fixtures/    optional. Copied to the work folder, ~/project.

  "first_run": true lets tuios create its initial config before the rig
  loads the capture settings. This keeps the three welcome choices visible.

  scene.json may also say "short_home": true, to keep paths of yours off
  the screen. See below.

  scene.json may also say "host": "kitty", to answer tuios's graphics probe
  as a kitty terminal does. See KITTY_RESPONDERS.

  scene.json may also say "client": "web", for a screen of tuios-web. The
  rig then starts tuios-web (TUIOS_WEB_BIN, else the one on PATH) on a
  loopback port in place of `tuios new`, and opens the page in headless
  Chromium (media/web-client.mjs) at "viewport": [width, height] CSS
  pixels. The browser is the client the tapes play in. A step
  {"page": "shot"} saves the page as the next name in "shots", and
  {"page": "click SELECTOR"} clicks an element of the page.

What it does:

  1. Builds a throwaway HOME and XDG tree under BUILD_DIR/env, and a short
     XDG_RUNTIME_DIR under /tmp, so the daemon it starts can never be yours.
  2. Starts `tuios new -s demo` in a PTY of cols x rows. That starts a daemon
     in the throwaway runtime folder and attaches a client to it.
  3. Plays setup.tape, then scene.tape, with `tuios tape exec`, which the
     attached client plays.
  4. Writes BUILD_DIR/session.cast (asciicast v2, the client's output with
     times) and BUILD_DIR/marks.json (when scene.tape started and ended).
  5. Moves each screenshot the tape took to BUILD_DIR/<name>.png.
  6. Stops the daemon with kill-server and removes the runtime folder.

The PTY answers the queries a Bubble Tea program sends at start, so tuios
sees a capable truecolor terminal and does not wait on silence.
"""

import codecs
import fcntl
import glob
import json
import os
import pty
import re
import select
import shutil
import signal
import socket as net
import struct
import subprocess
import sys
import tempfile
import termios
import time
import tomllib

HERE = os.path.dirname(os.path.abspath(__file__))

# A Go time layout made only of 0, 7, 8, 9 and colons formats to itself, so
# the dock clock reads the same in every take.
PINNED_CLOCK = "09:00:00"

# The host terminal's colours, which tuios asks for at start. A tuios theme
# recolours ANSI 0 to 15, but a cell with the default colours shows the host's,
# so a light scene needs a light host. render.mjs draws with the same table.
PALETTES = json.load(open(os.path.join(HERE, "palettes.json")))
PALETTE = {"fg": "#cdd6f4", "bg": "#1e1e2e"}


def rgb(hexcolor):
    h = hexcolor.lstrip("#")
    return "rgb:" + "/".join(h[i : i + 2] * 2 for i in (0, 2, 4))


# The cell of the screenshot raster, in pixels: the advance and line height of
# the font at the size internal/shot draws a scale 2 shot in (14 px times 2).
# The PTY reports this cell as the host terminal's (TIOCGWINSZ, XTWINOPS 14
# and 16). tuios shapes a screenshot's cell to the host's, and a host that
# reports nothing gets a 10 by 20 guess. That guess is wider than any
# monospace font, so every shot came out with wide, short cells. With the
# font's own cell reported, the shot keeps the font's true shape.
SHOT_FONT_PX = 28


def font_cell(path, px):
    from fontTools.ttLib import TTFont

    f = TTFont(path, lazy=True)
    upm = f["head"].unitsPerEm
    hhea = f["hhea"]
    adv = f["hmtx"][f.getBestCmap()[ord("M")]][0]
    height = hhea.ascent - hhea.descent + hhea.lineGap
    return round(adv * px / upm), round(height * px / upm)


CELL = font_cell(
    os.environ.get("DOCS_MEDIA_FONT") or "/usr/share/fonts/TTF/JetBrainsMonoNerdFontMono-Regular.ttf",
    SHOT_FONT_PX,
)

# With "host": "kitty" in scene.json, the PTY also answers as a kitty graphics
# terminal does, the way the e2e suite's fake host does: an OK for the
# direct-transmission probe (i=1). The file probe (i=2) and the animation
# probe get no answer, so tuios sends images inline and claims no animation.
# XTVERSION names kitty in place of xterm.js, because tuios turns graphics off
# for xterm.js, which keeps images in its cells. tuios then draws its own
# pictures, such as the reply editor's image previews, with kitty graphics,
# and a screenshot holds them. tuios draws such a picture at the host's cell
# size, which is CELL, the screenshot's own cell, so the picture lands pixel
# for pixel.
KITTY_RESPONDERS = [
    (re.compile(rb"\x1b\[>0?q"), lambda m: b"\x1bP>|kitty(0.42.0)\x1b\\"),
    (re.compile(rb"\x1b_Gi=1,a=q[^\x1b]*\x1b\\"), lambda m: b"\x1b_Gi=1;OK\x1b\\"),
]
GEOMETRY = {"cols": 0, "rows": 0}

RESPONDERS = [
    (re.compile(rb"\x1b\[0?c"), lambda m: b"\x1b[?62;22c"),
    (re.compile(rb"\x1b\[>0?q"), lambda m: b"\x1bP>|xterm.js(docs)\x1b\\"),
    (re.compile(rb"\x1b\]10;\?(\x07|\x1b\\)"), lambda m: f"\x1b]10;{rgb(PALETTE['fg'])}\x1b\\".encode()),
    (re.compile(rb"\x1b\]11;\?(\x07|\x1b\\)"), lambda m: f"\x1b]11;{rgb(PALETTE['bg'])}\x1b\\".encode()),
    (re.compile(rb"\x1b\[14t"), lambda m: f"\x1b[4;{GEOMETRY['rows'] * CELL[1]};{GEOMETRY['cols'] * CELL[0]}t".encode()),
    (re.compile(rb"\x1b\[16t"), lambda m: f"\x1b[6;{CELL[1]};{CELL[0]}t".encode()),
]


def capture_format(scene):
    """The format tuios writes each screenshot of a scene in.

    "format" in scene.json wins: png, or html and svg for a page that lays
    out the cells itself. A shot scene with no format is captured as ANSI:
    scripts/docs-media.sh draws it in the window card of the docs with
    tools/libshots (libshots frame). "frame": "plain" or "none" keeps a PNG.
    """
    if "format" in scene:
        return scene["format"]
    if scene.get("client") == "web":
        return "png"
    if scene.get("kind") == "shot" and scene.get("frame", "window") == "window":
        return "ansi"
    return "png"


def merge(into, other):
    """Merge the TOML tables of other into into, other winning."""
    for k, v in other.items():
        if isinstance(v, dict) and isinstance(into.get(k), dict):
            merge(into[k], v)
        else:
            into[k] = v
    return into


def to_toml(table, prefix=""):
    """Write a parsed config back as TOML: keys first, then sub-tables."""
    def value(v):
        if isinstance(v, bool):
            return "true" if v else "false"
        if isinstance(v, (int, float)):
            return str(v)
        if isinstance(v, list):
            return "[" + ", ".join(value(x) for x in v) + "]"
        return json.dumps(v)
    out = [f"{k} = {value(v)}" for k, v in table.items() if not isinstance(v, dict)]
    for k, v in table.items():
        if isinstance(v, dict):
            name = f"{prefix}.{k}" if prefix else k
            out.append(f"\n[{name}]")
            out.append(to_toml(v, name))
    return "\n".join(x for x in out if x != "") + "\n"


def own_sockets():
    paths = {os.path.join("/tmp", f"tuios-{os.getuid()}", "tuios.sock")}
    if os.environ.get("XDG_RUNTIME_DIR"):
        paths.add(os.path.join(os.environ["XDG_RUNTIME_DIR"], "tuios", "tuios.sock"))
    return {os.path.realpath(p) for p in paths}


def main():
    args = sys.argv[1:]
    theme = None
    if "--theme" in args:
        i = args.index("--theme")
        theme = args[i + 1]
        del args[i : i + 2]
    scene_dir, build = os.path.abspath(args[0]), os.path.abspath(args[1])
    host = PALETTES[theme or "catppuccin_mocha"]
    PALETTE.update(fg=host["foreground"], bg=host["background"])
    scene = json.load(open(os.path.join(scene_dir, "scene.json")))
    cols, rows = scene.get("cols", 160), scene.get("rows", 45)
    GEOMETRY.update(cols=cols, rows=rows)
    # The kitty XTVERSION answer replaces the xterm.js one.
    responders = RESPONDERS
    if scene.get("host") == "kitty":
        kitty = {rx.pattern for rx, _ in KITTY_RESPONDERS}
        responders = KITTY_RESPONDERS + [r for r in RESPONDERS if r[0].pattern not in kitty]
    tuios = os.environ.get("TUIOS_BIN") or shutil.which("tuios")
    if not tuios:
        sys.exit("rig: set TUIOS_BIN or put tuios on PATH")
    tuios = os.path.abspath(tuios)
    web = scene.get("client") == "web"
    tuios_web = None
    if web:
        tuios_web = os.environ.get("TUIOS_WEB_BIN") or shutil.which("tuios-web")
        if not tuios_web:
            sys.exit("rig: a web scene needs tuios-web. Set TUIOS_WEB_BIN or put tuios-web on PATH")
        tuios_web = os.path.abspath(tuios_web)

    shutil.rmtree(build, ignore_errors=True)
    env_root = os.path.join(build, "env")
    # "short_home": true runs the take with HOME at RIG_HOME (/home/demo,
    # which scripts/docs-media.sh mounts) and a copy of tuios in
    # ~/.local/bin there. A path on the screen, such as the restore divider
    # or the binary a restart runs, then names no folder of yours.
    short_home = scene.get("short_home", False)
    if short_home:
        env_root = os.environ.get("RIG_HOME")
        if not env_root or not os.path.isdir(env_root) or os.listdir(env_root):
            sys.exit("rig: short_home needs RIG_HOME, an empty folder. Run the scene with scripts/docs-media.sh")
    layout = {
        "HOME": "home",
        "XDG_CONFIG_HOME": "config",
        "XDG_STATE_HOME": "state",
        "XDG_DATA_HOME": "data",
        "XDG_CACHE_HOME": "cache",
        "TMPDIR": "tmp",
    }
    if short_home:
        # HOME is the folder itself, with the usual XDG folders in it.
        layout = {
            "HOME": ".",
            "XDG_CONFIG_HOME": ".config",
            "XDG_STATE_HOME": ".local/state",
            "XDG_DATA_HOME": ".local/share",
            "XDG_CACHE_HOME": ".cache",
            "TMPDIR": ".tmp",
        }
    dirs = {k: os.path.normpath(os.path.join(env_root, v)) for k, v in layout.items()}
    for d in dirs.values():
        os.makedirs(d, mode=0o700, exist_ok=True)
    if short_home:
        local_bin = os.path.join(dirs["HOME"], ".local", "bin")
        os.makedirs(local_bin)
        tuios = shutil.copy2(tuios, os.path.join(local_bin, "tuios"))
        if tuios_web:
            tuios_web = shutil.copy2(tuios_web, os.path.join(local_bin, "tuios-web"))
    runtime = tempfile.mkdtemp(prefix="tdm-", dir="/tmp")
    dirs["XDG_RUNTIME_DIR"] = runtime
    socket = os.path.realpath(os.path.join(runtime, "tuios", "tuios.sock"))
    if socket in own_sockets():
        sys.exit(f"rig: refusing to run: {socket} is your own daemon's socket")

    shots_dir = os.path.join(build, "raw")
    os.makedirs(shots_dir)

    # The config: media/base.toml, the scene's own on top, then what the rig
    # pins. The tables are merged, because TOML refuses a table twice.
    config = tomllib.load(open(os.path.join(HERE, "base.toml"), "rb"))
    own = os.path.join(scene_dir, "config.toml")
    if os.path.exists(own):
        merge(config, tomllib.load(open(own, "rb")))
    merge(config, {
        "screenshot": {
            # "format" in scene.json: png unless the page wants the cells, as
            # html or svg, to lay out itself.
            "directory": shots_dir, "format": capture_format(scene), "copy": False,
            # A window card is drawn by scripts/docs-media.sh from the ANSI
            # capture. "frame": "plain" is tuios's own card, for a scene whose
            # kitty images an ANSI capture cannot hold: the same corners,
            # shadow and wash, with no title bar. "none" is the bare screen, which
            # scripts/docs-media.sh puts in the window card.
            "frame": "plain" if scene.get("frame") == "plain" else "none",
            "padding": 28, "radius": 10, "shadow": True, "background": "auto",
            "preview": False, "scale": 2,
            # scripts/docs-media.sh sets the font. The renderer has one file
            # for every weight, so a shot draws bold in the regular face.
            "font_file": os.environ.get("DOCS_MEDIA_FONT")
            or "/usr/share/fonts/TTF/JetBrainsMonoNerdFontMono-Regular.ttf",
        },
    })
    config.setdefault("dock", {}).setdefault("clock", {}).setdefault("format", PINNED_CLOCK)
    if theme:
        config.setdefault("appearance", {})["theme"] = theme
    config = "# Written by rig.py from media/base.toml and the scene.\n" + to_toml(config)
    os.makedirs(os.path.join(dirs["XDG_CONFIG_HOME"], "tuios"))
    config_path = os.path.join(dirs["XDG_CONFIG_HOME"], "tuios", "config.toml")
    first_run = scene.get("first_run", False)
    if not first_run:
        with open(config_path, "w") as f:
            f.write(config)

    work = os.path.join(dirs["HOME"], "project")
    fixtures = os.path.join(scene_dir, "fixtures")
    if os.path.isdir(fixtures):
        shutil.copytree(fixtures, work, symlinks=True)
    else:
        os.makedirs(work)
    shared_bin = os.path.join(HERE, "bin")
    with open(os.path.join(dirs["HOME"], ".bashrc"), "w") as f:
        f.write(
            scene.get(
                "bashrc",
                "PS1='\\[\\e[35m\\]\\W\\[\\e[0m\\] \\[\\e[34m\\]>\\[\\e[0m\\] '\n"
                "export LS_COLORS='di=34:ln=36:ex=32'\nalias ls='ls --color=auto'\n",
            )
        )
    env = {
        "PATH": os.pathsep.join(
            [os.path.join(work, "bin"), shared_bin, os.path.dirname(tuios), "/usr/bin", "/bin"]
        ),
        "TERM": "xterm-256color",
        # A docs rig: the takes act for the person (tuios TUIOS_RIG). Every take
        # has throwaway XDG folders, which a rig needs.
        "TUIOS_RIG": "1",
        "COLORTERM": "truecolor",
        "LANG": "en_US.UTF-8",
        "SHELL": "/bin/bash",
        "USER": "demo",
        "HOSTNAME": "demo",
        "GIT_AUTHOR_NAME": "Demo",
        "GIT_AUTHOR_EMAIL": "",
        "GIT_COMMITTER_NAME": "Demo",
        "GIT_COMMITTER_EMAIL": "",
        "GIT_CONFIG_GLOBAL": "/dev/null",
        "XDG_CONFIG_DIRS": dirs["XDG_CONFIG_HOME"],
        "XDG_DATA_DIRS": dirs["XDG_DATA_HOME"],
        "TUIOS_NO_SOUND": "1",
        "MEDIA": HERE,
        **dirs,
        **scene.get("env", {}),
    }
    if os.path.exists(os.path.join(scene_dir, "setup.sh")):
        subprocess.run(
            ["/bin/bash", os.path.join(scene_dir, "setup.sh")],
            env=env, cwd=work, check=True, stdin=subprocess.DEVNULL, timeout=120,
        )

    pid = fd = None
    web_proc = browser = None
    if web:
        # tuios-web on a free loopback port, and the browser as its client.
        # A loopback bind needs no TLS. The container has one user, so the
        # take turns off the password.
        with net.socket() as s:
            s.bind(("127.0.0.1", 0))
            port = s.getsockname()[1]
        web_log = open(os.path.join(build, "tuios-web.log"), "w")
        web_proc = subprocess.Popen(
            [tuios_web, "--host", "127.0.0.1", "--port", str(port), "--no-auth"],
            env=env, cwd=work, stdin=subprocess.DEVNULL, stdout=web_log, stderr=subprocess.STDOUT,
        )
        deadline = time.monotonic() + 20
        while True:
            try:
                net.create_connection(("127.0.0.1", port), timeout=1).close()
                break
            except OSError:
                if web_proc.poll() is not None or time.monotonic() > deadline:
                    sys.exit(f"rig: tuios-web did not start. See {web_log.name}")
                time.sleep(0.2)
        width, height = scene.get("viewport", [1280, 800])
        browser = subprocess.Popen(
            ["node", os.path.join(HERE, "web-client.mjs"), f"http://127.0.0.1:{port}/", shots_dir, str(width), str(height)],
            stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True,
        )
        if browser.stdout.readline().strip() != "ready":
            sys.exit("rig: the browser did not open the tuios-web page")
    else:
        pid, fd = pty.fork()
        if pid == 0:
            os.chdir(work)
            os.execve(tuios, [tuios, "new", scene.get("session", "demo")], env)
        fcntl.ioctl(fd, termios.TIOCSWINSZ, struct.pack("HHHH", rows, cols, cols * CELL[0], rows * CELL[1]))
        os.kill(pid, signal.SIGWINCH)

    def page(command):
        """Send one command to the browser of a web scene and wait for it."""
        browser.stdin.write(command + "\n")
        browser.stdin.flush()
        answer = browser.stdout.readline().strip()
        if answer != "ok":
            raise SystemExit(f"rig: page {command} failed: {answer or 'the browser closed'}")

    t0 = time.monotonic()
    events = []
    tail = b""

    def now():
        return time.monotonic() - t0

    def pump(until, proc=None):
        nonlocal tail
        if fd is None:
            # A web scene has no PTY to read: the browser is the client.
            while now() < until:
                if proc is not None and proc.poll() is not None:
                    return
                time.sleep(0.05)
            return
        while now() < until:
            if proc is not None and proc.poll() is not None:
                return
            r, _, _ = select.select([fd], [], [], 0.01)
            if not r:
                continue
            try:
                data = os.read(fd, 65536)
            except OSError:
                return
            if not data:
                return
            events.append([round(now(), 6), data])
            scan = tail + data
            # Answer in the order the queries came. DA1 closes tuios's
            # probe, so an answer written after it is too late.
            answers = [
                (m.start(), reply(m))
                for rx, reply in responders
                for m in rx.finditer(scan)
                if m.end() > len(tail)
            ]
            answers += [
                (m.start(), f"\x1b[{rows};{cols}R".encode())
                for m in re.finditer(rb"\x1b\[6n", scan)
                if m.end() > len(tail)
            ]
            for _, answer in sorted(answers, key=lambda a: a[0]):
                os.write(fd, answer)
            tail = scan[-64:]

    def run_tape(name, limit):
        path = os.path.join(scene_dir, name)
        proc = subprocess.Popen(
            [tuios, "tape", "exec", "--timeout", f"{int(limit)}s", path],
            env=env, cwd=work, stdin=subprocess.DEVNULL,
            stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
        )
        pump(now() + limit + 5, proc)
        out = proc.communicate(timeout=10)[0].decode(errors="replace")
        if proc.returncode != 0:
            raise SystemExit(f"rig: {name} failed:\n{out}")

    status = 0
    try:
        pump(scene.get("boot", 3.0))
        if first_run:
            # A pre-existing config skips the first-run question. Once the
            # client has started, let its config watcher load the scene.
            if not os.path.isfile(config_path):
                raise SystemExit("rig: tuios did not create its first config. Increase boot in scene.json.")
            with open(config_path + ".capture", "w") as f:
                f.write(config)
            os.replace(config_path + ".capture", config_path)
            pump(now() + 1)
        if os.path.exists(os.path.join(scene_dir, "setup.tape")):
            run_tape("setup.tape", 120)
            pump(now() + scene.get("settle", 0.8))
        start = now()
        # "steps" plays tapes and terminal pastes in turn, in place of
        # scene.tape. A tape cannot paste: a paste is the terminal's, so the
        # rig writes it to the client as a bracketed paste, between tapes.
        for step in scene.get("steps", ["scene.tape"]):
            if isinstance(step, str):
                run_tape(step, scene.get("limit", 120))
                continue
            if "page" in step:
                if not web:
                    raise SystemExit('rig: a page step needs "client": "web"')
                page(step["page"])
                pump(now() + step.get("settle", 0.8))
                continue
            if web:
                raise SystemExit("rig: a web scene takes tapes and page steps only")
            if "keys" in step:
                # Keys as the person types them, not a paste: some prompts
                # answer only keys from the terminal, never a tape's.
                os.write(fd, step["keys"].encode())
                pump(now() + step.get("settle", 0.8))
                continue
            if "paste_file" in step:
                text = open(os.path.join(work, step["paste_file"]), encoding="utf-8").read()
            else:
                text = step["paste"]
            os.write(fd, b"\x1b[200~" + text.encode() + b"\x1b[201~")
            pump(now() + step.get("settle", 0.8))
        end = now()
        pump(end + scene.get("tail", 1.0))
        with open(os.path.join(build, "marks.json"), "w") as f:
            json.dump({"start": start, "end": end, "stop": now(), "cols": cols, "rows": rows,
                       "palette": theme or "catppuccin_mocha"}, f)
    except SystemExit as e:
        print(e, file=sys.stderr)
        status = 1
    finally:
        with open(os.path.join(build, "session.cast"), "w") as f:
            f.write(json.dumps({"version": 2, "width": cols, "height": rows}) + "\n")
            # One decoder for the whole stream: a read can end inside a
            # multibyte character, and decoding each read alone turns the two
            # halves into replacement characters.
            dec = codecs.getincrementaldecoder("utf-8")(errors="replace")
            for t, data in events:
                text = dec.decode(data)
                if text:
                    f.write(json.dumps([t, "o", text]) + "\n")
            # A stream cut inside a character leaves its bytes in the
            # decoder. Flush them, as a replacement character.
            text = dec.decode(b"", final=True)
            if text and events:
                f.write(json.dumps([events[-1][0], "o", text]) + "\n")
        if browser is not None:
            try:
                browser.stdin.write("quit\n")
                browser.stdin.flush()
                browser.wait(timeout=20)
            except (OSError, subprocess.TimeoutExpired):
                browser.kill()
        if web_proc is not None:
            web_proc.terminate()
            try:
                web_proc.wait(timeout=10)
            except subprocess.TimeoutExpired:
                web_proc.kill()
        subprocess.run([tuios, "kill-server"], env=env, stdin=subprocess.DEVNULL,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=20)
        if pid is not None:
            try:
                os.kill(pid, signal.SIGTERM)
            except ProcessLookupError:
                pass
            try:
                os.waitpid(pid, 0)
            except ChildProcessError:
                pass
        shutil.rmtree(runtime, ignore_errors=True)
        if short_home:
            shutil.rmtree(env_root, ignore_errors=True)

    # tuios names an ANSI capture .ans.
    ext = {"ansi": "ans"}.get(capture_format(scene), capture_format(scene))
    taken = sorted(glob.glob(os.path.join(shots_dir, f"*.{ext}")), key=os.path.getmtime)
    names = scene.get("shots", [])
    if len(taken) != len(names):
        print(f"rig: the tape took {len(taken)} screenshots and scene.json names {len(names)}", file=sys.stderr)
        status = 1
    for name, path in zip(names, taken):
        shutil.move(path, os.path.join(build, f"{name}.{ext}"))
    sys.exit(status)


if __name__ == "__main__":
    main()
