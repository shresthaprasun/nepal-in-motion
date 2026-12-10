import { describe, expect, it } from "vitest";
import {
  createSignedPasskeyChallenge,
  verifySignedPasskeyChallenge
} from "../src/lib/passkeyChallenge";

describe("passkey challenge signing", () => {
  it("verifies a freshly issued challenge", () => {
    const now = 1_700_000_000_000;
    const issued = createSignedPasskeyChallenge(now, "test-secret");
    const result = verifySignedPasskeyChallenge(
      issued.cookieValue,
      now + 10_000,
      "test-secret"
    );
    expect(result).toEqual({ valid: true, challenge: issued.challenge });
  });

  it("rejects expired or tampered challenges", () => {
    const now = 1_700_000_000_000;
    const issued = createSignedPasskeyChallenge(now, "test-secret");
    const expired = verifySignedPasskeyChallenge(
      issued.cookieValue,
      now + 10 * 60 * 1000,
      "test-secret"
    );
    expect(expired.valid).toBe(false);

    const tampered = verifySignedPasskeyChallenge(
      `${issued.cookieValue}x`,
      now + 1000,
      "test-secret"
    );
    expect(tampered.valid).toBe(false);
  });
});
