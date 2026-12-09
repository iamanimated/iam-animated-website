import "server-only";

import { createHash } from "node:crypto";
import { promises as dns } from "node:dns";

/**
 * Payfast custom integration helpers.
 * Docs: https://developers.payfast.co.za/docs
 *
 * PAYFAST_MODE defaults to "sandbox" (test money). Use your OWN free sandbox account
 * from https://sandbox.payfast.co.za so the passphrase is known and ITNs can be verified.
 */

export type PayfastConfig = {
    mode: "sandbox" | "live";
    merchantId: string;
    merchantKey: string;
    passphrase: string;
    processUrl: string;
    validateUrl: string;
};

export function payfastConfigured() {
    return Boolean(process.env.PAYFAST_MERCHANT_ID && process.env.PAYFAST_MERCHANT_KEY && process.env.PAYFAST_PASSPHRASE);
}

export function getPayfastConfig(): PayfastConfig {
    const mode = process.env.PAYFAST_MODE === "live" ? "live" : "sandbox";
    const host = mode === "live" ? "https://www.payfast.co.za" : "https://sandbox.payfast.co.za";

    const merchantId = process.env.PAYFAST_MERCHANT_ID?.trim() || "";
    const merchantKey = process.env.PAYFAST_MERCHANT_KEY?.trim() || "";
    const passphrase = process.env.PAYFAST_PASSPHRASE?.trim() || "";

    if (!merchantId || !merchantKey || !passphrase) {
        throw new Error("Payfast needs PAYFAST_MERCHANT_ID, PAYFAST_MERCHANT_KEY and PAYFAST_PASSPHRASE.");
    }

    return {
        mode,
        merchantId,
        merchantKey,
        passphrase,
        processUrl: `${host}/eng/process`,
        validateUrl: `${host}/eng/query/validate`,
    };
}

/** Same output as PHP urlencode(): uppercase hex escapes and spaces as "+". */
export function phpUrlencode(value: string) {
    return encodeURIComponent(value)
        .replace(/[!'()*~]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`)
        .replace(/%20/g, "+");
}

function md5(value: string) {
    return createHash("md5").update(value).digest("hex");
}

/** Field order Payfast uses for checkout signatures (not alphabetical). */
const CHECKOUT_FIELD_ORDER = [
    "merchant_id",
    "merchant_key",
    "return_url",
    "cancel_url",
    "notify_url",
    "fica_id",
    "name_first",
    "name_last",
    "email_address",
    "cell_number",
    "m_payment_id",
    "amount",
    "item_name",
    "item_description",
    "custom_int1",
    "custom_int2",
    "custom_int3",
    "custom_int4",
    "custom_int5",
    "custom_str1",
    "custom_str2",
    "custom_str3",
    "custom_str4",
    "custom_str5",
    "email_confirmation",
    "confirmation_address",
    "payment_method",
] as const;

export type CheckoutField = (typeof CHECKOUT_FIELD_ORDER)[number];

export function buildCheckoutFields(input: Partial<Record<CheckoutField, string>>, config = getPayfastConfig()) {
    const data: Partial<Record<CheckoutField, string>> = {
        ...input,
        merchant_id: config.merchantId,
        merchant_key: config.merchantKey,
    };

    const ordered: [string, string][] = [];
    for (const key of CHECKOUT_FIELD_ORDER) {
        const value = data[key]?.trim();
        if (value) ordered.push([key, value]);
    }

    let paramString = ordered.map(([key, value]) => `${key}=${phpUrlencode(value)}`).join("&");
    if (config.passphrase) paramString += `&passphrase=${phpUrlencode(config.passphrase.trim())}`;

    return {
        action: config.processUrl,
        fields: [...ordered, ["signature", md5(paramString)]] as [string, string][],
    };
}

/** Builds the ITN parameter string from fields in the order Payfast posted them, stopping at "signature". */
export function itnParamString(entries: [string, string][]) {
    const parts: string[] = [];
    for (const [key, value] of entries) {
        if (key === "signature") break;
        parts.push(`${key}=${phpUrlencode(value)}`);
    }
    return parts.join("&");
}

export function itnSignatureValid(entries: [string, string][], config = getPayfastConfig()) {
    const posted = entries.find(([key]) => key === "signature")?.[1];
    if (!posted) return false;
    let paramString = itnParamString(entries);
    if (config.passphrase) paramString += `&passphrase=${phpUrlencode(config.passphrase.trim())}`;
    return md5(paramString) === posted.toLowerCase();
}

const PAYFAST_HOSTS = ["www.payfast.co.za", "w1w.payfast.co.za", "w2w.payfast.co.za", "sandbox.payfast.co.za"];

export async function isPayfastIp(ip: string | null) {
    if (!ip) return false;
    const results = await Promise.allSettled(PAYFAST_HOSTS.map((host) => dns.resolve4(host)));
    const valid = new Set(results.flatMap((result) => (result.status === "fulfilled" ? result.value : [])));
    return valid.has(ip);
}

export function amountMatches(expected: string, received: string | undefined) {
    if (!received) return false;
    return Math.abs(Number(expected) - Number(received)) <= 0.01;
}

/** Server-to-server confirmation. Payfast replies with exactly "VALID". */
export async function confirmWithPayfast(paramString: string, config = getPayfastConfig()) {
    const response = await fetch(config.validateUrl, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: paramString,
        cache: "no-store",
    });
    const text = (await response.text()).trim();
    return text === "VALID";
}
