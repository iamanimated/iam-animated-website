"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { Box, Gamepad2, Heart } from "lucide-react";
import { upcomingGames } from "@/lib/wishlist";

export function UpcomingGames() {
    const [selected, setSelected] = useState<(typeof upcomingGames)[number] | null>(null);
    const [email, setEmail] = useState("");
    const [consent, setConsent] = useState(false);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const emailInput = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (selected) emailInput.current?.focus();
    }, [selected]);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!selected || busy) return;
        setBusy(true);
        setError("");
        try {
            const response = await fetch("/api/wishlist", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ game: selected.id, email, consent }),
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || "Could not join the wishlist.");
            setMessage(result.message);
            setEmail("");
            setConsent(false);
            setSelected(null);
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : "Could not join the wishlist.");
        } finally {
            setBusy(false);
        }
    }

    return (
        <section id="wishlist" className="relative z-10 scroll-mt-24 px-6 py-24">
            <div className="mx-auto max-w-7xl">
                <div className="mb-12">
                    <p className="mb-4 text-sm font-bold tracking-[0.3em] text-cyan-400">COMING SOON</p>
                    <h2 className="text-4xl font-black md:text-5xl">Discover what&apos;s next</h2>
                    <p className="mt-4 max-w-2xl text-lg text-slate-300">Wishlist upcoming games to show your support. It&apos;s free, and there&apos;s no purchase required.</p>
                </div>
                <div className="grid gap-5 md:grid-cols-2">
                    {upcomingGames.map((game) => {
                        const Icon = game.type === "2D GAME" ? Gamepad2 : Box;
                        return (
                            <article key={game.id} className="flex flex-col gap-6 rounded-2xl border border-cyan-500/20 bg-gradient-to-br from-cyan-950/70 via-slate-950 to-blue-950/70 p-6 sm:flex-row sm:items-center">
                                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border border-cyan-400/20 bg-cyan-500/10 text-cyan-300">
                                    <Icon className="h-10 w-10" aria-hidden="true" />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="mb-2 text-xs font-bold tracking-[0.2em] text-cyan-300">{game.type} · COMING SOON</p>
                                    <h3 className="text-xl font-black">{game.title}</h3>
                                    <Link href={`/projects/${game.project}`} className="mt-2 inline-block text-sm text-slate-300 underline underline-offset-4 hover:text-cyan-300">
                                        {game.id === "dimension-walker-continuation" ? "Explore the current game" : "Explore project"}
                                    </Link>
                                </div>
                                <button type="button" disabled={busy} onClick={() => { setSelected(game); setError(""); setMessage(""); }} className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 font-bold text-black transition hover:bg-cyan-400 disabled:opacity-50">
                                    <Heart className="h-4 w-4" aria-hidden="true" /> Wishlist
                                </button>
                            </article>
                        );
                    })}
                </div>
                {message && <p role="status" className="mt-6 text-emerald-300">{message}</p>}
                {selected && (
                    <form onSubmit={submit} className="mt-6 rounded-2xl border border-cyan-500/30 bg-slate-950 p-6">
                        <h3 className="text-2xl font-bold">Wishlist {selected.title}</h3>
                        <p className="mt-2 text-sm text-slate-300">Your email is stored privately to record your interest. No automatic release emails are sent yet. To request removal, email <a className="underline" href="mailto:kinglordian1@gmail.com?subject=Wishlist%20removal">IAM ANIMATED</a>.</p>
                        <label htmlFor="wishlist-email" className="mt-5 block font-bold">Email address</label>
                        <input ref={emailInput} id="wishlist-email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} className="mt-2 w-full max-w-md rounded-xl border border-slate-600 bg-black px-4 py-3 text-white" />
                        <label className="mt-4 flex max-w-2xl items-start gap-3 text-sm text-slate-300">
                            <input type="checkbox" required checked={consent} onChange={(event) => setConsent(event.target.checked)} className="mt-1" />
                            I agree to my email being stored for this wishlist. No payment is involved.
                        </label>
                        {error && <p role="alert" className="mt-4 text-rose-300">{error}</p>}
                        <div className="mt-5 flex flex-wrap gap-3">
                            <button disabled={busy} type="submit" className="rounded-xl bg-cyan-500 px-5 py-3 font-bold text-black disabled:opacity-50">{busy ? "Adding..." : "Confirm wishlist"}</button>
                            <button disabled={busy} type="button" onClick={() => { setSelected(null); setError(""); }} className="rounded-xl border border-slate-500 px-5 py-3">Cancel</button>
                        </div>
                    </form>
                )}
            </div>
        </section>
    );
}
