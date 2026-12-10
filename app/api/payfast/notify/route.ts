import type { NextRequest } from "next/server";

import { getOrder, markPaid, markStatus } from "@/lib/store/orders";
import {
    amountMatches,
    confirmWithPayfast,
    getPayfastConfig,
    isPayfastIp,
    itnParamString,
    itnSignatureValid,
} from "@/lib/store/payfast";

export const runtime = "nodejs";

/**
 * Payfast Instant Transaction Notification (ITN).
 * Runs the four Payfast security checks before an order is marked paid:
 * signature, Payfast source IP, amount, and server confirmation ("VALID").
 * Always answers 200 so Payfast stops retrying; failures are logged.
 */
export async function POST(request: NextRequest) {
    const ok = () => new Response("OK", { status: 200 });

    try {
        const raw = await request.text();
        const entries = Array.from(new URLSearchParams(raw).entries());
        const data = Object.fromEntries(entries);
        const config = getPayfastConfig();

        if (!itnSignatureValid(entries, config)) {
            console.warn("[payfast-itn] bad signature", data.m_payment_id);
            return ok();
        }

        const ip = request.headers.get("x-real-ip") || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null;
        if (!(await isPayfastIp(ip))) {
            console.warn("[payfast-itn] request not from a Payfast IP", ip, data.m_payment_id);
            return ok();
        }

        if (data.merchant_id !== config.merchantId) {
            console.warn("[payfast-itn] wrong merchant", data.merchant_id);
            return ok();
        }

        const order = data.m_payment_id ? await getOrder(data.m_payment_id) : null;
        if (!order) {
            console.warn("[payfast-itn] unknown order", data.m_payment_id);
            return ok();
        }

        if (!amountMatches(order.amount, data.amount_gross)) {
            console.warn("[payfast-itn] amount mismatch", order.id, order.amount, data.amount_gross);
            return ok();
        }

        if (!(await confirmWithPayfast(itnParamString(entries), config))) {
            console.warn("[payfast-itn] Payfast did not confirm", order.id);
            return ok();
        }

        if (data.payment_status === "COMPLETE") {
            await markPaid(order.id, data.pf_payment_id ?? "");
        } else if (data.payment_status === "CANCELLED") {
            await markStatus(order.id, "cancelled");
        }
    } catch (error) {
        console.error("[payfast-itn]", error);
    }

    return ok();
}
