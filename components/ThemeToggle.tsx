"use client";

import { Moon, Sun } from "lucide-react";

export function ThemeToggle() {
  function toggle() {
    const root = document.documentElement;
    const theme = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = theme;
    try {
      localStorage.setItem("collection.theme", theme);
    } catch {
      // The current page still changes when browser storage is disabled.
    }
  }

  return (
    <button type="button" className="theme-toggle" onClick={toggle}>
      <span><Moon /><span className="sr-only">Switch to dark mode</span></span>
      <span><Sun /><span className="sr-only">Switch to light mode</span></span>
    </button>
  );
}
