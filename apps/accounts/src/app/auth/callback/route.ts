import {
  createServerSupabaseClient,
  type EmailOtpType,
  resolveSafeRedirectUrl
} from "@nepal-in-motion/auth/server";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  const safeNext = resolveSafeRedirectUrl(
    url.searchParams.get("next"),
    process.env.NEXT_PUBLIC_PORTAL_URL || "https://nepalinmotion.com"
  );

  const cookieStore = await cookies();
  const pendingCookies: Array<{
    name: string;
    value: string;
    options?: Parameters<NextResponse["cookies"]["set"]>[2];
  }> = [];

  const supabase = createServerSupabaseClient({
    getAll: () => cookieStore.getAll(),
    setAll: (cookiesToSet) => {
      for (const { name, value, options } of cookiesToSet) {
        cookieStore.set(name, value, options);
        pendingCookies.push({ name, value, options });
      }
    }
  });

  const redirectWithCookies = (target: string | URL) => {
    const response = NextResponse.redirect(target);
    for (const { name, value, options } of pendingCookies) {
      response.cookies.set(name, value, options);
    }
    return response;
  };

  if (!supabase) {
    return NextResponse.redirect(new URL("/?error=supabase_not_configured", url.origin));
  }

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      return redirectWithCookies(
        new URL(`/?error=${encodeURIComponent(error.message)}`, url.origin)
      );
    }
    return redirectWithCookies(safeNext);
  }

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type
    });
    if (error) {
      return redirectWithCookies(
        new URL(`/?error=${encodeURIComponent(error.message)}`, url.origin)
      );
    }
    return redirectWithCookies(safeNext);
  }

  return redirectWithCookies(safeNext);
}
