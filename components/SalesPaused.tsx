import Link from "next/link";
import { Clock, Heart } from "lucide-react";

export function SalesPaused() {
    return (
        <section className="mt-10 rounded-2xl border border-cyan-500/30 bg-slate-950/80 p-6 md:p-8">
            <div className="mb-2 flex items-center gap-3">
                <Clock className="h-6 w-6 shrink-0 text-cyan-400" aria-hidden="true" />
                <h2 className="text-2xl font-black md:text-3xl">Full game back soon</h2>
            </div>
            <p className="mb-6 max-w-2xl text-slate-300">
                Payments are paused for now, so the full game can&apos;t be bought today. Levels 1–3 are still free to play. While you wait, wishlist our upcoming games to show your support.
            </p>
            <Link
                href="/#wishlist"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-500 px-6 py-3 font-bold text-black hover:bg-cyan-400"
            >
                <Heart className="h-5 w-5" aria-hidden="true" />
                Go to the wishlist
            </Link>
        </section>
    );
}
