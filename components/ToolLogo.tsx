"use client";

import { useState } from "react";

export function ToolLogo({ name, logoUrl: manual, toolId }: { toolId?: string; name: string; logoUrl?: string | null }) {
  const [failed, setFailed] = useState<string[]>([]);
  const automatic = toolId ? "/api/auto-logo/" + encodeURIComponent(toolId) : null;
  const logoUrl = [manual, automatic].find(url => url && !failed.includes(url));
  function reject(url: string) {
    setFailed(previous => previous.includes(url) ? previous : [...previous, url]);
  }
  const initials = name.split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();
  const hue = Array.from(name).reduce((n, letter) => n * 7 + letter.charCodeAt(0), 0) % 360;

  return (
    <span className="tool-logo" aria-hidden="true">
      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={logoUrl} src={logoUrl} alt="" width={46} height={46} ref={image => { if (image?.complete && !image.naturalWidth) reject(logoUrl); }}
          loading="lazy" referrerPolicy="no-referrer" onError={() => reject(logoUrl)} />
      ) : (
        <span style={{ backgroundColor: "hsl(" + hue + " 65% 42%)" }}>{initials}</span>
      )}
    </span>
  );
}
