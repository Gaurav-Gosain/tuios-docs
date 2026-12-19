package main

import (
	"bytes"
	"flag"
	"fmt"
	"image"
	"image/draw"
	"image/png"
	"os"

	_ "golang.org/x/image/webp"
	"tuios.dev/shot"
)

// runDress is "libshots dress": it puts a screen that was kept as a picture,
// with no card around it, into the window card of the docs. The picture keeps
// its own pixels: it is not scaled, so it stays as crisp as it was taken. It
// is centred on a whole number of cells of its own ground, and the same
// margin of cells as every other picture goes around it.
func runDress(args []string) error {
	fs := flag.NewFlagSet("dress", flag.ExitOnError)
	in := fs.String("in", "", "the picture, PNG or WebP, at scale 2")
	out := fs.String("out", "", "the PNG to write")
	isLight := fs.Bool("light", false, "draw the light card")
	title := fs.String("title", "tuios", "the title of the card")
	screen := fs.Bool("screen", false, "the picture is a whole screen: add no margin, as libshots frame does")
	regular := fs.String("font", "", "the regular face, a TTF or OTF file")
	bold := fs.String("bold", "", "the bold face of the same family")
	_ = fs.Parse(args)
	if *in == "" || *out == "" || *regular == "" || *bold == "" {
		return fmt.Errorf("usage: libshots dress -in A.webp -out A.png -font REGULAR -bold BOLD [-light] [-screen] [-title T]")
	}
	data, err := os.ReadFile(*in)
	if err != nil {
		return err
	}
	pic, _, err := image.Decode(bytes.NewReader(data))
	if err != nil {
		return fmt.Errorf("%s: %w", *in, err)
	}
	reg, err := os.ReadFile(*regular)
	if err != nil {
		return err
	}
	bld, err := os.ReadFile(*bold)
	if err != nil {
		return err
	}
	f := &shot.Frame{Font: shot.Font{Data: reg}, BoldFont: shot.Font{Data: bld}, Scale: 2, Mode: shot.FrameNone}
	cw, ch, err := cellSize(f)
	if err != nil {
		return err
	}
	b := pic.Bounds()
	cols, rows := (b.Dx()+cw-1)/cw, (b.Dy()+ch-1)/ch
	ground := edgeColor(pic)
	box := image.NewRGBA(image.Rect(0, 0, cols*cw, rows*ch))
	draw.Draw(box, box.Bounds(), image.NewUniform(ground), image.Point{}, draw.Src)
	at := image.Pt((cols*cw-b.Dx())/2, (rows*ch-b.Dy())/2)
	draw.Draw(box, b.Sub(b.Min).Add(at), pic, b.Min, draw.Src)

	t := dark
	if *isLight {
		t = light
	}
	pr, pc := padRows, padCols
	if *screen {
		pr, pc = 0, 0
	}
	g := shot.NewGrid(cols+2*pc, rows+2*pr, t.term.FG, shot.Color(ground))
	g.Images = []shot.Image{{Pixels: box, Col: pc, Row: pr, Cols: cols, Rows: rows}}
	dressWindow(f, t, *title)
	img, err := shot.Render(shot.FormatPNG, g, f)
	if err != nil {
		return err
	}
	return os.WriteFile(*out, img, 0o644)
}

// cellSize is the size of one cell in pixels at the frame's scale, measured
// on a plain render of a known number of cells.
func cellSize(f *shot.Frame) (int, int, error) {
	const n = 10
	probe := *f
	probe.Mode = shot.FrameNone
	b, err := shot.Render(shot.FormatPNG, shot.NewGrid(n, n, shot.Color{A: 255}, shot.Color{A: 255}), &probe)
	if err != nil {
		return 0, 0, err
	}
	cfg, err := png.DecodeConfig(bytes.NewReader(b))
	if err != nil {
		return 0, 0, err
	}
	if cfg.Width%n != 0 || cfg.Height%n != 0 {
		return 0, 0, fmt.Errorf("a plain frame of %d cells is %dx%d pixels, not a whole cell size", n, cfg.Width, cfg.Height)
	}
	return cfg.Width / n, cfg.Height / n, nil
}

// edgeColor is the colour most of the edge pixels of a picture have: the
// ground of the screen it shows.
func edgeColor(pic image.Image) shot.Color {
	b := pic.Bounds()
	count := map[shot.Color]int{}
	add := func(x, y int) {
		r, g, bb, _ := pic.At(x, y).RGBA()
		count[shot.Color{R: uint8(r >> 8), G: uint8(g >> 8), B: uint8(bb >> 8), A: 255}]++
	}
	for x := b.Min.X; x < b.Max.X; x++ {
		add(x, b.Min.Y)
		add(x, b.Max.Y-1)
	}
	for y := b.Min.Y; y < b.Max.Y; y++ {
		add(b.Min.X, y)
		add(b.Max.X-1, y)
	}
	var best shot.Color
	for c, n := range count {
		if n > count[best] {
			best = c
		}
	}
	return best
}
