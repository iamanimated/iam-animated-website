"use client";

import { useState, type FormEvent } from "react";
import { Lock, ShoppingCart } from "lucide-react";

import { platformLabels, type DesktopPlatform } from "@/lib/store/platforms";

type Props = {
    productId: string;
    price: string;
    testMode: boolean;
    platforms: DesktopPlatform[];
};

export function BuyGame({ productId, price, testMode, platforms }: Props) {
    const [email, setEmail] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const comingSoon = (["macos", "linux"] as const).filter((platform) => !platforms.includes(platform));

    async function submit(event: FormEvent) {
        event.preventDefault();
        setBusy(true);
        setError("");

        try {
            const response = await fetch("/api/checkout", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ productId, email }),
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.error || "Checkout failed.");

            const form = document.createElement("form");
            form.method = "POST";
            form.action = data.action;
            for (const [name, value] of data.fields as [string, string][]) {
                const input = document.createElement("input");
                input.type = "hidden";
                input.name = name;
                input.value = value;
                form.appendChild(input);
            }
            document.body.appendChild(form);
            form.submit();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Checkout failed.");
            setBusy(false);
        }
    }

    return (
        <section className="mt-10 rounded-2xl border border-cyan-500/30 bg-slate-950/80 p-6 md:p-8">
            {testMode && (
                <p className="mb-4 inline-block rounded-lg border border-amber-400/50 bg-amber-400/10 px-3 py-1 text-sm font-bold text-amber-300">
                    TEST MODE – no real money is charged
                </p>
            )}
            <div className="mb-2 flex items-center gap-3">
                <Lock className="h-6 w-6 text-cyan-400" />
                <h2 className="text-2xl font-black md:text-3xl">Unlock the full game</h2>
            </div>
            <p className="mb-6 text-slate-300">
                Levels 1–3 are free. Get every level for <span className="font-black text-white">R{Number(price).toFixed(0)}</span>, once-off.
            </p>
            <div className="mb-6 rounded-xl border border-amber-400/50 bg-amber-400/10 p-4 text-amber-100">
                <p className="font-bold">
                    Available now: {platforms.length ? platforms.map((platform) => platformLabels[platform]).join(", ") : "no desktop downloads yet"}{platforms.length === 1 && platforms[0] === "windows" ? " only" : ""}.
                </p>
                {comingSoon.length > 0 && <p className="mt-1">Coming soon: {comingSoon.map((platform) => platformLabels[platform]).join(" and ")}.</p>}
            </div>

            <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row">
                <label htmlFor="buyer-email" className="sr-only">
                    Email address
                </label>
                <input
                    id="buyer-email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="Your email address"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="min-w-0 flex-1 rounded-xl border border-cyan-500/40 bg-black px-4 py-3 text-white placeholder:text-slate-500 focus:border-cyan-300 focus:outline-none"
                />
                <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-500 px-6 py-3 font-bold text-black hover:bg-cyan-400 disabled:opacity-60"
                >
                    <ShoppingCart className="h-5 w-5" />
                    {busy ? "Opening Payfast…" : `Buy full game – R${Number(price).toFixed(0)}`}
                </button>
            </form>
            {error && (
                <p role="alert" className="mt-3 text-rose-300">
                    {error}
                </p>
            )}
            <p className="mt-4 text-sm text-slate-500">
                Secure payment by Payfast: card, Instant EFT, Capitec Pay and more.
            </p>
        </section>
    );
}
