import { NextResponse } from "next/server";
import {
  createSignedPasskeyChallenge,
  PASSKEY_CHALLENGE_COOKIE
} from "../../../../lib/passkeyChallenge";

export async function POST(request: Request) {
  const { challenge, cookieValue } = createSignedPasskeyChallenge();
  const host = new URL(request.url).hostname;
  const rpId = host.endsWith("nepalinmotion.com") ? "nepalinmotion.com" : host;

  const response = NextResponse.json({ challenge, rpId });
  response.cookies.set(PASSKEY_CHALLENGE_COOKIE, cookieValue, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 300
  });
  return response;
}
