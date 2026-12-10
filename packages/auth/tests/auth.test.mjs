import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildAccountsSignInUrl,
  buildSharedCookieOptions,
  resolveSafeRedirectUrl
} from "../dist/config.js";

describe("@nepal-invites/auth redirect & SSO cookie helpers", () => {
  it("allows Nepal Invites subdomains and localhost, blocks untrusted external redirects", () => {
    assert.equal(
      resolveSafeRedirectUrl("https://walk.nepalinvites.com/pashupati"),
      "https://walk.nepalinvites.com/pashupati"
    );
    assert.equal(
      resolveSafeRedirectUrl("https://nepalinvites.com/host"),
      "https://nepalinvites.com/host"
    );
    assert.equal(
      resolveSafeRedirectUrl("http://localhost:5173/pashupati"),
      "http://localhost:5173/pashupati"
    );
    assert.equal(
      resolveSafeRedirectUrl("https://evil.example.com/phish"),
      "https://www.nepalinvites.com"
    );
    assert.equal(
      resolveSafeRedirectUrl("//evil.example.com/phish"),
      "https://www.nepalinvites.com"
    );
  });

  it("builds cross-subdomain SSO cookie options and sign-in URLs", () => {
    const opts = buildSharedCookieOptions(".nepalinvites.com");
    assert.equal(opts.domain, ".nepalinvites.com");
    assert.equal(opts.sameSite, "lax");
    assert.equal(opts.path, "/");

    const url = buildAccountsSignInUrl(
      "https://walk.nepalinvites.com/pashupati",
      "https://accounts.nepalinvites.com"
    );
    assert.equal(
      url,
      "https://accounts.nepalinvites.com/?next=https%3A%2F%2Fwalk.nepalinvites.com%2Fpashupati"
    );
  });
});
