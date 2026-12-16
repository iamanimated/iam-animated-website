import http from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const contentPath = path.join(root, "content", "website.json");
const configPath = path.join(__dirname, "config.local.json");
const port = 4179;
const origin = `http://127.0.0.1:${port}`;
const bucket = "website-media";
const maxUpload = 50 * 1024 * 1024;
const sessions = new Map();
const gitEnv = { ...process.env, GIT_TERMINAL_PROMPT: "0" };

const text = z.string().trim().min(1).max(4000);
const safeWebUrl = z.string().max(2048).refine((value) => {
    if (!value) return true;
    try {
        const url = new URL(value);
        return url.protocol === "https:" && !url.username && !url.password;
    } catch {
        return false;
    }
}, "Use a valid HTTPS URL.");

const projectSchema = z.object({
    slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    title: text,
    category: text,
    description: text,
    media: z.array(z.string().max(2048)).max(100),
    mediaVideos: z.record(z.string().max(2048), z.string().max(2048)).default({}),
    downloadUrl: safeWebUrl,
    playUrl: safeWebUrl,
}).strict();
const contentSchema = z.object({
    heroDescription: text,
    aboutTitle: text,
    aboutDescription: text,
    storeTitle: text,
    storeDescription: text,
    projects: z.array(projectSchema).min(1).max(50),
}).strict();

const types = {
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    webp: "image/webp",
    gif: "image/gif",
    mp4: "video/mp4",
    webm: "video/webm",
    mov: "video/quicktime",
    apk: "application/vnd.android.package-archive",
};

function reply(res, status, body) {
    res.writeHead(status, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
    });
    res.end(JSON.stringify(body));
}

async function body(req, limit) {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
        size += chunk.length;
        if (size > limit) throw new Error("File or request is too large.");
        chunks.push(chunk);
    }
    return Buffer.concat(chunks);
}

function git(...args) {
    return execFileSync("git", args, {
        cwd: root,
        env: gitEnv,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
        timeout: 60000,
    }).trim();
}

function hash(bytes) {
    return createHash("sha256").update(bytes).digest("hex");
}

