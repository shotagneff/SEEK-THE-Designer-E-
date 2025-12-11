import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

// planId -> priceId をサーバー側でマッピング
const PLAN_PRICE_MAP: Record<string, string | undefined> = {
  basic: process.env.STRIPE_BASIC_PRICE_ID,
  pro: process.env.STRIPE_PRO_PRICE_ID,
};

export async function POST(req: NextRequest) {
  try {
    const { planId, userId, email } = await req.json();

    if (!planId || !userId) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const priceId = PLAN_PRICE_MAP[planId];
    if (!priceId) {
      return NextResponse.json({ error: "Unknown planId" }, { status: 400 });
    }

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      payment_method_types: ["card"],
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      customer_email: email,
      success_url: `${req.nextUrl.origin}/billing/success`,
      cancel_url: `${req.nextUrl.origin}/billing/cancel`,
      metadata: {
        userId,
        planId,
      },
    });

    return NextResponse.json({ url: session.url });
  } catch (e) {
    console.error("create-checkout-session error", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
