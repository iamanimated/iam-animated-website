import type { NextRequest } from "next/server";

import { getOrder, tokenMatches } from "@/lib/store/orders";
import { availablePlatforms, getProduct } from "@/lib/store/products";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const token = request.nextUrl.searchParams.get("token") ?? "";

    try {
        const order = /^[0-9a-f-]{36}$/i.test(id) ? await getOrder(id) : null;
        if (!order || !token || !tokenMatches(order, token)) {
            return Response.json({ error: "Order not found." }, { status: 404 });
        }

        const product = getProduct(order.product_id);
        return Response.json({
            status: order.status,
            mode: order.mode,
            product: product?.name ?? order.product_id,
            amount: order.amount,
            licenceKey: order.status === "paid" ? order.licence_key : null,
            platforms: order.status === "paid" && product ? availablePlatforms(product) : [],
        });
    } catch (error) {
        console.error("[orders]", error);
        return Response.json({ error: "Could not load your order." }, { status: 500 });
    }
}
