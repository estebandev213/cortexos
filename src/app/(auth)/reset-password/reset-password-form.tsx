"use client";

import { useActionState } from "react";
import { sendPasswordReset } from "@/server/actions/auth";
import type { ActionResult } from "@/server/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: ActionResult | null = null;

export function ResetPasswordForm() {
  const [state, action, isPending] = useActionState(sendPasswordReset, initialState);

  if (state && "success" in state) {
    return <p className="text-sm text-foreground">Check your inbox, a reset link is on its way.</p>;
  }

  return (
    <form action={action} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="you@example.com"
        />
      </div>
      {state && "error" in state && <p className="text-sm text-destructive">{state.error}</p>}
      <Button type="submit" className="w-full" disabled={isPending}>
        {isPending ? "Sending…" : "Send reset link"}
      </Button>
    </form>
  );
}
