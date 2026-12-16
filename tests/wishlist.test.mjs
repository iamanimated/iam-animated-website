import assert from "node:assert/strict";
import test from "node:test";
import { upcomingGames, wishlistSchema } from "../lib/wishlist.ts";

test("accepts each upcoming game with consent and normalizes email", () => {
    for (const game of upcomingGames) {
        const parsed = wishlistSchema.parse({ game: game.id, email: "  Player@Example.com ", consent: true });
        assert.equal(parsed.email, "player@example.com");
    }
});

test("rejects missing consent, invalid emails, unknown games and extra fields", () => {
    const valid = { game: upcomingGames[0].id, email: "player@example.com", consent: true };
    for (const change of [{ consent: false }, { consent: undefined }, { email: "invalid" }, { game: "not-a-game" }, { isAdmin: true }]) {
        assert.equal(wishlistSchema.safeParse({ ...valid, ...change }).success, false);
    }
});
