import { createServerSupabaseClient } from "@nepal-in-motion/auth/server";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  PASSKEY_CHALLENGE_COOKIE,
  verifySignedPasskeyChallenge
} from "../../../../lib/passkeyChallenge";

interface RegisterBody {
  credentialId?: string;
  publicKey?: string;
  deviceName?: string;
  transports?: string[];
}

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const challengeCheck = verifySignedPasskeyChallenge(
    cookieStore.get(PASSKEY_CHALLENGE_COOKIE)?.value
  );
  if (!challengeCheck.valid) {
    return NextResponse.json({ error: challengeCheck.reason }, { status: 400 });
  }

  const supabase = createServerSupabaseClient({
    getAll: () => cookieStore.getAll(),
    setAll: (cookiesToSet) => {
      for (const { name, value, options } of cookiesToSet) {
        cookieStore.set(name, value, options);
      }
    }
  });
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase Auth is not configured." },
      { status: 503 }
    );
  }

  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json(
      { error: "Sign in with Google or Email first before adding a passkey." },
      { status: 401 }
    );
  }

  const body = (await request.json().catch(() => ({}))) as RegisterBody;
  if (!body.credentialId || !body.publicKey) {
    return NextResponse.json(
      { error: "Missing passkey credentialId or publicKey." },
      { status: 400 }
    );
  }

  const { error } = await supabase.from("user_passkeys").insert({
    user_id: user.id,
    credential_id: body.credentialId,
    public_key: body.publicKey,
    device_name: (body.deviceName || "Passkey device").slice(0, 80),
    transports: Array.isArray(body.transports) ? body.transports : []
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.delete(PASSKEY_CHALLENGE_COOKIE);
  return response;
}
