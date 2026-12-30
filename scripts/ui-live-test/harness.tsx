// The page scripts/test-ui-live.mjs drives: UiLive demos with a stub gallery.
// ?scenario= picks the layout. window.__setTheme changes the theme.

import { ThemeProvider, useTheme } from "next-themes";
import { useEffect } from "react";
import { createRoot } from "react-dom/client";
import { UiLive } from "../../components/docs/ui-live";

const scenario = new URLSearchParams(location.search).get("scenario") ?? "";
const pages: Record<string, string[]> = {
  slot: ["ok-a", "ok-b"],
  failed: ["fail-a", "ok-b"],
  theme: ["end-a"],
};

function ThemeHook() {
  const { setTheme } = useTheme();
  useEffect(() => {
    (window as unknown as { __setTheme: (t: string) => void }).__setTheme =
      setTheme;
  }, [setTheme]);
  return null;
}

function App() {
  const [a, b] = pages[scenario] ?? [];
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
      <ThemeHook />
      <div style={{ width: 600 }}>
        {a ? <UiLive page={a} title={a} className="demo-a" /> : null}
        <div id="gap" style={{ height: 2000 }} />
        {b ? <UiLive page={b} title={b} className="demo-b" /> : null}
        <div style={{ height: 3000 }} />
      </div>
    </ThemeProvider>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
