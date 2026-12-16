"use client";

import Image from "next/image";
import { useState } from "react";
import { TrackedVideo } from "@/components/TrackedVideo";

export function MediaCover({ cover, video, title }: { cover: string; video: string; title: string }) {
    const [playing, setPlaying] = useState(false);

    return playing ? (
        <TrackedVideo src={video} autoPlay />
    ) : (
        <button type="button" onClick={() => setPlaying(true)} aria-label={`Play ${title}`} className="relative h-full w-full">
            <Image src={cover} alt="" fill unoptimized={cover.startsWith("https://")} className="object-cover" />
            <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center bg-black/20 text-5xl text-white">▶</span>
        </button>
    );
}
