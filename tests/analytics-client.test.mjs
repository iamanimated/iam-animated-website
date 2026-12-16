import assert from "node:assert/strict";
import test from "node:test";
import { setAnalyticsConsent, trackAnalytics } from "../lib/analytics-client.ts";

test("requires consent, deduplicates events, retries failures and respects withdrawal", async () => {
    const saved = new Map();
    const requests = [];
    const original = {
        fetch: globalThis.fetch,
        localStorage: globalThis.localStorage,
        window: globalThis.window,
        warn: console.warn,
    };
    const warnings = [];
    let fail = false;
    globalThis.localStorage = {
        getItem: (key) => saved.get(key) ?? null,
        setItem: (key, value) => saved.set(key, value),
        removeItem: (key) => saved.delete(key),
    };
    globalThis.window = new EventTarget();
    globalThis.fetch = async (_url, options) => {
        requests.push(JSON.parse(options.body));
        return { ok: !fail, status: fail ? 503 : 204 };
    };
    console.warn = (...args) => warnings.push(args);
    try {
        await trackAnalytics("visit", "website");
        assert.equal(requests.length, 0);
        setAnalyticsConsent(false);
        await trackAnalytics("demo", "dimension-walker");
        assert.equal(requests.length, 0);
        setAnalyticsConsent(true);
        await trackAnalytics("visit", "website");
        await trackAnalytics("visit", "website");
        assert.equal(requests.length, 1);
        const visitorId = requests[0].visitorId;
        assert.match(visitorId, /^[0-9a-f-]{36}$/);
        assert.deepEqual(Object.keys(requests[0]).sort(), ["kind", "subject", "visitorId"]);

        fail = true;
        await trackAnalytics("video", "/stage-1.mp4");
        assert.equal(warnings.length, 1);
        fail = false;
        await trackAnalytics("video", "/stage-1.mp4");
        assert.equal(requests.length, 3);
        assert.equal(requests[2].visitorId, visitorId);
        setAnalyticsConsent(false);
        await trackAnalytics("demo", "dimension-walker");
        assert.equal(requests.length, 3);
        assert.equal(saved.has("iam-analytics-visitor"), false);

        setAnalyticsConsent(true);
        globalThis.localStorage.setItem = () => { throw new Error("Storage blocked"); };
        assert.equal(setAnalyticsConsent(false), false);
        await trackAnalytics("visit", "website");
        assert.equal(requests.length, 3, "withdrawal must work even when storage is blocked");
    } finally {
        globalThis.fetch = original.fetch;
        globalThis.localStorage = original.localStorage;
        globalThis.window = original.window;
        console.warn = original.warn;
    }
});
