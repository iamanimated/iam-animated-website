"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { analyticsConsent, setAnalyticsConsent, trackAnalytics } from "@/lib/analytics-client";

function subscribe(onChange: () => void) {
    window.addEventListener("iam-analytics-change", onChange);
    window.addEventListener("storage", onChange);
    return () => {
        window.removeEventListener("iam-analytics-change", onChange);
        window.removeEventListener("storage", onChange);
    };
}

export function WebsiteAnalytics() {
    const choice = useSyncExternalStore(subscribe, analyticsConsent, () => undefined);
    const [settings, setSettings] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        void trackAnalytics("visit", "website");
    }, []);

    function choose(allowed: boolean) {
        if (!setAnalyticsConsent(allowed)) {
            setError("Your browser could not save this choice. Analytics will stay off.");
            return;
        }
        setSettings(false);
        setError("");
        if (allowed) void trackAnalytics("visit", "website");
    }

    return (
        <aside aria-label="Privacy settings" className={`${choice === null || settings ? "fixed inset-x-0 bottom-0 border-t border-cyan-500/30" : "relative"} z-50 bg-slate-950 px-6 py-3 text-sm text-slate-300`}>
            {choice === null || settings ? (
                <div className="mx-auto max-w-5xl">
                    <p>Allow anonymous audience statistics? With your permission, this site stores a random browser ID to count visits, demo launches and video plays. No names, emails or IP addresses are stored in these statistics. You can change your choice here anytime.</p>
                    <div className="mt-3 flex flex-wrap gap-3">
                        <button type="button" onClick={() => choose(true)} className="rounded-lg border border-cyan-500 px-4 py-2 text-cyan-300">Allow statistics</button>
                        <button type="button" onClick={() => choose(false)} className="rounded-lg border border-slate-500 px-4 py-2">Decline statistics</button>
                    </div>
                </div>
            ) : choice !== undefined && (
                <button type="button" onClick={() => setSettings(true)} className="underline underline-offset-4">Privacy / audience statistics</button>
            )}
            {error && <p role="alert">{error}</p>}
        </aside>
    );
}
