"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { CheckCircle2, Download, Loader2 } from "lucide-react";

import { detectDesktopPlatform, platformLabels, type DesktopPlatform } from "@/lib/store/platforms";

type OrderInfo = {
    status: "pending" | "paid" | "cancelled" | "failed";
    mode: "sandbox" | "live";
    product: string;
    amount: string;
    licenceKey: string | null;
    platforms: DesktopPlatform[];
};

const subscribe = () => () => {};
const browserPlatform = () => detectDesktopPlatform(navigator.userAgent);
const serverPlatform = () => null;

export function OrderStatus({ orderId, token }: { orderId: string; token: string }) {
    const [order, setOrder] = useState<OrderInfo | null>(null);
    const [error, setError] = useState(orderId && token ? "" : "This link is missing order details.");
    const recommended = useSyncExternalStore(subscribe, browserPlatform, serverPlatform);

    useEffect(() => {
        let stopped = false;
        let tries = 0;

        async function load() {
            try {
                const response = await fetch(`/api/orders/${orderId}?token=${encodeURIComponent(token)}`, { cache: "no-store" });
                const data = await response.json();
                if (!response.ok) throw new Error(data.error || "Order not found.");
                if (stopped) return;
                setOrder(data);
                tries += 1;
                if (data.status === "pending" && tries < 40) setTimeout(load, 3000);
            } catch (err) {
                if (!stopped) setError(err instanceof Error ? err.message : "Could not load your order.");
            }
        }

        if (orderId && token) load();

        return () => {
            stopped = true;
        };
    }, [orderId, token]);

    if (error) return <p className="text-rose-300">{error}</p>;

    if (!order || order.status === "pending") {
        return (
            <div className="flex items-center gap-3 text-slate-300">
                <Loader2 className="h-6 w-6 animate-spin text-cyan-400" />
                Confirming your payment with Payfast… this usually takes a few seconds.
            </div>
        );
    }

    if (order.status !== "paid") {
        return <p className="text-slate-300">This payment was not completed, so you have not been charged.</p>;
    }

    const downloadHref = `/api/download?order=${encodeURIComponent(orderId)}&token=${encodeURIComponent(token)}`;

    return (
        <div className="space-y-6">
            {order.mode === "sandbox" && (
                <p className="inline-block rounded-lg border border-amber-400/50 bg-amber-400/10 px-3 py-1 text-sm font-bold text-amber-300">
                    TEST MODE – this was a test payment
                </p>
            )}
            <div className="flex items-center gap-3 text-2xl font-black">
                <CheckCircle2 className="h-8 w-8 text-emerald-400" />
                Payment confirmed
            </div>
            <p className="text-slate-300">
                Thank you for buying {order.product} (R{Number(order.amount).toFixed(2)}).
            </p>
            <div className="rounded-xl border border-cyan-500/30 bg-black p-4">
                <p className="text-sm text-slate-400">Your licence key</p>
                <p className="mt-1 font-mono text-2xl font-black tracking-wider text-cyan-300">{order.licenceKey}</p>
            </div>
            <div className="space-y-3">
                <p className="font-bold">Choose your desktop download</p>
                <div className="flex flex-wrap gap-3">
                    {order.platforms.map((platform) => (
                        <a key={platform} href={`${downloadHref}&platform=${platform}`} className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-6 py-3 font-bold text-black hover:bg-cyan-400">
                            <Download className="h-5 w-5" />
                            {platformLabels[platform]}{recommended === platform ? " (suggested)" : ""}
                        </a>
                    ))}
                </div>
                {order.platforms.length === 0 && <p className="text-amber-300">Downloads are not available yet. Please try again later.</p>}
                <p className="text-sm text-slate-400">Choose the version for the computer you will play on. The suggestion may not always be correct.</p>
            </div>
            <p className="text-sm text-slate-500">Bookmark this page. It is your personal download page for future updates.</p>
        </div>
    );
}
