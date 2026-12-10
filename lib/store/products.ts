// Server-side product catalogue. Prices live here (never trust a price sent by the browser).

export type Product = {
    id: string;
    projectSlug: string;
    name: string;
    description: string;
    /** Price in South African rand, e.g. "38.00". */
    amount: string;
    /** Object key of the full game build inside the private R2 bucket. */
    fileKey: string;
};

export const products: Product[] = [
    {
        id: "dimension-walker-full",
        projectSlug: "dimension-walker",
        name: "THE DIMENSION WALKER - Full Game",
        description: "Full game unlock (all levels). Levels 1-3 stay free.",
        amount: "38.00",
        fileKey: process.env.DIMENSION_WALKER_FILE_KEY || "dimension-walker/TheDimensionWalker-Full.zip",
    },
];

export function getProduct(id: string) {
    return products.find((product) => product.id === id);
}

export function getProductForProject(slug: string) {
    return products.find((product) => product.projectSlug === slug);
}
