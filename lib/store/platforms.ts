export const desktopPlatforms = ["windows", "macos", "linux"] as const;
export type DesktopPlatform = (typeof desktopPlatforms)[number];

export const platformLabels: Record<DesktopPlatform, string> = {
    windows: "Windows (64-bit)",
    macos: "macOS",
    linux: "Linux (64-bit)",
};

export function isDesktopPlatform(value: string): value is DesktopPlatform {
    return desktopPlatforms.some((platform) => platform === value);
}

export function detectDesktopPlatform(userAgent: string): DesktopPlatform | null {
    if (/Android|iPhone|iPad|iPod|CrOS/i.test(userAgent)) return null;
    if (/Windows NT/i.test(userAgent)) return "windows";
    if (/Macintosh/i.test(userAgent)) return "macos";
    if (/Linux/i.test(userAgent)) return "linux";
    return null;
}
