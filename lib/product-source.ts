import { isIP } from "node:net";
import { lookup } from "node:dns/promises";
import { get } from "node:https";
import { Parser } from "htmlparser2";
import ipaddr from "ipaddr.js";
import { type Platform } from "./platforms";

export class SourceError extends Error {}

export function publicAddress(address: string) {
  const ip = ipaddr.parse(address);
  return ip.range() === "unicast" && (ip.kind() === "ipv4" || ip.match(ipaddr.parse("2000::"), 3));
}

export async function sourceConnection(url: URL, resolve: (name: string) => Promise<{ address: string; family: number }[]> =
  name => lookup(name, { all: true })) {
  if (url.protocol !== "https:" || url.port || url.username || url.password ||
      !url.hostname.includes(".") || isIP(url.hostname) || url.hostname.includes(":") ||
      url.pathname.startsWith("//")) throw new SourceError();
  const addresses = await resolve(url.hostname);
  if (!addresses.length || addresses.some(a => !publicAddress(a.address))) throw new SourceError();
  const host = addresses.find(a => a.family === 4) || addresses[0];
  // Only the validated numeric address controls the socket. Keep TLS verification
  // and HTTP virtual hosting bound to the requested domain.
  return {
    hostname: host.address, family: host.family, port: 443,
    servername: url.hostname, path: url.pathname,
    headers: { Host: url.hostname, "User-Agent": "Collection-Metadata/1.0", "Accept-Encoding": "identity" }
  };
}

async function readPublic(url: URL, signal: AbortSignal, redirects = 0): Promise<string> {
  if (redirects > 2) throw new SourceError();
  const connection = await sourceConnection(url);
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const request = get({ ...connection, agent: false, signal }, response => {
      response.on("error", reject);
      const location = response.headers.location;
      if (location && [301,302,303,307,308].includes(response.statusCode || 0)) {
        response.destroy();
        try { resolve(readPublic(new URL(location, url), signal, redirects + 1)); }
        catch { reject(new SourceError()); }
        return;
      }
      if (response.statusCode !== 200 || !/^(text\/(html|plain)|application\/json)\b/i.test(response.headers["content-type"] || "")) {
        reject(new SourceError());
        response.destroy();
        return;
      }
      let body = "";
      response.setEncoding("utf8");
      response.on("data", chunk => {
        body += chunk;
        if (body.length >= 256000) {
          resolve(body.slice(0, 256000));
          response.destroy();
        }
      });
      response.on("end", () => resolve(body));
    });
    request.on("error", reject);
  });
}

export function pageText(html: string) {
  const meta = new Set<string>();
  const text: string[] = [];
  const hidden = ["script", "style", "svg", "template", "noscript"];
  let depth = 0;
  new Parser({
    onopentag(name, attrs) {
      if (hidden.includes(name)) depth++;
      if (!depth && name === "meta" && /^(?:og:title|og:description|description)$/i.test(attrs.property || attrs.name) && attrs.content)
        meta.add(attrs.content);
    },
    onclosetag(name) { if (hidden.includes(name)) depth--; },
    ontext(value) { if (!depth) text.push(value); }
  }).end(html);
  return [...meta, text.join(" ")].join(". ").replace(/\.\.+/g, ".").replace(/\s+/g, " ").trim();
}

export async function productSource(url: string) {
  const target = new URL(url);
  target.search = "";
  target.hash = "";
  const signal = AbortSignal.timeout(8500);
  async function load() {
    if (target.hostname === "github.com" && target.pathname !== "/") {
      const repo = target.pathname.match(/^\/([\w.-]+\/[\w.-]+)(?:\/|$)/)?.[1];
      if (!repo) throw new SourceError();
      const [info, readme] = await Promise.all([
        readPublic(new URL("https://api.github.com/repos/" + repo), signal).catch(() => ""),
        readPublic(new URL("https://raw.githubusercontent.com/" + repo + "/HEAD/README.md"), signal).catch(() => "")
      ]);
      return [repo, info && JSON.parse(info).description, readme.replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")].join(" ");
    }
    return pageText(await readPublic(target, signal));
  }
  try {
    const text = await Promise.race([load(), new Promise<never>((_, reject) =>
      signal.addEventListener("abort", () => reject(new SourceError()), { once: true }))]);
    return text.replace(/https?:\/\/\S+/g, "").replace(/\s+/g, " ").trim().slice(0, 5000);
  } catch { throw new SourceError(); }
}

const names: Record<Platform, string> = {
  MACOS: "macOS|Mac|OS X", LINUX: "Linux", WINDOWS: "Windows",
  IOS: "iOS|iPhone|iPadOS", ANDROID: "Android", WEB: "web app(?:lication)?|browser-based (?:app|tool|editor)|works in (?:your|the) browser"
};

export function platformEvidence(source: string) {
  const evidence: Partial<Record<Platform, string>> = {};
  for (const sentence of source.split(/(?<=[.!?])\s+|[;\n]/)) {
    if (sentence.length > 280 || /\b(no|not|without|except|unsupported|soon|planned|guest|subsystem for|unavailable|coming|from|remote)\b/i.test(sentence)) continue;
    for (const platform of Object.keys(names) as Platform[]) {
      const name = "(?:" + names[platform] + ")\\b";
      const pattern = platform === "WEB" ? "\\b" + name :
        "\\b(?:(?:for|available on|runs on|supports|requires|running|native|download)\\s+(?:(?:macOS|Mac|Linux|Windows|iOS|Android)[, /&]+(?:and |or )?)*" + name +
        "|" + name + "\\s+(?:app|client|desktop|download|installer|version)\\b)";
      if (new RegExp(pattern, "i").test(sentence) &&
          !new RegExp("\\b" + name + "[- ](?:containers?|images?|servers?|hosts?|VMs?|subsystem|virtual machines?)\\b", "i").test(sentence))
        evidence[platform] ||= sentence.trim();
    }
  }
  return evidence;
}
