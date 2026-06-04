import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/auth/server";

export default async function AuthLayout({ children }: { children: ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) redirect("/dashboard");

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <span className="text-2xl font-semibold tracking-tight">CortexOS</span>
        </div>
        {children}
      </div>
    </div>
  );
}
