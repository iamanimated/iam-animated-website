"use client";

import { trackAnalytics } from "@/lib/analytics-client";

export function TrackedVideo({ src, autoPlay = false }: { src: string; autoPlay?: boolean }) {
    return (
        <video
            src={src}
            controls
            autoPlay={autoPlay}
            playsInline
            preload="metadata"
            onPlaying={() => { void trackAnalytics("video", src); }}
            className="h-full w-full object-contain"
        >
            Your browser does not support video playback.
        </video>
    );
}
