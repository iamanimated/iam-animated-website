# IAM ANIMATED Store – Payfast checkout (test mode first)

Sells **THE DIMENSION WALKER – Full Game** for **R38**. Levels 1–3 stay free.

## How it works
1. Buyer enters an email on `/projects/dimension-walker` and taps **Buy full game – R38**.
2. `/api/checkout` creates a `pending` order in Supabase and sends the buyer to Payfast with a signed form.
3. Payfast posts an ITN to `/api/payfast/notify`. The server checks the signature, Payfast IP, amount, and asks Payfast to confirm (`VALID`). Only then is the order marked `paid` and a licence key (`DW-XXXX-XXXX-XXXX`) is created.
4. Buyer returns to `/store/thank-you`, sees the licence key and a **Download** button.
5. `/api/download` gives a 1-hour private link to the game file in a **private** Cloudflare R2 bucket.

## Setup checklist
1. **Payfast sandbox account** – sign up free at https://sandbox.payfast.co.za. Under Settings, set a passphrase. Note Merchant ID and Merchant Key.
2. **Supabase** – SQL Editor → run `supabase/migrations/20261209_store_orders.sql`. Copy the `service_role` key (Project Settings → API). Keep it secret.
3. **Cloudflare R2** – create a private bucket, upload the full game zip, create an R2 API token (Object Read only).
4. **Vercel → Settings → Environment Variables** – add the values from `.env.example`. Never put them in this repo (it is public).
5. **Vercel Deployment Protection** – Payfast must be able to reach `/api/payfast/notify`. Test on production, or turn protection off for previews while testing.
6. Test with sandbox payments. When happy: set `PAYFAST_MODE=live` and swap in the live Merchant ID, Key and passphrase.
