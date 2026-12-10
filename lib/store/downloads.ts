import "server-only";

import { AwsClient } from "aws4fetch";

/**
 * Private download links from a Cloudflare R2 bucket (S3-compatible presigned URLs).
 * The full game must live in a PRIVATE bucket, never in the public Supabase media folder.
 */

export function downloadsConfigured() {
    return Boolean(
        process.env.R2_ACCOUNT_ID && process.env.R2_ACCESS_KEY_ID && process.env.R2_SECRET_ACCESS_KEY && process.env.R2_BUCKET,
    );
}

/** Accepts either the plain Cloudflare Account ID or the full "https://<id>.r2.cloudflarestorage.com" endpoint. */
function r2AccountId() {
    return (process.env.R2_ACCOUNT_ID ?? "")
        .trim()
        .replace(/^https?:\/\//i, "")
        .replace(/\.r2\.cloudflarestorage\.com.*$/i, "")
        .replace(/\/.*$/, "");
}

export async function createDownloadUrl(fileKey: string, expiresInSeconds = 60 * 60) {
    if (!downloadsConfigured()) return null;

    const r2 = new AwsClient({
        accessKeyId: process.env.R2_ACCESS_KEY_ID!,
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
        service: "s3",
        region: "auto",
    });

    const key = fileKey.split("/").map(encodeURIComponent).join("/");
    const url = new URL(`https://${r2AccountId()}.r2.cloudflarestorage.com/${process.env.R2_BUCKET}/${key}`);
    url.searchParams.set("X-Amz-Expires", String(expiresInSeconds));

    const signed = await r2.sign(new Request(url, { method: "GET" }), { aws: { signQuery: true } });
    return signed.url;
}
