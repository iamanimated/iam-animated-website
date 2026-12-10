import type { Metadata } from "next";
import Link from "next/link";

import MovingStars from "@/app/MovingStars";

export const metadata: Metadata = {
    title: "Payment cancelled – IAM ANIMATED™",
    robots: { index: false },
};

export default function CancelledPage() {
    return (
        <main className="relative min-h-screen overflow-x-hidden bg-black text-white">
            <MovingStars />
            <section className="relative z-10 mx-auto max-w-2xl px-6 py-24">
                <p className="mb-4 text-sm font-bold tracking-[0.3em] text-cyan-400">IAM ANIMATED™ STORE</p>
                <h1 className="mb-6 text-4xl font-black md:text-5xl">Payment cancelled</h1>
                <p className="mb-10 text-lg text-slate-300">No money was taken. You can try again any time.</p>
                <Link
                    href="/projects/dimension-walker"
                    className="inline-block rounded-xl bg-cyan-500 px-6 py-3 font-bold text-black hover:bg-cyan-400"
                >
                    Back to THE DIMENSION WALKER
                </Link>
            </section>
        </main>
    );
}
