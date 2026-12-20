import { test } from "node:test";
import assert from "node:assert/strict";
import { pageText, platformEvidence, productSource, publicAddress, sourceConnection, SourceError } from "../lib/product-source";

test("source requests refuse private, reserved and mapped addresses and unsafe URLs", async () => {
  for (const address of ["127.0.0.1", "10.1.2.3", "169.254.169.254", "192.168.0.2", "::1", "fc00::5", "::ffff:127.0.0.1"])
    assert.equal(publicAddress(address), false);
  assert.ok(publicAddress("1.1.1.1"));
  assert.ok(publicAddress("2606:4700:4700::1111"));
  for (const url of ["https://127.0.0.1", "http://example.org", "https://example.org:8000", "https://user@example.org"])
    await assert.rejects(productSource(url), SourceError);
});

test("Davit runs on macOS, not on the guest system or in the demo browser", () => {
  const text = pageText('<meta property="og:description" content="Native macOS app for Apple &amp; Linux containers."><script>Download for Android.</script><p>Run Linux containers. Visit the sample in your browser.</p>');
  assert.match(text, /Apple & Linux/);
  assert.doesNotMatch(text, /Android/);
  assert.deepEqual(Object.keys(platformEvidence(text)), ["MACOS"]);
});

test("separate explicit support from roadmap, subsystem and ambiguous wording", () => {
  assert.deepEqual(Object.keys(platformEvidence("Available for macOS, Windows, iOS, Android. Linux app coming soon.")), ["MACOS", "WINDOWS", "IOS", "ANDROID"]);
  assert.deepEqual(platformEvidence("Install Windows Subsystem for Linux. View a website. No Android app."), {});
  assert.deepEqual(Object.keys(platformEvidence("A web app for editing diagrams.")), ["WEB"]);
});

test("connect only to a public numeric address and preserve the TLS identity", async () => {
  const url = new URL("https://example.org/tool?private=value#fragment");
  const good = { address: "1.1.1.1", family: 4 };
  const resolve = async () => [good];
  const options = await sourceConnection(url, resolve);
  assert.equal(options.hostname, good.address);
  assert.equal(options.servername, url.hostname);
  assert.equal(options.headers.Host, url.hostname);
  assert.equal(options.path, "/tool");
  assert.equal(options.port, 443);
  const mixed = async () => [good, { address: "::1", family: 6 }];
  await assert.rejects(sourceConnection(url, mixed), SourceError);
  for (const target of ["https://1.1.1.1/", "https://[::1]/", "//127.0.0.1/", "https://example.org//other"]) {
    await assert.rejects(sourceConnection(new URL(target, url)), SourceError);
  }
});
