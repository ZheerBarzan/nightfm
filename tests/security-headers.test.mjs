import assert from "node:assert/strict";
import { AsyncLocalStorage } from "node:async_hooks";
import { it } from "node:test";
import nextConfig from "../next.config.ts";

// Next normally installs this global before loading its routing helpers.
globalThis.AsyncLocalStorage ??= AsyncLocalStorage;
const { unstable_getResponseFromNextConfig } = await import("next/experimental/testing/server.js");

for (const path of ["/", "/nightfm/tracks/song.mp3"]) {
  it(`limits playback to local media and prevents framing on ${path}`, async () => {
    const { headers } = await unstable_getResponseFromNextConfig({
      url: `https://nightfm.test${path}`,
      nextConfig,
    });
    const policy = headers.get("content-security-policy");
    assert.ok(policy);
    const directives = policy.split(";").map((value) => value.trim());
    assert.ok(directives.includes("media-src 'self' blob:"));
    assert.ok(directives.includes("frame-ancestors 'none'"));
    assert.ok(directives.includes("base-uri 'none'"));
    assert.ok(directives.includes("object-src 'none'"));
    if (process.env.NODE_ENV !== "development") {
      assert.ok(directives.includes("connect-src 'self'"));
      assert.doesNotMatch(policy, /'unsafe-eval'/);
    }
    assert.equal(headers.get("x-content-type-options"), "nosniff");
    assert.equal(headers.get("referrer-policy"), "no-referrer");
  });
}
