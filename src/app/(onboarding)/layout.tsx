import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { createClient } from "@/lib/auth/server";

export default async function OnboardingLayout({ children }: { children: ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return <>{children}</>;
}
