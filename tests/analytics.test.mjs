import assert from "node:assert/strict";
import test from "node:test";
import { analyticsEventSchema, validAnalyticsSubject } from "../lib/analytics-events.ts";

const visitorId = "11111111-1111-4111-8111-111111111111";
const projects = [{
    slug: "demo-game",
    playUrl: "https://demo.example.com",
    media: ["/cover.webp", "/video.mp4"],
    mediaVideos: { "/cover.webp": "/paired.mp4" },
}, {
    slug: "no-demo",
    playUrl: "",
    media: [],
}];

test("accepts only anonymous, known analytics event fields", () => {
    assert.equal(analyticsEventSchema.safeParse({ kind: "visit", subject: "website", visitorId }).success, true);
    for (const extra of [{ email: "not-collected@example.com" }, { ip: "127.0.0.1" }]) {
        assert.equal(analyticsEventSchema.safeParse({ kind: "visit", subject: "website", visitorId, ...extra }).success, false);
    }
    assert.equal(analyticsEventSchema.safeParse({ kind: "purchase", subject: "website", visitorId }).success, false);
    assert.equal(analyticsEventSchema.safeParse({ kind: "video", subject: "/video.mp4", visitorId: "invalid" }).success, false);
});

test("records only existing demos and published direct or paired videos", () => {
    const valid = (kind, subject) => validAnalyticsSubject({ kind, subject, visitorId }, projects);
    assert.equal(valid("visit", "website"), true);
    assert.equal(valid("visit", "/store/thank-you?token=private"), false);
    assert.equal(valid("demo", "demo-game"), true);
    assert.equal(valid("demo", "no-demo"), false);
    assert.equal(valid("demo", "missing"), false);
    for (const src of ["/paired.mp4", "/video.mp4"]) assert.equal(valid("video", src), true);
    for (const src of ["/cover.webp", "https://unrelated.example/video.mp4", "/old.mp4"]) {
        assert.equal(valid("video", src), false);
    }
});
