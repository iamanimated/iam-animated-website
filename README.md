This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Private website editor

The Dimension Walker project page embeds its free stages 1-3 demo from
`https://dimension-walker-demo.vercel.app`. This is a separate, single-threaded
Godot Web export, not the Windows executable or paid full-game build. Its
completion-screen purchase button can open the website in a new tab; popup
permissions are enabled only for this project's official demo URL. To replace
the demo, deploy the complete matching Web export to the `dimension-walker-demo`
Vercel project. Keep the paid game in private storage.

Paid buyers can choose among configured desktop downloads on their order page.
The existing `DIMENSION_WALKER_FILE_KEY` remains the Windows build. Add
`DIMENSION_WALKER_MACOS_FILE_KEY` and `DIMENSION_WALKER_LINUX_FILE_KEY` only
after uploading and testing those builds in the private R2 bucket; these values
are object keys, not public URLs. Each purchase grants access to every
configured version. Browser detection is only a suggestion.

The Linux release is `TheDimensionWalker-Linux-x86_64.zip` in the private
`dimension-walker-files` bucket. It includes the x86-64 executable and its
README, with executable permissions recorded in the ZIP. The same R38 purchase
unlocks Windows and Linux; macOS remains unavailable until its build is ready.
Changing production download keys requires a new Vercel deployment.

Run `npm run website-admin` and open [http://127.0.0.1:4179](http://127.0.0.1:4179) on this PC. Sign in with the admin account from the separate **IAM ANIMATED Website** Supabase project. The tool listens only on loopback; protect your Windows account and do not share your browser session.

The editor changes project cards and their media, not the homepage panels. In a project card, use **Upload images and videos from PC** to select files, then use **Add video** next to a cover image to upload its video. Visitors can click that cover to play its video. Remove items with the adjacent **Remove** button. Uploads use the website project's public `website-media` bucket (50 MB per file). Save or publish after uploading. Public files can be accessed by anyone with their links, even after removal from a card. Do not upload paid games or confidential files there. A Godot web build needs separate HTTPS web hosting; enter its address in the project editor to offer an embedded player and a separate link. The game host must support embedding and the export's browser requirements.

**Save draft** only updates `content/website.json` on this PC. **Publish website** saves the draft first, then creates a commit containing only that file and pushes it to `origin/main`, after checking that local and remote `main` match and that the file has no staged changes. The hosting provider must then build and deploy the commit. If publishing fails, the draft remains saved locally; if the push fails after a commit, review Git before retrying.

Before the first publish, review and deploy the website/editor code and content file. This repository currently also contains separate unpublished store work; do not include it without reviewing it. The editor will not commit an untracked content file. Configure the local-only `website-admin/config.local.json` with the website project URL, publishable key, and administrator user ID; never use a Supabase secret/service-role key. The bucket must be public for media playback, while its insert policy must restrict uploads to that administrator. The local configuration file is ignored by Git.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

The homepage project showcase groups 2D games and 3D games into separate collection cards with numbered project links, without descriptions. Full descriptions remain in the gallery and individual project pages.

## Private audience dashboard

The local website admin includes all-time visitors, demo launchers, video viewers,
confirmed live game buyers, a 30-day UTC daily breakdown, and audience per video.
Visitors are estimated using a random browser ID, only after opting in through
the website's audience-statistics banner. Privacy settings at the bottom of the
site allow withdrawal. Events contain no email, name, IP address or page query
strings. Audience data starts when enabled; previous traffic cannot be recovered.
Different browsers/devices count separately. Demo launch requests are not proof
of gameplay; direct visits to the separate demo host are not included. Videos
count only after the media element starts playback. Repeat plays by the same
browser/video/day are deduplicated.

Run `supabase/migrations/20261216_website_analytics.sql` in the same Supabase
project as `store_orders`. Then register the existing local website admin using
`insert into public.website_analytics_admins (user_id) values ('ADMIN_USER_UUID') on conflict do nothing;`,
substituting `adminUserId` from the ignored local admin configuration. Do not put
passwords or service-role keys in that configuration or browser code. The site's
existing server-only store Supabase credentials write analytics; the signed-in
local admin reads only aggregate totals through `website_dashboard()`. Other
accounts cannot call this function and no client can read raw events/orders.
Buyer counts use distinct normalized purchase emails on `paid`, `live` Dimension
Walker orders (including older confirmed orders). Repeat purchases count once
per email; the total number of paid orders is shown separately.

Restart `npm run website-admin` after updating its files. Dashboard failures show
an explicit error instead of misleading zeroes. Refresh statistics to fetch new
totals. The dashboard neither changes payment confirmation nor grants downloads.

## Upcoming game wishlists

The homepage lists the four upcoming games in `lib/wishlist.ts`. Visitors can
submit an email with explicit consent to record interest; there is no payment,
email verification, automatic notification, or public subscriber list. Duplicate
game/email pairs count once, but submissions may include false addresses. The
signed-in local admin sees per-game counts. To remove an address when requested,
use the website Supabase SQL Editor with a parameterized query or safely quoted
email to delete its matching rows from `public.website_wishlists`; never expose
the list publicly. Remove only the requested game(s). Emails are retained until
removal is requested; the form links to the site's contact email for requests.

Run `supabase/migrations/20261216_wishlist.sql` in the website Supabase project
after the audience dashboard migration. The existing website service role calls
the private join function; no public role can read addresses or write directly.
The signed-in website admin can read counts only. Requests are rate-limited per
Vercel-provided client IP using a daily HMAC identifier; raw IPs are not stored.
The join endpoint requires Vercel's trusted client IP header and therefore needs
an explicit test header when testing locally. Restart the local admin after
updating it. Release emails require a separate verified opt-in and delivery
system before they can be enabled; do not send messages from these unverified
submissions.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
