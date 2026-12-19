"use client";

import { useState } from "react";

export function ToolLogo({ name, logoUrl }: { name: string; logoUrl?: string | null }) {
  const [failed, setFailed] = useState<string>();
  const initials = name.split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();
  const hue = Array.from(name).reduce((n, letter) => n * 7 + letter.charCodeAt(0), 0) % 360;

  return (
    <span className="tool-logo" aria-hidden="true">
      {logoUrl && logoUrl !== failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logoUrl} alt="" width={46} height={46} ref={image => { if (image?.complete && !image.naturalWidth) setFailed(logoUrl); }}
          loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(logoUrl)} />
      ) : (
        <span style={{ backgroundColor: "hsl(" + hue + " 65% 42%)" }}>{initials}</span>
      )}
    </span>
  );
}
