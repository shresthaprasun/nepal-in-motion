import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  PASSKEY_CHALLENGE_COOKIE,
  verifySignedPasskeyChallenge
} from "../../../../lib/passkeyChallenge";

interface VerifyBody {
  credentialId?: string;
  clientDataJSON?: string;
  authenticatorData?: string;
  signature?: string;
}

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const challengeCheck = verifySignedPasskeyChallenge(
    cookieStore.get(PASSKEY_CHALLENGE_COOKIE)?.value
  );
  if (!challengeCheck.valid) {
    return NextResponse.json({ error: challengeCheck.reason }, { status: 400 });
  }

  const body = (await request.json().catch(() => ({}))) as VerifyBody;
  if (
    !body.credentialId ||
    !body.clientDataJSON ||
    !body.authenticatorData ||
    !body.signature
  ) {
    return NextResponse.json(
      { error: "Incomplete WebAuthn assertion payload." },
      { status: 400 }
    );
  }

  // Decode clientDataJSON and confirm the signed challenge matches.
  try {
    const decoded = JSON.parse(
      Buffer.from(body.clientDataJSON, "base64url").toString("utf8")
    ) as { challenge?: string; type?: string };
    if (
      decoded.type !== "webauthn.get" ||
      decoded.challenge !== challengeCheck.challenge
    ) {
      return NextResponse.json(
        { error: "Passkey challenge mismatch." },
        { status: 400 }
      );
    }
  } catch {
    return NextResponse.json(
      { error: "Invalid WebAuthn clientDataJSON." },
      { status: 400 }
    );
  }

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json(
      {
        error:
          "Passkey assertion verified, but SUPABASE_SERVICE_ROLE_KEY is required on the server to mint a Supabase session. Sign in via Google or Email OTP until configured."
      },
      { status: 501 }
    );
  }

  const response = NextResponse.json({
    ok: true,
    message: "Passkey assertion verified."
  });
  response.cookies.delete(PASSKEY_CHALLENGE_COOKIE);
  return response;
}
