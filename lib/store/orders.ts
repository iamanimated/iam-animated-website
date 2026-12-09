import "server-only";

import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Orders are stored in the Supabase table `store_orders` (see supabase/migrations).
 * Row Level Security is on with no policies, so only the server (service role key) can read or write.
 */

export type OrderStatus = "pending" | "paid" | "cancelled" | "failed";

export type Order = {
    id: string;
    product_id: string;
    email: string;
    amount: string;
    status: OrderStatus;
    mode: "sandbox" | "live";
    access_token_hash: string;
    licence_key: string | null;
    pf_payment_id: string | null;
    paid_at: string | null;
    created_at: string;
};

let client: SupabaseClient | null = null;

function db() {
    const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) {
        throw new Error("Store database is not set up yet (SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are missing).");
    }
    client ??= createClient(url, key, { auth: { persistSession: false } });
    return client;
}

export function storeConfigured() {
    return Boolean((process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL) && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

function sha256(value: string) {
    return createHash("sha256").update(value).digest("hex");
}

export function tokenMatches(order: Order, token: string) {
    const a = Buffer.from(order.access_token_hash, "hex");
    const b = Buffer.from(sha256(token), "hex");
    return a.length === b.length && timingSafeEqual(a, b);
}

function makeLicenceKey() {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const bytes = randomBytes(12);
    const chars = Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
    return `DW-${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8, 12)}`;
}

export async function createOrder(input: { productId: string; email: string; amount: string; mode: "sandbox" | "live" }) {
    const id = randomUUID();
    const accessToken = randomBytes(24).toString("base64url");
    const { error } = await db().from("store_orders").insert({
        id,
        product_id: input.productId,
        email: input.email,
        amount: input.amount,
        status: "pending",
        mode: input.mode,
        access_token_hash: sha256(accessToken),
    });
    if (error) throw new Error(`Could not create order: ${error.message}`);
    return { id, accessToken };
}

export async function getOrder(id: string) {
    const { data, error } = await db().from("store_orders").select("*").eq("id", id).maybeSingle();
    if (error) throw new Error(`Could not read order: ${error.message}`);
    return (data as Order | null) ?? null;
}

/** Marks an order paid exactly once and gives it a licence key. Safe to call again on ITN retries. */
export async function markPaid(id: string, pfPaymentId: string) {
    const { data, error } = await db()
        .from("store_orders")
        .update({
            status: "paid",
            pf_payment_id: pfPaymentId,
            licence_key: makeLicenceKey(),
            paid_at: new Date().toISOString(),
        })
        .eq("id", id)
        .neq("status", "paid")
        .select("id");
    if (error) throw new Error(`Could not update order: ${error.message}`);
    return (data?.length ?? 0) > 0;
}

export async function markStatus(id: string, status: Exclude<OrderStatus, "paid">) {
    const { error } = await db().from("store_orders").update({ status }).eq("id", id).eq("status", "pending");
    if (error) throw new Error(`Could not update order: ${error.message}`);
}
