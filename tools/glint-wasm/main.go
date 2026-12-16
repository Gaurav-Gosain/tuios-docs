//go:build js && wasm

// Command glint-wasm runs tuios.dev/glint in the browser for the glint
// playground (/docs/libraries/glint). lib/glint/worker.js loads it in a Web
// Worker. It sets self.glint with three functions and calls self.onGlintReady.
//
//	glint.classes()                       the CSS name and category of each class
//	glint.langs()                         the language names
//	glint.highlight(text, lang, file, ms) the tokens of each line, as JSON
//
// highlight measures the scan too, unless ms is negative: the time of the
// whole text, scanned again until 20 ms pass, and the time of each line,
// scanned again for up to ms milliseconds in all.
package main

import (
	"strconv"
	"strings"
	"syscall/js"
	"time"
	"unicode/utf8"

	"tuios.dev/glint"
)

// maxText is the longest text the playground highlights.
const maxText = 512 << 10

// result is written as JSON by hand: encoding/json doubles the wasm.
type result struct {
	lang    string
	lines   [][]int
	ns      []float64 // the time of each line in nanoseconds, 0 for none
	totalNS float64   // the time to scan the whole text once
	err     string
}

func (r *result) json() string {
	var b strings.Builder
	b.WriteString(`{"lang":`)
	b.WriteString(strconv.Quote(r.lang))
	b.WriteString(`,"error":`)
	b.WriteString(strconv.Quote(r.err))
	b.WriteString(`,"totalNs":`)
	b.WriteString(strconv.FormatFloat(r.totalNS, 'f', 1, 64))
	b.WriteString(`,"lines":[`)
	for i, l := range r.lines {
		if i > 0 {
			b.WriteByte(',')
		}
		b.WriteByte('[')
		for j, v := range l {
			if j > 0 {
				b.WriteByte(',')
			}
			b.WriteString(strconv.Itoa(v))
		}
		b.WriteByte(']')
	}
	b.WriteString(`],"ns":[`)
	for i, v := range r.ns {
		if i > 0 {
			b.WriteByte(',')
		}
		b.WriteString(strconv.FormatFloat(v, 'f', 1, 64))
	}
	b.WriteString("]}")
	return b.String()
}

func quoteList(items []string) string {
	var b strings.Builder
	b.WriteByte('[')
	for i, s := range items {
		if i > 0 {
			b.WriteByte(',')
		}
		b.WriteString(strconv.Quote(s))
	}
	b.WriteByte(']')
	return b.String()
}

func main() {
	api := map[string]any{
		"classes":   js.FuncOf(classes),
		"langs":     js.FuncOf(langs),
		"highlight": js.FuncOf(highlight),
	}
	js.Global().Set("glint", js.ValueOf(api))
	if ready := js.Global().Get("onGlintReady"); ready.Type() == js.TypeFunction {
		ready.Invoke()
	}
	select {}
}

func classes(js.Value, []js.Value) any {
	// A flat list: the name, then the category, of each class in order.
	var out []string
	for c := glint.Class(0); ; c++ {
		name := c.CSS()
		if c > 0 && name == "" {
			break
		}
		out = append(out, name, c.Category().CSS())
	}
	return quoteList(out)
}

func langs(js.Value, []js.Value) any {
	var out []string
	for l := range glint.Langs() {
		out = append(out, l.Name())
	}
	return quoteList(out)
}

func highlight(_ js.Value, args []js.Value) any {
	text, name, file := args[0].String(), args[1].String(), args[2].String()
	budget := time.Duration(args[3].Float() * float64(time.Millisecond))
	var r result
	if len(text) > maxText {
		r.err = "too-long"
		return r.json()
	}
	lines := strings.Split(text, "\n")
	var lang glint.Lang
	if name == "" {
		lang = glint.Detect(file, lines[0])
	} else {
		lang = glint.ByName(name)
	}
	r.lang = lang.Name()

	starts := make([]glint.State, len(lines))
	var st glint.State
	toks := make([]glint.Token, 0, 64)
	r.lines = make([][]int, len(lines))
	for i, line := range lines {
		starts[i] = st
		st, toks = lang.Line(st, line, toks[:0])
		r.lines[i] = encode(line, toks)
	}

	if budget < 0 {
		return r.json()
	}
	r.totalNS = timeAll(lang, lines, toks)
	r.ns = make([]float64, len(lines))
	if budget > 0 {
		per := budget / time.Duration(len(lines))
		per = max(per, 200*time.Microsecond)
		end := time.Now().Add(budget)
		for i, line := range lines {
			if time.Now().After(end) {
				break
			}
			r.ns[i] = timeLine(lang, starts[i], line, toks, per)
		}
	}
	return r.json()
}

// encode gives the tokens of a line as end, class pairs. The ends count
// UTF-16 code units, as JavaScript strings do.
func encode(line string, toks []glint.Token) []int {
	out := make([]int, 0, 2*len(toks))
	b, u := 0, 0
	for _, t := range toks {
		for b < t.End() && b < len(line) {
			r, n := utf8.DecodeRuneInString(line[b:])
			b += n
			u++
			if r > 0xFFFF {
				u++
			}
		}
		out = append(out, u, int(t.Class()))
	}
	return out
}

// timeAll scans the whole text again until 20 ms pass, and returns the time
// of one scan.
func timeAll(lang glint.Lang, lines []string, toks []glint.Token) float64 {
	n := 0
	t0 := time.Now()
	for {
		var st glint.State
		for _, line := range lines {
			st, toks = lang.Line(st, line, toks[:0])
		}
		n++
		if d := time.Since(t0); d >= 20*time.Millisecond || n >= 1<<20 {
			return float64(d.Nanoseconds()) / float64(n)
		}
	}
}

// timeLine scans one line again for about d and returns the time of one scan.
func timeLine(lang glint.Lang, st glint.State, line string, toks []glint.Token, d time.Duration) float64 {
	n := 0
	t0 := time.Now()
	for {
		for range 32 {
			_, toks = lang.Line(st, line, toks[:0])
		}
		n += 32
		if e := time.Since(t0); e >= d {
			return float64(e.Nanoseconds()) / float64(n)
		}
	}
}
