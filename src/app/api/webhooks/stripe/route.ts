import Stripe from "stripe";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { stripe } from "@/lib/stripe";
import { db } from "@/lib/db";
import { usersTable } from "@/lib/db/schema";

export async function POST(request: Request) {
  const body = await request.text();
  const headersList = await headers();
  const signature = headersList.get("stripe-signature")!;

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(body, signature, process.env["STRIPE_WEBHOOK_SECRET"]!);
  } catch {
    return Response.json({ error: "Webhook signature verification failed" }, { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = session.metadata?.["userId"];
      if (userId) {
        await db
          .update(usersTable)
          .set({ subscriptionTier: "pro" })
          .where(eq(usersTable.id, userId));
      }
      break;
    }
    case "customer.subscription.deleted": {
      const subscription = event.data.object as Stripe.Subscription;
      const customerId = subscription.customer as string;
      await db
        .update(usersTable)
        .set({ subscriptionTier: "free" })
        .where(eq(usersTable.stripeCustomerId, customerId));
      break;
    }
    case "customer.subscription.updated": {
      const subscription = event.data.object as Stripe.Subscription;
      const customerId = subscription.customer as string;
      const isActive = subscription.status === "active";
      await db
        .update(usersTable)
        .set({ subscriptionTier: isActive ? "pro" : "free" })
        .where(eq(usersTable.stripeCustomerId, customerId));
      break;
    }
  }

  return Response.json({ received: true });
}
