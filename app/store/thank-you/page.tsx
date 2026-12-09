import type { Metadata } from "next";
import Link from "next/link";

import MovingStars from "@/app/MovingStars";
import { OrderStatus } from "@/components/OrderStatus";

export const metadata: Metadata = {
    title: "Thank you – IAM ANIMATED™",
    robots: { index: false },
};

export default async function ThankYouPage({
    searchParams,
}: {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
    const query = await searchParams;
    const orderId = typeof query.order === "string" ? query.order : "";
    const token = typeof query.token === "string" ? query.token : "";

    return (
        <main className="relative min-h-screen overflow-x-hidden bg-black text-white">
            <MovingStars />
            <section className="relative z-10 mx-auto max-w-2xl px-6 py-24">
                <p className="mb-4 text-sm font-bold tracking-[0.3em] text-cyan-400">IAM ANIMATED™ STORE</p>
                <h1 className="mb-10 text-4xl font-black md:text-5xl">Your order</h1>
                <OrderStatus orderId={orderId} token={token} />
                <Link href="/" className="mt-12 inline-block text-cyan-300 hover:text-cyan-200">
                    Back to IAM ANIMATED™
                </Link>
            </section>
        </main>
    );
}