function validateContent(value, previous, config) {
    const parsed = contentSchema.parse(value);
    for (const key of ["heroDescription", "aboutTitle", "aboutDescription", "storeTitle", "storeDescription"]) {
        if (value[key] !== previous[key]) {
            throw new Error("Homepage panel content cannot be changed in the editor.");
        }
        parsed[key] = previous[key];
    }
    if (parsed.projects.length !== previous.projects.length ||
        parsed.projects.some((project, i) => project.slug !== previous.projects[i].slug)) {
        throw new Error("Project identities cannot be changed in the editor.");
    }
    const storagePrefix = `${config.supabaseUrl}/storage/v1/object/public/${bucket}/`;
    for (const project of parsed.projects) {
        for (const media of project.media) {
            if (!/^\/images\/[a-zA-Z0-9_.-]+$/.test(media) && !media.startsWith(storagePrefix)) {
                throw new Error("Media must be an existing site image or an upload from the website project.");
            }
            for (const [cover, video] of Object.entries(project.mediaVideos)) {
                if (!project.media.includes(cover) || /\.(mp4|webm|mov)(?:[?#]|$)/i.test(cover) ||
                    !video.startsWith(storagePrefix) || !/\.(mp4|webm|mov)$/i.test(video)) {
                    throw new Error("Each video must be an uploaded video paired with a project image.");
                }
            }
        }
        if (project.downloadUrl && !project.downloadUrl.startsWith(storagePrefix)) {
            throw new Error("Android downloads must be uploaded to the website project.");
        }
    }
    return parsed;
}

async function requireSession(req, config) {
    const token = (req.headers.cookie || "").match(/(?:^|; )website_admin=([a-f0-9]{64})(?:;|$)/)?.[1];
    const session = token && sessions.get(token);
    if (!session) return null;
    if (session.expiresAt <= Date.now()) {
        sessions.delete(token);
        return null;
    }
    const { data, error } = await session.client.auth.getUser();
    if (error || data.user?.id !== config.adminUserId) {
        sessions.delete(token);
        return null;
    }
    return session.client;
}

function checkGitReady() {
    try {
        git("ls-files", "--error-unmatch", "--", "content/website.json");
    } catch {
        throw new Error("The website editor and content must first be reviewed, committed and deployed. No changes were published.");
    }
    if (git("branch", "--show-current") !== "main") throw new Error("Switch to the main branch before publishing.");
    if (git("rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{upstream}") !== "origin/main") {
        throw new Error("The main branch must track origin/main.");
    }
    try {
        git("diff", "--cached", "--quiet", "--", "content/website.json");
    } catch {
        throw new Error("The website content file already has staged changes; review them before publishing.");
    }
    git("var", "GIT_AUTHOR_IDENT");
    git("var", "GIT_COMMITTER_IDENT");
    git("fetch", "--no-tags", "origin", "main");
    if (git("rev-parse", "HEAD") !== git("rev-parse", "refs/remotes/origin/main")) {
        throw new Error("Local main and origin/main differ. Review and synchronize them before publishing.");
    }
}

async function main() {
    let config;
    try {
        config = JSON.parse(await readFile(configPath, "utf8"));
        if (!config.supabaseUrl?.startsWith("https://") || !config.publishableKey || !config.adminUserId) {
            throw new Error("Missing website Supabase settings.");
        }
    } catch (error) {
        console.error("Website admin configuration error:", error.message);
        process.exitCode = 1;
        return;
    }

    let saving = false;
    const server = http.createServer(async (req, res) => {
        try {
            if (req.headers.host !== `127.0.0.1:${port}`) return reply(res, 403, { error: "Invalid host." });
            if (req.method !== "GET" && req.headers.origin !== origin) {
                return reply(res, 403, { error: "Invalid request origin." });
            }
            const url = new URL(req.url, origin);
            if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/ui.js")) {
                const file = url.pathname === "/" ? "index.html" : "ui.js";
                const content = await readFile(path.join(__dirname, file));
                res.writeHead(200, {
                    "Content-Type": file.endsWith(".js") ? "text/javascript; charset=utf-8" : "text/html; charset=utf-8",
                    "Cache-Control": "no-store",
                    "X-Content-Type-Options": "nosniff",
                    "Content-Security-Policy": `default-src 'self'; img-src 'self' ${new URL(config.supabaseUrl).origin}; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'`,
                    "Referrer-Policy": "no-referrer",
                });
                return res.end(content);
            }
            if (req.method === "POST" && url.pathname === "/api/login") {
                const credentials = z.object({ email: z.string().email().max(254), password: z.string().min(1).max(1024) }).strict()
                    .parse(JSON.parse((await body(req, 4096)).toString()));
                const client = createClient(config.supabaseUrl, config.publishableKey, {
                    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
                });
                const { data, error } = await client.auth.signInWithPassword(credentials);
                if (error || data.user?.id !== config.adminUserId) {
                    await client.auth.signOut({ scope: "local" });
                    return reply(res, 401, { error: "Sign-in failed or this account is not the website admin." });
                }
                const token = randomBytes(32).toString("hex");
                sessions.set(token, { client, expiresAt: Date.now() + 60 * 60 * 1000 });
                res.setHeader("Set-Cookie", `website_admin=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=3600`);
                return reply(res, 200, { ok: true });
            }
            const client = await requireSession(req, config);
            if (!client) return reply(res, 401, { error: "Sign in as the website admin." });
            if (req.method === "POST" && url.pathname === "/api/logout") {
                const token = (req.headers.cookie || "").match(/(?:^|; )website_admin=([a-f0-9]{64})(?:;|$)/)?.[1];
                if (token) sessions.delete(token);
                await client.auth.signOut({ scope: "local" });
                res.setHeader("Set-Cookie", "website_admin=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0");
                return reply(res, 200, { ok: true });
            }
            if (req.method === "GET" && url.pathname === "/api/content") {
                const data = await readFile(contentPath);
                return reply(res, 200, { content: JSON.parse(data), revision: hash(data) });
            }
            if (req.method === "GET" && url.pathname === "/api/dashboard") {
                const { data, error } = await client.rpc("website_dashboard");
                if (error) {
                    console.error("Website dashboard error:", error.message);
                    return reply(res, 503, { error: "Dashboard unavailable. Check the analytics migration and website admin registration in Supabase." });
                }
                return reply(res, 200, data);
            }
            if (req.method === "GET" && url.pathname === "/api/wishlist-counts") {
                const { data, error } = await client.rpc("website_wishlist_counts");
                if (error) {
                    console.error("Wishlist dashboard error:", error.message);
                    return reply(res, 503, { error: "Wishlist counts unavailable. Check the wishlist database setup." });
                }
                return reply(res, 200, data);
            }
            if (req.method === "POST" && url.pathname === "/api/upload") {
                const ext = (url.searchParams.get("ext") || "").toLowerCase();
                if (!Object.hasOwn(types, ext)) return reply(res, 400, { error: "Unsupported file type." });
                const bytes = await body(req, maxUpload);
                if (!bytes.length) return reply(res, 400, { error: "The selected file is empty." });
                const objectPath = `${randomUUID()}.${ext}`;
                const { error } = await client.storage.from(bucket).upload(objectPath, bytes, {
                    contentType: types[ext],
                    upsert: false,
                });
                if (error) throw new Error(`Upload failed: ${error.message}`);
                const { data } = client.storage.from(bucket).getPublicUrl(objectPath);
                return reply(res, 200, { url: data.publicUrl, kind: ext === "apk" ? "apk" : "media" });
            }
            if (req.method === "POST" && (url.pathname === "/api/save" || url.pathname === "/api/publish")) {
                if (saving) return reply(res, 409, { error: "Another save is in progress. Try again." });
                saving = true;
                try {
                    const input = JSON.parse((await body(req, 1024 * 1024)).toString());
                    const previousBytes = await readFile(contentPath);
                    if (input.revision !== hash(previousBytes)) {
                        return reply(res, 409, { error: "Content changed outside the editor. Reload before saving." });
                    }
                    const content = validateContent(input.content, JSON.parse(previousBytes), config);
                    const nextBytes = Buffer.from(`${JSON.stringify(content, null, 2)}\n`);
                    await writeFile(contentPath, nextBytes);
                    if (url.pathname === "/api/publish") {
                        try {
                            checkGitReady();
                            if (hash(previousBytes) === hash(nextBytes) && !git("status", "--porcelain", "--", "content/website.json")) {
                                return reply(res, 200, { revision: hash(nextBytes), message: "No changes to publish." });
                            }
                            git("commit", "--only", "-m", "Update website content", "-m", "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>", "--", "content/website.json");
                            git("push", "origin", "HEAD:refs/heads/main");
                        } catch (error) {
                            return reply(res, 409, { revision: hash(nextBytes), error: `Draft saved on this PC, but publishing failed: ${error.stderr?.toString().trim() || error.message}` });
                        }
                    }
                    return reply(res, 200, {
                        revision: hash(nextBytes),
                        message: url.pathname === "/api/publish" ? "Changes pushed. Your hosting provider must finish its deployment." : "Draft saved on this PC only.",
                    });
                } finally {
                    saving = false;
                }
            }
            return reply(res, 404, { error: "Not found." });
        } catch (error) {
            console.error("Website admin request failed:", error);
            return reply(res, 400, { error: error instanceof Error ? error.message : "Request failed." });
        }
    });
    server.listen(port, "127.0.0.1", () => console.log(`Website admin: ${origin}`));
}

void main();
