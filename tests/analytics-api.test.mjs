// Requires a completed `npm run build`. Uses a local mock, never production data.
import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";

test("analytics API validates origin and subjects and reports database failures", async () => {
    let databaseFailure = false;
    const writes = [];
    const mock = createServer(async (req, res) => {
        if (!req.url.startsWith("/rest/v1/website_analytics_events")) {
            res.writeHead(404).end();
            return;
        }
        let body = "";
        for await (const chunk of req) body += chunk;
        writes.push(JSON.parse(body));
        res.writeHead(databaseFailure ? 500 : 201, { "Content-Type": "application/json" });
        res.end(databaseFailure ? JSON.stringify({ message: "Test database unavailable" }) : "");
    });
    mock.listen(0, "127.0.0.1");
    await once(mock, "listening");
    const reservation = createServer();
    reservation.listen(0, "127.0.0.1");
    await once(reservation, "listening");
    const port = reservation.address().port;
    await new Promise((resolve) => reservation.close(resolve));
    const base = `http://127.0.0.1:${port}`;
    const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", String(port)], {
        cwd: fileURLToPath(new URL("..", import.meta.url)),
        env: {
            ...process.env,
            SUPABASE_URL: `http://127.0.0.1:${mock.address().port}`,
            SUPABASE_SERVICE_ROLE_KEY: "local-test-key",
        },
        stdio: "ignore",
    });
    const event = { kind: "visit", subject: "website", visitorId: "11111111-1111-4111-8111-111111111111" };
    const post = (body, origin = base) => fetch(`${base}/api/analytics`, {
        method: "POST",
        headers: { origin, "Content-Type": "application/json" },
        body: typeof body === "string" ? body : JSON.stringify(body),
    });
    try {
        let ready = false;
        for (let i = 0; i < 50; i++) {
            try {
                await fetch(base);
                ready = true;
                break;
            } catch {
                await new Promise((resolve) => setTimeout(resolve, 200));
            }
        }
        assert.ok(ready, "test server did not start");
        assert.equal((await post(event, "https://unrelated.example")).status, 403);
        const malformed = await post("{");
        assert.equal(malformed.status, 400, `${base}: ${await malformed.text()}`);
        assert.equal((await post("x".repeat(4097))).status, 413);
        assert.equal((await post({ ...event, kind: "purchase" })).status, 400);
        assert.equal((await post({ ...event, email: "not-collected@example.invalid" })).status, 400);
        assert.equal((await post({ ...event, kind: "demo", subject: "missing-game" })).status, 400);
        assert.equal((await post({ ...event, kind: "video", subject: "https://unrelated.example/video.mp4" })).status, 400);
        assert.equal(writes.length, 0);
        assert.equal((await post(event)).status, 204);
        assert.deepEqual(writes[0], { kind: "visit", subject: "website", visitor_id: event.visitorId });
        assert.equal((await post({ ...event, kind: "demo", subject: "dimension-walker" })).status, 204);
        assert.equal((await post({ ...event, kind: "video", subject: "/gameplay/stage-1.mp4" })).status, 204);
        databaseFailure = true;
        assert.equal((await post(event)).status, 503);
    } finally {
        child.kill();
        await once(child, "exit");
        await new Promise((resolve) => mock.close(resolve));
    }
});
