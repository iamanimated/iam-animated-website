import website from "@/content/website.json";

type Project = {
    slug: string;
    title: string;
    category: string;
    description: string;
    media: string[];
    mediaVideos?: Record<string, string | undefined>;
    downloadUrl: string;
    playUrl: string;
};

export const projects: Project[] = website.projects;
