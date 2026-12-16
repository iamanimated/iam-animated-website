"use client";

import { useState } from "react";
import { trackAnalytics } from "@/lib/analytics-client";

export function BrowserGame({ url, title, projectSlug, allowPurchaseLinks = false }: { url: string; title: string; projectSlug: string; allowPurchaseLinks?: boolean }) {
    const [playing, setPlaying] = useState(false);
    const [error, setError] = useState("");

    function start() {
        try {
            const gameUrl = new URL(url);
            if (gameUrl.protocol !== "https:" || gameUrl.origin === window.location.origin) {
                setError("The game must be hosted on a separate HTTPS origin.");
                return;
            }
            setError("");
            setPlaying(true);
            void trackAnalytics("demo", projectSlug);
        } catch {
            setError("The game URL is invalid.");
        }
    }

    return (
        <section className="mt-12">
            <div className="flex flex-wrap gap-4">
                <button type="button" onClick={start} className="rounded-xl bg-cyan-500 px-5 py-3 font-bold text-black">
                    Play free browser game
                </button>
                <a href={url} target="_blank" rel="noopener noreferrer" onClick={() => { void trackAnalytics("demo", projectSlug); }} className="rounded-xl border border-cyan-500 px-5 py-3 font-bold text-cyan-300">
                    Open game separately
                </a>
            </div>
            {error && <p role="alert" className="mt-4 text-rose-300">{error}</p>}
            {playing && (
                <iframe
                    title={`${title} browser game`}
                    src={url}
                    sandbox={`allow-scripts allow-same-origin allow-pointer-lock${allowPurchaseLinks ? " allow-popups allow-popups-to-escape-sandbox" : ""}`}
                    allow="fullscreen"
                    allowFullScreen
                    className="mt-6 aspect-video w-full rounded-xl border border-cyan-500/30 bg-black"
                />
            )}
            {playing && <p className="mt-2 text-sm text-slate-400">If the game cannot run embedded, open it separately. The game host must support your Godot export.</p>}
        </section>
    );
}
