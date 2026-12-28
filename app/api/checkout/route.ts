import type { NextRequest } from "next/server";
import { z } from "zod";

import { createOrder, storeConfigured } from "@/lib/store/orders";
import { buildCheckoutFields, getPayfastConfig, payfastConfigured } from "@/lib/store/payfast";
import { getProduct } from "@/lib/store/products";

export const runtime = "nodejs";

const bodySchema = z.object({
    productId: z.string().min(1).max(100),
    email: z.string().trim().email().max(100),
});

function siteOrigin(request: NextRequest) {
    return (process.env.SITE_URL || request.nextUrl.origin).replace(/\/$/, "");
}

export async function POST(request: NextRequest) {
    const parsed = bodySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
        return Response.json({ error: "Please enter a valid email address." }, { status: 400 });
    }

    const product = getProduct(parsed.data.productId);
    if (!product) {
        return Response.json({ error: "This product is not available." }, { status: 404 });
    }

    if (product.salesPaused) {
        return Response.json({ error: "The full game will be back soon. Payments are paused for now." }, { status: 503 });
    }

    if (!storeConfigured() || !payfastConfigured()) {
        return Response.json({ error: "The store is not switched on yet. Please try again soon." }, { status: 503 });
    }

    try {
        const config = getPayfastConfig();
        const order = await createOrder({
            productId: product.id,
            email: parsed.data.email,
            amount: product.amount,
            mode: config.mode,
        });

        const origin = siteOrigin(request);
        const query = `order=${order.id}&token=${order.accessToken}`;

        const checkout = buildCheckoutFields(
            {
                return_url: `${origin}/store/thank-you?${query}`,
                cancel_url: `${origin}/store/cancelled?${query}`,
                notify_url: `${origin}/api/payfast/notify`,
                email_address: parsed.data.email,
                m_payment_id: order.id,
                amount: product.amount,
                item_name: product.name,
                item_description: product.description,
                custom_str1: product.id,
            },
            config,
        );

        return Response.json({ ...checkout, mode: config.mode });
    } catch (error) {
        console.error("[checkout]", error);
        return Response.json({ error: "Checkout is unavailable right now. Please try again later." }, { status: 500 });
    }
}
