import { createClient } from "@supabase/supabase-js";
import { analyticsEventSchema, validAnalyticsSubject } from "@/lib/analytics-events";
import { projects } from "@/lib/projects";

export const runtime = "nodejs";

export async function POST(request: Request) {
    const origin = request.headers.get("origin");
    const host = request.headers.get("host");
    if (!host || (origin !== `https://${host}` && origin !== `http://${host}`)) {
        return Response.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const raw = await request.text();
    if (raw.length > 4096) {
        return Response.json({ error: "Analytics request is too large." }, { status: 413 });
    }
    let input: unknown;
    try {
        input = JSON.parse(raw);
    } catch {
        return Response.json({ error: "Invalid analytics JSON." }, { status: 400 });
    }
    const parsed = analyticsEventSchema.safeParse(input);
    if (!parsed.success || !validAnalyticsSubject(parsed.data, projects)) {
        return Response.json({ error: "Invalid analytics event." }, { status: 400 });
    }
    const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) {
        console.error("[analytics] Website database configuration is missing.");
        return Response.json({ error: "Analytics is not configured." }, { status: 503 });
    }
    try {
        const client = createClient(url, key, { auth: { persistSession: false } });
        const { error } = await client.from("website_analytics_events").upsert({
            kind: parsed.data.kind,
            subject: parsed.data.subject,
            visitor_id: parsed.data.visitorId,
        }, { onConflict: "day,kind,subject,visitor_id", ignoreDuplicates: true });
        if (error) throw error;
        return new Response(null, { status: 204 });
    } catch (error) {
        console.error("[analytics] Could not record event:", error);
        return Response.json({ error: "Analytics could not be recorded." }, { status: 503 });
    }
}
