"use server";

import { eq } from "drizzle-orm";
import { createClient } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { usersTable } from "@/lib/db/schema";
import { stripe } from "@/lib/stripe";

export async function createCheckoutSession(): Promise<{
  url: string | null;
  error?: string;
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { url: null, error: "Unauthorized" };

  const [userRow] = await db.select().from(usersTable).where(eq(usersTable.id, user.id)).limit(1);

  if (!userRow) return { url: null, error: "User not found" };

  if (userRow.subscriptionTier === "pro") {
    return { url: null, error: "Already on Pro plan" };
  }

  let stripeCustomerId = userRow.stripeCustomerId;

  if (!stripeCustomerId) {
    const customer = await stripe.customers.create({
      email: userRow.email,
      name: userRow.name ?? undefined,
    });
    stripeCustomerId = customer.id;
    await db.update(usersTable).set({ stripeCustomerId }).where(eq(usersTable.id, user.id));
  }

  const session = await stripe.checkout.sessions.create({
    customer: stripeCustomerId,
    mode: "subscription",
    line_items: [{ price: process.env["STRIPE_PRO_PRICE_ID"]!, quantity: 1 }],
    success_url: `${process.env["NEXT_PUBLIC_APP_URL"]}/dashboard?upgraded=true`,
    cancel_url: `${process.env["NEXT_PUBLIC_APP_URL"]}/pricing`,
    metadata: { userId: user.id },
  });

  return { url: session.url };
}

export async function createPortalSession(): Promise<{
  url: string | null;
  error?: string;
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { url: null, error: "Unauthorized" };

  const [userRow] = await db
    .select({ stripeCustomerId: usersTable.stripeCustomerId })
    .from(usersTable)
    .where(eq(usersTable.id, user.id))
    .limit(1);

  if (!userRow?.stripeCustomerId) {
    return { url: null, error: "No billing account found" };
  }

  const session = await stripe.billingPortal.sessions.create({
    customer: userRow.stripeCustomerId,
    return_url: `${process.env["NEXT_PUBLIC_APP_URL"]}/dashboard`,
  });

  return { url: session.url };
}
