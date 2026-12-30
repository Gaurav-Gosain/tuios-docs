#!/usr/bin/env bash
# ui-gallery-posters.sh: draw the pictures that the live ui demos show
# before they run, and when they cannot run (components/docs/ui-live.tsx).
#
#   scripts/ui-gallery-posters.sh <tuios checkout>
#
# The gallery of tuios.dev/ui draws every page with -shot. This keeps the
# truecolor frames in the two themes the docs use: mocha on the dark site and
# light on the light site. It writes public/ui-live/PAGE.webp (mocha) and
# PAGE-light.webp, with spaces in page names as dashes. The folder is not under
# /ui, which is the Go import path tuios.dev/ui, and not under public/libs,
# which scripts/gen-library-shots.sh makes again from nothing.
#
# Needs: Go, ImageMagick (magick) and fontconfig (fc-match).
set -euo pipefail

src=${1:?usage: scripts/ui-gallery-posters.sh <tuios checkout>}
root=$(cd "$(dirname "$0")/.." && pwd)
family=${LIBSHOTS_FAMILY:-JetBrainsMono Nerd Font Mono}
regular=${LIBSHOTS_FONT:-$(fc-match -f '%{file}' "$family:style=Regular")}

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

# 91 by 30 cells is the 3:2 frame of the docs column at the size the live
# demo draws its font.
(cd "$src/ui/examples" && GOWORK=off go run ./gallery -shot "$work" -w 91 -h 30 -font "$regular")

out=$root/public/ui-live
rm -rf "$out"
mkdir -p "$out"
n=0
for png in "$work"/*-truecolor.png; do
  base=$(basename "$png" -truecolor.png)
  case $base in
  *-mocha) name=${base%-mocha} suffix= ;;
  *-light) name=${base%-light} suffix=-light ;;
  *) continue ;;
  esac
  magick "$png" -define webp:lossless=true -define webp:method=6 "$out/${name// /-}$suffix.webp"
  n=$((n + 1))
done
echo "ui-gallery-posters: wrote $n files under public/ui-live"
