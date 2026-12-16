import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";

test("wishlist endpoint validates inputs, hides duplicates and reports failures", async () => {
    let responseMode = true;
    const calls = [];
    const mock = createServer(async (req, res) => {
        let body = "";
        for await (const chunk of req) body += chunk;
        calls.push({ path: req.url, body: JSON.parse(body) });
        res.writeHead(responseMode === "error" ? 500 : 200, { "Content-Type": "application/json" });
        res.end(JSON.stringify(responseMode === "error" ? { message: "mock failure" } : responseMode));
    });
    mock.listen(0, "127.0.0.1");
    await once(mock, "listening");
    const reserve = createServer();
    reserve.listen(0, "127.0.0.1");
    await once(reserve, "listening");
    const port = reserve.address().port;
    await new Promise((resolve) => reserve.close(resolve));
    const base = `http://127.0.0.1:${port}`;
    const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", String(port)], {
        cwd: fileURLToPath(new URL("..", import.meta.url)),
        env: { ...process.env, SUPABASE_URL: `http://127.0.0.1:${mock.address().port}`, SUPABASE_SERVICE_ROLE_KEY: "local-test-key" },
        stdio: "ignore",
    });
    const valid = { game: "zombie-outbreak", email: "Player@Example.com", consent: true };
    const post = (body, headers = {}) => fetch(`${base}/api/wishlist`, {
        method: "POST",
        headers: { Origin: base, "x-vercel-forwarded-for": "192.0.2.1", "Content-Type": "application/json", ...headers },
        body: typeof body === "string" ? body : JSON.stringify(body),
    });
    try {
        let ready = false;
        for (let i = 0; i < 50; i++) {
            try { await fetch(base); ready = true; break; }
            catch { await new Promise((resolve) => setTimeout(resolve, 200)); }
        }
        assert.ok(ready);
        assert.equal((await post(valid, { Origin: "https://unrelated.example" })).status, 403);
        assert.equal((await post("{")).status, 400);
        assert.equal((await post("x".repeat(2049))).status, 413);
        assert.equal((await post({ ...valid, consent: false })).status, 400);
        assert.equal((await post({ ...valid, game: "unknown" })).status, 400);
        assert.equal((await post(valid, { "x-vercel-forwarded-for": "fake" })).status, 503);
        assert.equal(calls.length, 0);
        const first = await post(valid);
        assert.equal(first.status, 200);
        const again = await post(valid);
        assert.deepEqual(await first.json(), await again.json());
        assert.equal(calls[0].body.p_email, "player@example.com");
        assert.equal(calls[0].body.p_game, "zombie-outbreak");
        assert.match(calls[0].body.p_source, /^[a-f0-9]{64}$/);
        assert.equal(calls[0].body.p_source, calls[1].body.p_source);
        assert.ok(!JSON.stringify(calls).includes("192.0.2.1"));
        responseMode = false;
        assert.equal((await post(valid)).status, 429);
        responseMode = "error";
        assert.equal((await post(valid)).status, 503);
    } finally {
        child.kill();
        await once(child, "exit");
        await new Promise((resolve) => mock.close(resolve));
    }
});
