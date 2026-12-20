import { isIP } from "node:net";

export function iconSource(address: string) {
  if (!URL.canParse(address)) return null;
  const { protocol, hostname, pathname, username, password } = new URL(address);
  if (!["http:", "https:"].includes(protocol) || username || password ||
      !hostname.includes(".") || isIP(hostname) || hostname.includes(":") ||
      /\.(local|internal|localhost|test|invalid|example)\.?$/.test(hostname)) return null;

  if (hostname === "github.com" || hostname === "www.github.com") {
    const owner = pathname.split("/")[1];
    if (owner) return /^[a-z\d-]{1,39}$/i.test(owner)
      ? "https://avatars.githubusercontent.com/" + owner + "?s=128" : null;
  }
  return "https://www.google.com/s2/favicons?domain=" + encodeURIComponent(hostname) + "&sz=128";
}

export function iconSources(address: string) {
  const source = iconSource(address);
  if (!source) return [];
  // The supplied product artwork is sharper than Davit’s 32px favicon.
  if (["davit.app", "www.davit.app"].includes(new URL(address).hostname)) {
    return ["https://davit.app/img/icon-256.png?v=2", source];
  }
  return [source];
}

export function manualLogo(upload: string | null, url: string, previous?: string | null, removeUpload = false) {
  if (upload || url) return upload || url;
  return !removeUpload && previous?.startsWith("/uploads/") ? previous : null;
}
