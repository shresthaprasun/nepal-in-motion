import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildAccountsSignInUrl,
  buildSharedCookieOptions,
  normalizeCookieDomain,
  resolveSafeRedirectUrl
} from "../dist/config.js";

describe("@nepal-in-motion/auth redirect & SSO cookie helpers", () => {
  it("allows Nepal in Motion subdomains and localhost, blocks untrusted external redirects", () => {
    assert.equal(
      resolveSafeRedirectUrl("https://walks.nepalinmotion.com/pashupati"),
      "https://walks.nepalinmotion.com/pashupati"
    );
    assert.equal(
      resolveSafeRedirectUrl("https://www.walk.nepalinmotion.com/pashupati"),
      "https://www.walk.nepalinmotion.com/pashupati"
    );
    assert.equal(
      resolveSafeRedirectUrl("https://account.nepalinmotion.com/"),
      "https://account.nepalinmotion.com/"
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
      resolveSafeRedirectUrl("https://nepalinmotion.com.evil.com/phish"),
      "https://nepalinmotion.com"
    );
    assert.equal(
      resolveSafeRedirectUrl("//evil.example.com/phish"),
      "https://nepalinmotion.com"
    );
  });

  it("normalizes cookie domains and builds cross-subdomain SSO options & sign-in URLs", () => {
    assert.equal(
      normalizeCookieDomain("https://www.nepalinmotion.com/"),
      ".nepalinmotion.com"
    );
    assert.equal(
      normalizeCookieDomain(".nepalinmotion.com"),
      ".nepalinmotion.com"
    );
    assert.equal(normalizeCookieDomain("http://localhost:5175"), undefined);

    const opts = buildSharedCookieOptions("https://www.nepalinmotion.com/");
    assert.equal(opts.domain, ".nepalinmotion.com");
    assert.equal(opts.sameSite, "lax");
    assert.equal(opts.path, "/");

    const url = buildAccountsSignInUrl(
      "https://walks.nepalinmotion.com/pashupati",
      "https://www.account.nepalinmotion.com/"
    );
    assert.equal(
      url,
      "https://www.account.nepalinmotion.com/?next=https%3A%2F%2Fwalks.nepalinmotion.com%2Fpashupati"
    );
  });
});
