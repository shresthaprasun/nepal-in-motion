import {
  createServerSupabaseClient,
  type EmailOtpType,
  resolveSafeRedirectUrl
} from "@nepal-invites/auth/server";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  const safeNext = resolveSafeRedirectUrl(
    url.searchParams.get("next"),
    process.env.NEXT_PUBLIC_WEB_APP_URL || "https://www.nepalinvites.com"
  );

  const cookieStore = await cookies();
  const supabase = createServerSupabaseClient({
    getAll: () => cookieStore.getAll(),
    setAll: (cookiesToSet) => {
      for (const { name, value, options } of cookiesToSet) {
        cookieStore.set(name, value, options);
      }
    }
  });

  if (!supabase) {
    return NextResponse.redirect(new URL("/?error=supabase_not_configured", url.origin));
  }

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      return NextResponse.redirect(
        new URL(`/?error=${encodeURIComponent(error.message)}`, url.origin)
      );
    }
    return NextResponse.redirect(safeNext);
  }

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type
    });
    if (error) {
      return NextResponse.redirect(
        new URL(`/?error=${encodeURIComponent(error.message)}`, url.origin)
      );
    }
    return NextResponse.redirect(safeNext);
  }

  return NextResponse.redirect(safeNext);
}
