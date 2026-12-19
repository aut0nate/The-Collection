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

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-GB" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
