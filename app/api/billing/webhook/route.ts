import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET!;

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: NextRequest) {
  const sig = req.headers.get("stripe-signature");
  if (!sig) {
    return NextResponse.json({ error: "Missing stripe-signature" }, { status: 400 });
  }

  const rawBody = await req.text();

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(rawBody, sig, endpointSecret);
  } catch (err: any) {
    console.error("Webhook signature verification failed", err);
    return NextResponse.json(
      { error: `Webhook Error: ${err.message}` },
      { status: 400 }
    );
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const subscriptionId = session.subscription as string | null;
        const customerId = session.customer as string | null;
        const userId = session.metadata?.userId as string | undefined;
        const planId = session.metadata?.planId as string | undefined;

        console.log("[webhook] checkout.session.completed", {
          subscriptionId,
          customerId,
          metadata: session.metadata,
        });

        if (!subscriptionId || !customerId || !userId || !planId) {
          console.log("[webhook] missing fields, skip upsert", {
            hasSubscriptionId: !!subscriptionId,
            hasCustomerId: !!customerId,
            hasUserId: !!userId,
            hasPlanId: !!planId,
          });
          break;
        }

        const subscription = await stripe.subscriptions.retrieve(subscriptionId);
        const currentPeriodEnd = (subscription as any).current_period_end;

        const { error: upsertError } = await supabaseAdmin
          .from("subscriptions")
          .upsert(
            {
              user_id: userId,
              stripe_customer_id: customerId,
              stripe_subscription_id: subscription.id,
              plan_id: planId,
              price_id: subscription.items.data[0]?.price.id ?? null,
              status: subscription.status,
              started_at: new Date(subscription.start_date * 1000).toISOString(),
              current_period_end: currentPeriodEnd
                ? new Date(currentPeriodEnd * 1000).toISOString()
                : null,
            },
            { onConflict: "user_id" }
          );

        if (upsertError) {
          console.error("[webhook] subscriptions upsert error", upsertError);
        } else {
          console.log("[webhook] subscriptions upsert success", {
            userId,
            planId,
          });
        }

        break;
      }

      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        const currentPeriodEnd = (subscription as any).current_period_end;

        const { data: existing, error: selectError } = await supabaseAdmin
          .from("subscriptions")
          .select("user_id")
          .eq("stripe_subscription_id", subscription.id)
          .maybeSingle();

        if (selectError) {
          console.error("[webhook] select subscription error", selectError);
        }

        if (!existing?.user_id) {
          break;
        }

        const { error: updateError } = await supabaseAdmin
          .from("subscriptions")
          .update({
            status: subscription.status,
            current_period_end: currentPeriodEnd
              ? new Date(currentPeriodEnd * 1000).toISOString()
              : null,
          })
          .eq("user_id", existing.user_id);

        if (updateError) {
          console.error("[webhook] subscriptions update error", updateError);
        } else {
          console.log("[webhook] subscriptions update success", {
            userId: existing.user_id,
            status: subscription.status,
          });
        }

        break;
      }

      default:
        break;
    }
  } catch (err) {
    console.error("Error handling Stripe webhook", err);
    return NextResponse.json(
      { error: "Error handling webhook" },
      { status: 500 }
    );
  }

  return NextResponse.json({ received: true });
}
