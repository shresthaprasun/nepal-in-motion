import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildAccountsSignInUrl,
  buildSharedCookieOptions,
  resolveSafeRedirectUrl
} from "../dist/config.js";

describe("@nepal-in-motion/auth redirect & SSO cookie helpers", () => {
  it("allows Nepal in Motion subdomains and localhost, blocks untrusted external redirects", () => {
    assert.equal(
      resolveSafeRedirectUrl("https://walks.nepalinmotion.com/pashupati"),
      "https://walks.nepalinmotion.com/pashupati"
    );
    assert.equal(
      resolveSafeRedirectUrl("https://invites.nepalinmotion.com/host"),
      "https://invites.nepalinmotion.com/host"
    );
    assert.equal(
      resolveSafeRedirectUrl("https://makes.nepalinmotion.com/"),
      "https://makes.nepalinmotion.com/"
    );
    assert.equal(
      resolveSafeRedirectUrl("http://localhost:5173/pashupati"),
      "http://localhost:5173/pashupati"
    );
    assert.equal(
      resolveSafeRedirectUrl("https://evil.example.com/phish"),
      "https://nepalinmotion.com"
    );
    assert.equal(
      resolveSafeRedirectUrl("//evil.example.com/phish"),
      "https://nepalinmotion.com"
    );
  });

  it("builds cross-subdomain SSO cookie options and sign-in URLs", () => {
    const opts = buildSharedCookieOptions(".nepalinmotion.com");
    assert.equal(opts.domain, ".nepalinmotion.com");
    assert.equal(opts.sameSite, "lax");
    assert.equal(opts.path, "/");

    const url = buildAccountsSignInUrl(
      "https://walks.nepalinmotion.com/pashupati",
      "https://accounts.nepalinmotion.com"
    );
    assert.equal(
      url,
      "https://accounts.nepalinmotion.com/?next=https%3A%2F%2Fwalks.nepalinmotion.com%2Fpashupati"
    );
  });
});
