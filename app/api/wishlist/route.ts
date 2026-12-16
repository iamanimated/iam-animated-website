import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { createClient } from "@supabase/supabase-js";
import { wishlistSchema } from "@/lib/wishlist";

export const runtime = "nodejs";

export async function POST(request: Request) {
    const host = request.headers.get("host");
    const origin = request.headers.get("origin");
    if (!host || (origin !== `https://${host}` && origin !== `http://${host}`)) {
        return Response.json({ error: "Invalid request origin." }, { status: 403 });
    }

    const body = await request.text();
    if (body.length > 2048) return Response.json({ error: "Request too large." }, { status: 413 });
    let input: unknown;
    try {
        input = JSON.parse(body);
    } catch {
        return Response.json({ error: "Invalid request." }, { status: 400 });
    }
    const parsed = wishlistSchema.safeParse(input);
    if (!parsed.success) {
        return Response.json({ error: "Select a game, enter a valid email address, and agree to the wishlist terms." }, { status: 400 });
    }
    const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const ip = request.headers.get("x-vercel-forwarded-for");
    if (!url || !key || !ip || !isIP(ip)) {
        console.error("[wishlist] Database configuration or trusted client address unavailable.");
        return Response.json({ error: "The wishlist is temporarily unavailable. Please try again later." }, { status: 503 });
    }
    const day = new Date().toISOString().slice(0, 10);
    const source = createHmac("sha256", key).update(`wishlist:${day}:${ip}`).digest("hex");
    try {
        const client = createClient(url, key, { auth: { persistSession: false } });
        const { data, error } = await client.rpc("website_wishlist_join", {
            p_game: parsed.data.game,
            p_email: parsed.data.email,
            p_source: source,
        });
        if (error) throw error;
        if (data === false) {
            return Response.json({ error: "Too many requests. Please try again later." }, { status: 429 });
        }
        if (data !== true) throw new Error("Unexpected wishlist database response.");
        return Response.json({ message: "Thanks for supporting this game! Your wishlist request has been recorded." });
    } catch (error) {
        console.error("[wishlist] Could not record request:", error);
        return Response.json({ error: "The wishlist is temporarily unavailable. Please try again later." }, { status: 503 });
    }
}
