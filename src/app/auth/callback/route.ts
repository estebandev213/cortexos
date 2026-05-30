import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/auth/server";
import { getOrCreateUser } from "@/server/actions/user";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/dashboard";

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error && data.session) {
      const { user } = data.session;
      try {
        await getOrCreateUser(user.id, user.email!, user.user_metadata?.["full_name"]);
      } catch (err) {
        console.error("Failed to sync OAuth user record to public.users:", err);
      }
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth_failed`);
}
