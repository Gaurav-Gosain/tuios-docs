/** The starting texts of the glint playground. file picks the language. */
export type GlintExample = {
  id: string;
  title: string;
  file: string;
  text: string;
};

export const EXAMPLES: GlintExample[] = [
  {
    id: "go",
    title: "Go",
    file: "retry.go",
    text: `package store

import (
	"context"
	"fmt"
	"time"
)

// backoff is the wait before attempt n, at most maxWait.
func backoff(n int) time.Duration {
	d := 100 * time.Millisecond << n
	return min(d+jitter(d), maxWait)
}

func Retry(ctx context.Context, f func() error) error {
	var err error
	for n := range 5 {
		if err = f(); err == nil {
			return nil
		}
		select {
		case <-ctx.Done():
			return ctx.Err()
		case <-time.After(backoff(n)):
		}
	}
	return fmt.Errorf("after 5 tries: %w", err)
}
`,
  },
  {
    id: "tsx",
    title: "TypeScript with JSX",
    file: "Badge.tsx",
    text: `import { useState } from "react";

type Props = { label: string; count?: number };

/** A pill that counts the agents that wait. */
export function Badge({ label, count = 0 }: Props) {
  const [open, setOpen] = useState(false);
  const text = \`\${label}: \${count > 99 ? "99+" : count}\`;
  return (
    <button className="badge" onClick={() => setOpen(!open)}>
      {/* the count stays readable at 1x */}
      <span aria-live="polite">{text}</span>
    </button>
  );
}
`,
  },
  {
    id: "python",
    title: "Python",
    file: "report.py",
    text: `#!/usr/bin/env python3
"""Print the slowest commands of a pane."""
import json
import subprocess


def marks(pane: str) -> list[dict]:
    out = subprocess.run(
        ["tuios", "time-marks", "-w", pane, "--json"],
        capture_output=True, check=True,
    )
    return json.loads(out.stdout)["marks"]


if __name__ == "__main__":
    for m in sorted(marks("build"), key=lambda m: m["at"])[-3:]:
        print(f"{m['type']:>2} row {m['row']}")
`,
  },
  {
    id: "rust",
    title: "Rust",
    file: "lib.rs",
    text: `use std::collections::HashMap;

/// Counts each word of a text.
pub fn count(text: &str) -> HashMap<&str, usize> {
    let mut seen = HashMap::new();
    for word in text.split_whitespace() {
        *seen.entry(word).or_insert(0) += 1;
    }
    seen
}

#[cfg(test)]
mod tests {
    #[test]
    fn counts() {
        let c = super::count(r#"a "b" a"#);
        assert_eq!(c["a"], 2);
    }
}
`,
  },
  {
    id: "markdown",
    title: "Markdown with code",
    file: "NOTES.md",
    text: `# Release notes

The **review** view now *highlights* diffs with glint.

- Each line scans from a small state.
- A [fenced block](#code) uses the scanner of its language:

\`\`\`go
func main() {
\tfmt.Println("hello")
}
\`\`\`

> Run \`tuios time-marks\` to see when each command ran.
`,
  },
  {
    id: "html",
    title: "HTML with script and style",
    file: "index.html",
    text: `<!doctype html>
<html lang="en">
<head>
  <style>
    .pane { border: 1px solid #45475a; }
  </style>
</head>
<body>
  <div class="pane" data-id="42">Loading</div>
  <script>
    const pane = document.querySelector(".pane");
    setTimeout(() => (pane.textContent = "Ready"), 300);
  </script>
</body>
</html>
`,
  },
  {
    id: "bash",
    title: "Shell",
    file: "deploy.sh",
    text: `#!/usr/bin/env bash
set -euo pipefail

host=\${1:-staging}
if ! grep -qF "[hosts.$host]" ~/.config/tuios/config.toml; then
  echo "deploy: $host is not in hosts.toml" >&2
  exit 1
fi

cat <<EOF
Deploying to $host at $(date +%H:%M)
EOF
ssh "$host" make deploy
`,
  },
];
