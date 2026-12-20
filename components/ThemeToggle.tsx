"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

type Theme = "light" | "dark";

export function ThemeToggle() {
  const [selected, setSelected] = useState<Theme>();

  useEffect(() => {
    setSelected(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
  }, []);

  function choose(theme: Theme) {
    document.documentElement.dataset.theme = theme;
    setSelected(theme);
    try {
      localStorage.setItem("collection.theme", theme);
    } catch {
      // The current page still changes when browser storage is disabled.
    }
  }

  return (
    <div className="theme-toggle" role="group" aria-label="Appearance">
      <button type="button" aria-label="Light Mode" title="Light Mode"
        aria-pressed={selected === "light"} onClick={() => choose("light")}>
        <Sun aria-hidden="true" />
      </button>
      <button type="button" aria-label="Dark Mode" title="Dark Mode"
        aria-pressed={selected === "dark"} onClick={() => choose("dark")}>
        <Moon aria-hidden="true" />
      </button>
    </div>
  );
}
