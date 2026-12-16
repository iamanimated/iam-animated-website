import { z } from "zod";

export const analyticsEventSchema = z.object({
    kind: z.enum(["visit", "demo", "video"]),
    subject: z.string().min(1).max(2048),
    visitorId: z.uuid(),
}).strict();

type AnalyticsProject = {
    slug: string;
    playUrl: string;
    media: string[];
    mediaVideos?: Record<string, string | undefined>;
};

export function validAnalyticsSubject(
    event: z.infer<typeof analyticsEventSchema>,
    projects: AnalyticsProject[],
) {
    if (event.kind === "visit") return event.subject === "website";
    if (event.kind === "demo") {
        return projects.some((project) => project.slug === event.subject && Boolean(project.playUrl));
    }
    return projects.some((project) =>
        project.media.some((media) =>
            /\.(mp4|webm|mov)(?:[?#]|$)/i.test(media)
                ? media === event.subject
                : project.mediaVideos?.[media] === event.subject,
        ),
    );
}
