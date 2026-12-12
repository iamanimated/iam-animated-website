// Server-side product catalogue. Prices live here (never trust a price sent by the browser).
import { desktopPlatforms, type DesktopPlatform } from "./platforms";

export type Product = {
    id: string;
    projectSlug: string;
    name: string;
    description: string;
    /** Price in South African rand, e.g. "38.00". */
    amount: string;
    /** Object keys of available builds inside the private R2 bucket. */
    fileKeys: Partial<Record<DesktopPlatform, string>>;
};

export const products: Product[] = [
    {
        id: "dimension-walker-full",
        projectSlug: "dimension-walker",
        name: "THE DIMENSION WALKER - Full Game",
        description: "Full game unlock (all levels). Levels 1-3 stay free.",
        amount: "38.00",
        fileKeys: {
            windows: process.env.DIMENSION_WALKER_FILE_KEY || "dimension-walker/TheDimensionWalker-Full.zip",
            macos: process.env.DIMENSION_WALKER_MACOS_FILE_KEY,
            linux: process.env.DIMENSION_WALKER_LINUX_FILE_KEY,
        },
    },
];

export function getProduct(id: string) {
    return products.find((product) => product.id === id);
}

export function getProductForProject(slug: string) {
    return products.find((product) => product.projectSlug === slug);
}

export function availablePlatforms(product: Product): DesktopPlatform[] {
    return desktopPlatforms.filter((platform) => Boolean(product.fileKeys[platform]));
}
