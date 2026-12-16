"use client";

const consentKey = "iam-analytics-consent";
const visitorKey = "iam-analytics-visitor";
const recorded = new Set<string>();
let consentOverride: "allowed" | "declined" | undefined;

export function analyticsConsent() {
    if (consentOverride) return consentOverride;
    try {
        const value = localStorage.getItem(consentKey);
        return value === "allowed" || value === "declined" ? value : null;
    } catch (error) {
        console.warn("[analytics] Browser storage is unavailable.", error);
        return "declined";
    }
}

export function setAnalyticsConsent(allowed: boolean) {
    consentOverride = allowed ? "allowed" : "declined";
    recorded.clear();
    try {
        localStorage.setItem(consentKey, consentOverride);
        if (!allowed) localStorage.removeItem(visitorKey);
        consentOverride = undefined;
        window.dispatchEvent(new Event("iam-analytics-change"));
        return true;
    } catch (error) {
        consentOverride = "declined";
        window.dispatchEvent(new Event("iam-analytics-change"));
        console.warn("[analytics] Could not save your analytics choice.", error);
        return false;
    }
}

export async function trackAnalytics(kind: "visit" | "demo" | "video", subject: string) {
    if (analyticsConsent() !== "allowed") return;
    const key = `${new Date().toISOString().slice(0, 10)}:${kind}:${subject}`;
    if (recorded.has(key)) return;
    recorded.add(key);
    try {
        let visitorId = localStorage.getItem(visitorKey);
        if (!visitorId) {
            visitorId = crypto.randomUUID();
            localStorage.setItem(visitorKey, visitorId);
        }
        const response = await fetch("/api/analytics", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ kind, subject, visitorId }),
            keepalive: true,
        });
        if (!response.ok) throw new Error(`Analytics request failed (${response.status}).`);
    } catch (error) {
        recorded.delete(key);
        console.warn("[analytics] Could not record activity.", error);
    }
}
