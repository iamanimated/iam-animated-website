import type { NextRequest } from "next/server";

import { createDownloadUrl } from "@/lib/store/downloads";
import { getOrder, tokenMatches } from "@/lib/store/orders";
import { isDesktopPlatform } from "@/lib/store/platforms";
import { getProduct } from "@/lib/store/products";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Sends a paying buyer to a short-lived private download link. */
export async function GET(request: NextRequest) {
    const id = request.nextUrl.searchParams.get("order") ?? "";
    const token = request.nextUrl.searchParams.get("token") ?? "";
    const platform = request.nextUrl.searchParams.get("platform") ?? "windows";

    if (!isDesktopPlatform(platform)) {
        return new Response("This download platform is not supported.", { status: 400 });
    }

    try {
        const order = /^[0-9a-f-]{36}$/i.test(id) ? await getOrder(id) : null;
        if (!order || !token || !tokenMatches(order, token) || order.status !== "paid") {
            return new Response("This download link is not valid.", { status: 403 });
        }

        const product = getProduct(order.product_id);
        const fileKey = product?.fileKeys[platform];
        if (!fileKey) {
            return new Response("This platform's download is not available yet.", { status: 503 });
        }
        const url = await createDownloadUrl(fileKey);
        if (!url) {
            return new Response("Your payment is confirmed. The download will be available very soon.", { status: 503 });
        }

        return Response.redirect(url, 302);
    } catch (error) {
        console.error("[download]", error);
        return new Response("Could not prepare your download. Please try again.", { status: 500 });
    }
}
