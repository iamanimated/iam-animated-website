import website from "@/content/website.json";

export const projects: (typeof website.projects[number] & { mediaVideos?: Record<string, string> })[] = website.projects;
