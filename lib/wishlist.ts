import { z } from "zod";

export const upcomingGames = [
    { id: "dimension-walker-continuation", title: "THE DIMENSION WALKER CONTINUATION", type: "2D GAME", project: "dimension-walker" },
    { id: "zombie-outbreak", title: "THE ZOMBIE OUTBREAK", type: "2D GAME", project: "zombie-outbreak" },
    { id: "dimension-walker-va", title: "THE DIMENSION WALKER VA", type: "3D GAME", project: "dimension-walker-va" },
    { id: "zombie-outbreak-va", title: "THE ZOMBIE OUTBREAK VA", type: "3D GAME", project: "zombie-outbreak-va" },
] as const;

export const wishlistSchema = z.object({
    game: z.string().refine((value) => upcomingGames.some((game) => game.id === value)),
    email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
    consent: z.literal(true),
}).strict();
