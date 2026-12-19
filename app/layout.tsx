import type { Metadata } from "next";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/instrument-sans";
import "./globals.css";

export const metadata: Metadata = {
  title: "The Collection",
  description: "Find hand-picked apps, utilities and developer tools for the task at hand.",
  icons: {
    icon: "/brand/stack.svg",
    apple: "/apple-touch-icon.png"
  }
};

// Apply the saved preference before the first paint, including on owner pages.
const initialiseTheme = `(() => {
  let theme;
  try { theme = localStorage.getItem("collection.theme"); } catch {}
  const system = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  document.documentElement.dataset.theme = theme === "dark" || theme === "light" ? theme : system;
})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-GB" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: initialiseTheme }} /></head>
      <body>{children}</body>
    </html>
  );
}
