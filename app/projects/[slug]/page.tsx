import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Image as ImageIcon } from "lucide-react";

import MovingStars from "@/app/MovingStars";
import { BrowserGame } from "@/components/BrowserGame";
import { BuyGame } from "@/components/BuyGame";
import { MediaCover } from "@/components/MediaCover";
import { projects } from "@/lib/projects";
import { availablePlatforms, getProductForProject } from "@/lib/store/products";

export function generateStaticParams() {
    return projects.map((project) => ({ slug: project.slug }));
}

export default async function ProjectPage({
    params,
}: {
    params: Promise<{ slug: string }>;
}) {
    const { slug } = await params;
    const project = projects.find((item) => item.slug === slug);
    const product = project ? getProductForProject(project.slug) : undefined;

    if (!project) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-black px-6 text-center text-white">
                <div>
                    <h1 className="mb-4 text-4xl font-black">Project not found</h1>
                    <Link href="/" className="text-cyan-300 hover:text-cyan-200">
                        Return home
                    </Link>
                </div>
            </main>
        );
    }

    return (
        <main className="relative min-h-screen overflow-x-hidden bg-black text-white">
            <MovingStars />

            <nav className="relative z-10 border-b border-cyan-500/20 bg-black/80 backdrop-blur-xl">
                <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
                    <Link href="/" className="flex items-center gap-3">
                        <Image
                            src="/images/iam_logo.png"
                            alt="IAM ANIMATED logo"
                            width={45}
                            height={45}
                            className="rounded-full"
                        />
                        <span className="text-xl font-black">IAM ANIMATED<span className="text-cyan-400">™</span></span>
                    </Link>
                    <Link
                        href="/#gallery"
                        className="inline-flex items-center gap-2 rounded-xl border border-cyan-500/40 px-4 py-2 font-bold text-cyan-300 hover:bg-cyan-500 hover:text-black"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Back to Gallery
                    </Link>
                </div>
            </nav>

            <section className="relative z-10 mx-auto max-w-6xl px-6 py-24">
                <p className="mb-4 text-sm font-bold tracking-[0.3em] text-cyan-400">
                    {project.category}
                </p>
                <h1 className="mb-8 max-w-4xl text-5xl font-black md:text-7xl">
                    {project.title}
                </h1>
                <p className="max-w-3xl text-xl leading-relaxed text-slate-300 md:text-2xl">
                    {project.description}
                </p>

                {project.downloadUrl && (
                    <div className="mt-8 flex flex-wrap gap-4">
                        <a href={project.downloadUrl} className="rounded-xl bg-cyan-500 px-5 py-3 font-bold text-black">
                            Download free Android game
                        </a>
                    </div>
                )}
                {project.playUrl && (
                    <BrowserGame
                        url={project.playUrl}
                        title={project.title}
                        allowPurchaseLinks={project.slug === "dimension-walker" && project.playUrl === "https://dimension-walker-demo.vercel.app"}
                    />
                )}
                {product && (
                    <BuyGame productId={product.id} price={product.amount} testMode={process.env.PAYFAST_MODE !== "live"} platforms={availablePlatforms(product)} />
                )}

                {project.slug === "dimension-walker" && (
                    <section className="mt-16" aria-labelledby="gameplay-heading">
                        <h2 id="gameplay-heading" className="mb-8 text-3xl font-black">Gameplay highlights</h2>
                        <div className="grid gap-6 md:grid-cols-3">
                            {[
                                { stage: 2, title: "Ruins of the emerald portal" },
                                { stage: 6, title: "Island waterfalls" },
                                { stage: 11, title: "Through the ice caves" },
                            ].map(({ stage, title }) => (
                                <figure key={stage} className="overflow-hidden rounded-2xl border border-cyan-500/20 bg-slate-950">
                                    <video
                                        className="aspect-video w-full bg-black"
                                        controls
                                        playsInline
                                        preload="none"
                                        aria-label={`Stage ${stage} gameplay — ${title}`}
                                        poster={`/gameplay/stage-${stage}.webp`}
                                        src={`/gameplay/stage-${stage}.mp4`}
                                    />
                                    <figcaption className="p-4">
                                        <span className="text-xs font-bold uppercase tracking-widest text-cyan-300">Stage {stage} · 0:18</span>
                                        <h3 className="mt-1 text-lg font-bold">{title}</h3>
                                    </figcaption>
                                </figure>
                            ))}
                        </div>
                    </section>
                )}

                <div className="mt-16">
                    <div className="mb-8 flex items-center gap-3">
                        <ImageIcon className="h-7 w-7 text-cyan-400" />
                        <h2 className="text-3xl font-black">Project Media</h2>
                    </div>

                    {project.media.length > 0 ? (
                        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                            {project.media.map((media, index) => (
                                <div
                                    key={media}
                                    className="overflow-hidden rounded-2xl border border-cyan-500/20 bg-slate-950"
                                >
                                    <div className="relative aspect-video">
                                        {/\.(mp4|webm|mov)(?:[?#]|$)/i.test(media) ? (
                                            <video src={media} controls playsInline preload="metadata" className="h-full w-full object-contain" />
                                        ) : project.mediaVideos?.[media] ? (
                                            <MediaCover cover={media} video={project.mediaVideos[media]} title={`${project.title} video ${index + 1}`} />
                                        ) : (
                                            <Image
                                                src={media}
                                                alt={`${project.title} screenshot ${index + 1}`}
                                                fill
                                                unoptimized={media.startsWith("https://")}
                                                className="object-cover"
                                            />
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="rounded-2xl border border-dashed border-cyan-500/30 px-6 py-16 text-center text-lg text-slate-400">
                            Images and videos for this project are coming soon.
                        </div>
                    )}
                </div>
            </section>
        </main>
    );
}
