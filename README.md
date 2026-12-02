# FetchFume

Mobile-first perfume shop for Cambodia that also runs as a **Telegram Mini App**.
Products, banners and delivery settings come from a **Google Sheet**. Customers send their order to you on Telegram as a ready-made message.

- Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · zod · hosted on Vercel
- No database, no login, no admin panel, no API routes in v1
- English / Khmer, black-and-white editorial design

---

## Contents

1. [Quick start](#1-quick-start)
2. [Environment variables](#2-environment-variables)
3. [Google Sheet: publishing each tab as CSV](#3-google-sheet-publishing-each-tab-as-csv)
4. [Column guide](#4-column-guide)
5. [Photos, logo and payment QR](#5-photos-logo-and-payment-qr)
6. [How updates appear (ISR, about 5 minutes)](#6-how-updates-appear-isr-about-5-minutes)
7. [Things to fill in (placeholders)](#7-things-to-fill-in-placeholders)
8. [Deploy to Vercel](#8-deploy-to-vercel)
9. [Register as a Telegram Mini App (BotFather)](#9-register-as-a-telegram-mini-app-botfather)
10. [How ordering works](#10-how-ordering-works)
11. [Security: what was done and why](#11-security-what-was-done-and-why)
12. [Project structure](#12-project-structure)
13. [Tests and checks](#13-tests-and-checks)

---

## 1. Quick start

Requires Node.js 22.12+ (24 recommended).

```bash
npm install
cp .env.example .env.local     # USE_SAMPLE_DATA=true is already set
npm run dev                    # http://localhost:3000
```

With `USE_SAMPLE_DATA=true` the site uses the CSV files in `/sample-data` (5 placeholder perfumes, banners, settings), so you can try everything before the real Sheet exists.

Useful commands:

| Command | What it does |
| --- | --- |
| `npm run dev` | Local development server |
| `npm run build` then `npm start` | Production build and run locally |
| `npm test` | Unit tests (CSV parser, pricing, safety checks, order message) |
| `npm run typecheck` | TypeScript check |

---

## 2. Environment variables

Set these in `.env.local` for local work, and in **Vercel, under Project, Settings, Environment Variables** for the live site.

| Name | Example | Notes |
| --- | --- | --- |
| `PRODUCTS_CSV_URL` | `https://docs.google.com/spreadsheets/d/e/…/pub?gid=0&single=true&output=csv` | Published CSV link of the **Products** tab |
| `BANNERS_CSV_URL` | `…&gid=123…&output=csv` | Published CSV link of the **Banners** tab |
| `SETTINGS_CSV_URL` | `…&gid=456…&output=csv` | Published CSV link of the **Settings** tab |
| `USE_SAMPLE_DATA` | `true` / empty | `true` means use `/sample-data` instead of the Sheet. Leave empty in production. |

These are **server-only**. Never rename them with a `NEXT_PUBLIC_` prefix, because that would copy them into the code every visitor downloads. The browser never contacts Google: only Vercel's server reads the Sheet.

You don't need to set a site URL. Vercel provides it automatically (`VERCEL_PROJECT_PRODUCTION_URL`). For a custom domain, see `CUSTOM_DOMAIN` in `src/config.ts`.

---

## 3. Google Sheet: publishing each tab as CSV

1. Create one Google Sheet with **three tabs** named `Products`, `Banners` and `Settings`. The tab names don't matter to the code; the links do.
   - Tip: start from the files in `/sample-data`. In Google Sheets use **File, Import, Upload**, choose a CSV, then pick **Insert new sheet(s)**.
2. Row 1 of each tab must contain the **exact column names** from section 4. The column order doesn't matter, and extra columns are ignored.
3. For **each tab**, publish it as CSV:
   1. **File, Share, Publish to web**
   2. In the first dropdown choose the **tab** (for example `Products`), not "Entire document".
   3. In the second dropdown choose **Comma-separated values (.csv)**.
   4. Click **Publish** and copy the link. It ends in `output=csv`.
   5. Repeat for the other two tabs. Each tab gets its own link (with a different `gid=`).
4. Paste the three links into the environment variables from section 2.

> ⚠️ "Publish to web" makes those tabs readable by **anyone who has the link**. Only put public shop data in this Sheet: no customer details, costs or supplier info. Keep private notes in a different, unpublished spreadsheet.

---

## 4. Column guide

General rules for every tab:

- Every cell is treated as **plain text**. HTML or scripts typed into the Sheet are shown as text, never executed.
- Lists use the pipe character: `work|date_night`.
- Fixed values (tags) stay **in English** in the Sheet. The site shows them in English or Khmer. Case, spaces and dashes are forgiven (`Sold Out` = `sold_out`).
- Rows with problems are skipped or partly ignored, never crash the site. Each problem is written to the **Vercel logs** as a line starting with `[sheet:products] row 7: …`, using the same row numbers as in Google Sheets.

### Products tab: one row per perfume

| Column | Required | Values / format | What it does |
| --- | --- | --- | --- |
| `id` | **yes** | lowercase slug: `lattafa-asad` (letters, numbers, `-`/`_`) | Used in the URL `/product/lattafa-asad` and in carts. **Don't change it** once live, or saved carts drop the item. |
| `active` | **yes** | `TRUE` / `FALSE` | Anything other than `TRUE` hides the perfume completely, and its page returns "not found". |
| `sort_order` | no | number, e.g. `1`, `2`, `10` | Lowest first. Empty values go after numbered ones, sorted by name. |
| `name` | **yes** | text (max 120) | Perfume name. |
| `brand` | no | text | Shown above the name, used in search and the brand filter. |
| `type` | no | `designer` \| `clone` | Clones show "Inspired by …". |
| `inspired_by` | no | text | Original perfume a clone is inspired by (only shown for `clone`). |
| `gender` | no | `men` \| `women` \| `unisex` | Gender filter. |
| `price_10`, `price_20`, `price_30` | at least one price | plain USD number: `8`, `12.5` | Decant prices. **Empty = size not offered** (hidden). |
| `price_full` | " | USD number | Full bottle price. Empty = not offered. |
| `full_ml` | no | whole number, e.g. `100` | Shown as "Full box 100ml". |
| `sale_10`, `sale_20`, `sale_30`, `sale_full` | no | USD number | Promo price. **Only used if lower than the normal price**, otherwise ignored with a warning. When used, the site shows the old price struck through, the new price, and an automatic **Sale** badge. |
| `stock_decant` | no | `in_stock` \| `low` \| `sold_out` | Applies to 10/20/30ml. Empty = in stock. `low` adds a **Low stock** badge. |
| `stock_full` | no | same | Applies to the full box. |
| `badges` | no | `bestseller` \| `new` \| `limited` (list) | Manual badges. |
| `occasions` | no | `school` \| `work` \| `date_night` \| `clubbing` \| `special` \| `versatile` (list) | Occasion filter and details. |
| `scent_type` | no | `fresh` `citrus` `aquatic` `aromatic` `floral` `fruity` `woody` `spicy` `amber` `sweet` `gourmand` `leather` `oud` (list allowed) | Details. |
| `notes_top`, `notes_heart`, `notes_base` | no | free text list: `Bergamot\|Lemon` | Shown as small tags, searchable. |
| `weather` | no | `hot` \| `cool` \| `all_year` (list) | Details. |
| `time` | no | `day` \| `night` \| `day_night` | Details. |
| `longevity`, `projection` | no | whole number `1` to `5` | Shown as 5-segment bars with labels. |
| `description_en` | no | text (max 2000, line breaks OK) | Product description. |
| `description_km` | no | Khmer text | Shown in Khmer mode. If empty, the English description is shown. |
| `photo` | no | **filename only**: `lattafa-asad.jpg` | File in `/public/products/`. See section 5. Empty or unsafe gives a clean placeholder. |

**A row is skipped** if `id` is missing or invalid, `name` is empty, no size has a valid price, or the `id` duplicates an earlier row.
**Unknown tag values** (e.g. `occasions: beach`) are dropped with a warning; the rest of the row still works.
A size is **sold out** when its stock column says `sold_out`. It can't be added to the cart. If every offered size is sold out, the card is greyed out but still visible.

### Banners tab

| Column | Values | Notes |
| --- | --- | --- |
| `active` | `TRUE` / `FALSE` | Only `TRUE` rows are considered. |
| `type` | `bar` \| `hero` | `bar` = thin black strip at the very top (title only). `hero` = big banner on the home page. |
| `start`, `end` | `YYYY-MM-DD` or empty | Inclusive dates, Phnom Penh time. Empty = no limit. |
| `title_en`, `title_km` | text | Required (at least one). |
| `subtitle_en`, `subtitle_km` | text | Hero only. |
| `button_en`, `button_km` | text | Hero only. The button appears only if `link` is valid. |
| `link` | must start with `/` | Internal links only: `/?tag=sale`, `/?occasion=work`, `/product/lattafa-asad`. External links and `javascript:` are ignored. |
| `image` | filename only | Hero image from `/public/banners/` (optional). |

The site shows the **first** active row of each type (top to bottom) whose dates include **today in Phnom Penh**. The date check also runs in the visitor's browser, so banners switch on the right day even if the cached page is older.
No matching bar means no bar. No matching hero means the built-in default hero (copy in `src/content/default-hero.ts`).

**Useful filter links** for banners and sharing (they can be combined with `&`):

| Link | Shows |
| --- | --- |
| `/?tag=sale` | Perfumes on sale |
| `/?tag=bestseller` (`new`, `limited`) | Perfumes with that badge |
| `/?occasion=work,date_night` | Any of these occasions |
| `/?type=clone` · `/?gender=women` | Type / gender |
| `/?brand=Lattafa` | One brand (exact spelling) |
| `/?min=5&max=15` | "From" price between $5 and $15 |
| `/?q=vanilla` | Search |

### Settings tab (`key`, `value`)

| key | Default | Meaning |
| --- | --- | --- |
| `delivery_fee_phnom_penh` | `1.5` | Delivery fee in Phnom Penh (USD). |
| `free_delivery_over_phnom_penh` | *(empty)* | Free Phnom Penh delivery when the subtotal (after sale prices) is **at least** this amount. `0` = free for everyone. **Empty = never free.** |
| `delivery_fee_province_from` | `1.5` | Shown as "Delivery from $X, confirmed on Telegram". **Not added to the total.** |

Values must be non-negative numbers. Bad or missing values fall back to the defaults, with a warning in the logs.

---

## 5. Photos, logo and payment QR

Images are part of the code (the `/public` folder), not the Sheet. **Adding or changing an image needs a new deploy**: commit and push, and Vercel redeploys automatically.

| What | Where | Recommended |
| --- | --- | --- |
| Product photos | `public/products/<filename>` and put the filename in `photo` | JPG or WebP, **portrait 4:5** (e.g. 1200×1500), white or plain background |
| Hero banner images | `public/banners/<filename>` and put the filename in `image` | JPG/WebP, landscape 4:3 (e.g. 1600×1200) |
| Logo | `public/logo.png` (**placeholder now**) | Square PNG, at least 512×512. Also used as the browser icon. |
| Default share image | `public/og-default.png` (**placeholder now**) | 1200×630 PNG/JPG, used for home page links and products without a photo |
| KHQR code | `public/payment/khqr.png` (**placeholder now**) | Square PNG of your real ABA KHQR |

Filename rules: letters, numbers, `-`, `_` and `.` only, ending in `.jpg`, `.jpeg`, `.png`, `.webp` or `.avif` (e.g. `lattafa-asad.jpg`). No spaces, folders or `..`. Anything else is replaced with the placeholder.
Next.js automatically resizes and converts photos to modern formats (WebP/AVIF) for each screen size.

When a product link is shared in Telegram, the preview shows the **product photo**, name and "from" price.

---

## 6. How updates appear (ISR, about 5 minutes)

- Pages are pre-built and cached (fast, cheap, works even if Google is slow).
- After **5 minutes**, the next visitor triggers a background refresh: Vercel re-reads the Sheet and rebuilds the page. That visitor still gets the cached page instantly, and later visitors see the new data.
- So **Sheet changes appear within about 5 minutes**. Google itself can take a few extra minutes to update a published CSV, so allow up to ~10 minutes in the worst case.
- **New products** appear automatically (their pages are created on first visit). **New photos** need a deploy (section 5).
- **If the Sheet breaks** (unpublished, deleted, Google down, or every product row invalid), the refresh fails on purpose and the site **keeps showing the last good version**. Check the Vercel logs.
- If the very first deploy can't read the Sheet, the build stops with a clear error and Vercel keeps your previous deployment live. If no data has ever loaded, visitors see a friendly "We'll be right back" page.

Want a change live immediately? Redeploy in Vercel (**Deployments, ⋯, Redeploy**).

---

## 7. Things to fill in (placeholders)

Search the project for `TODO(owner)`:

| File | What |
| --- | --- |
| `src/config.ts` | `PAYMENT.abaNote` (ABA account name/number), `DEFAULT_LANG` (currently `"en"`), `CUSTOM_DOMAIN` (when you have one). Telegram username `fetchfume_only` and channel `https://t.me/FetchFume` are already set. |
| `public/logo.png`, `public/og-default.png`, `public/payment/khqr.png` | Replace the placeholder images. |
| `src/content/default-hero.ts` | Default hero copy. |
| `src/i18n/km.ts`, `src/i18n/labels.ts` | **Khmer translations need a native speaker's review.** Keep `{placeholders}` unchanged. |
| `src/i18n/en.ts` | English UI text (edit freely). |

Order and payment destinations live **only in `src/config.ts`**, never in the Sheet, so someone editing the Sheet can't redirect orders or payments.

---

## 8. Deploy to Vercel

1. Push this folder to a **private GitHub repository**. `.env.local` is git-ignored, so never commit real env files.
2. On [vercel.com](https://vercel.com): **Add New, Project**, then import the repository. The framework is detected as Next.js automatically; keep the defaults.
3. Before the first deploy, add the environment variables from section 2. Set them for the Production and Preview environments.
4. Click **Deploy**. The site appears at `https://<project>.vercel.app`.
5. Optional custom domain: **Project, Settings, Domains**. Then set `CUSTOM_DOMAIN` in `src/config.ts` so share previews use it.

Every push to the main branch redeploys automatically.

---

## 9. Register as a Telegram Mini App (BotFather)

The site works as a normal website **and** inside Telegram. In Telegram it calls `ready()` and `expand()`, respects the safe areas, shows Telegram's **Back** button on inner pages, and uses Telegram's **Main button** ("Checkout" on the cart, "Send order" on checkout). It keeps the FetchFume black/white design instead of Telegram's theme colors.

1. In Telegram, open **@BotFather**.
2. If you don't have a bot yet, send `/newbot` and follow the steps (e.g. `FetchFumeShopBot`). This bot is just the "door" to the shop; orders still go to **@fetchfume_only**.
3. **Main Mini App** (shows an "Open" button on the bot's profile): `/mybots`, choose your bot, then **Bot Settings, Configure Mini App, Enable Mini App**, and send your site URL, e.g. `https://<project>.vercel.app`. It must be `https://`.
4. **Menu button** (button next to the message field): `/mybots`, your bot, **Bot Settings, Menu Button, Configure menu button**. Send the same URL and a title like `Shop`.
5. Optionally, a direct link you can post in your channel: `https://t.me/<YourBot>?startapp`. Or create a named app with `/newapp` (you get `https://t.me/<YourBot>/<shortname>`).
6. Open the bot on your phone and tap the button to test.

If you later change domain, update the URL in BotFather too.

---

## 10. How ordering works

1. The customer adds perfumes and sizes to the cart. The cart is saved in their browser and keeps only id + size + quantity. Prices are always recalculated from the latest Sheet data, and items that became unavailable are removed with a notice.
2. At checkout they enter name, phone (Cambodian format), delivery area (Phnom Penh or a province), address/notes and payment choice (ABA/KHQR transfer or cash on delivery). **No money is taken on the website.**
3. **Send order on Telegram** creates an order number (`FF-YYMMDD-XXXX`), builds a plain-text English message (items, sale prices, subtotal, delivery, total, customer details, under Telegram's 4096-character limit), **copies it**, and opens the chat with **@fetchfume_only**. The customer just pastes and sends.
4. If copying is blocked (some Telegram versions do this), the message is shown in a box with a big **Copy** button and an **Open Telegram** button.
5. A confirmation screen shows the order number and payment instructions. For ABA, it shows your KHQR and the text: "Put your order number … in the transfer note, then send the payment screenshot on Telegram." The cart is cleared only when the customer taps **Done**.

---

## 11. Security: what was done and why

### ⚠️ The most important rule in v1

In v1 the **customer's browser builds the order message**. A technically skilled person could edit the message before sending it (for example, change a price or a total).
**Always check the items and total against your Sheet before accepting a KHQR payment or shipping.** Treat the message as a request, not proof of price.

When **ABA PayWay** is added later, the server must **recalculate the total itself** from the Sheet/database using `src/lib/pricing.ts`, and must **never trust any amount sent by the browser**. The code is already structured for this: see `src/server/README.md`.

### Measures in place

| Area | What was done | Why |
| --- | --- | --- |
| Sheet data is untrusted | Every row is validated with **zod** (`src/data/schemas.ts`): lengths capped, numbers and dates checked, unknown values dropped, bad rows skipped. | A typo or a malicious edit can't crash the site or inject anything. |
| No HTML injection | Everything is rendered as **plain text** by React. `dangerouslySetInnerHTML` is **not used anywhere**. | Text like `<script>` in the Sheet just appears as text. |
| Safe links | Banner links must start with `/` (`src/lib/safe.ts`). External URLs, `//host`, backslashes and `javascript:` are rejected. | A Sheet edit can't send visitors to a phishing site. |
| Safe filenames | Photo and banner names must match `letters/numbers/-/_/.` plus an image extension; no `/` or `..`. Otherwise the placeholder is used. | Prevents path tricks and loading files that aren't images. |
| Local images only | `next.config.ts` allows **no remote image domains**. | The image optimizer can't be abused to fetch other sites. |
| Customer input | Name/phone/address are length-limited, and **control characters and invisible text-direction tricks are stripped** before they go into the message. Phone is validated. | Keeps the order message clean and readable. |
| Order destination | Telegram username, channel and payment details live in `src/config.ts`, **not the Sheet**. | Editing the Sheet can't redirect orders or payments. |
| Server-only code | All Sheet reading lives in `src/data/` with `import "server-only"`, which makes the build fail if client code ever imports it. CSV URLs are server-only env vars (no `NEXT_PUBLIC_`). Verified: the built client files contain no env names or Google URLs. | Ready for real secrets (PayWay keys) later. |
| Fail safe | Failed Sheet loads throw instead of returning empty data, so a broken refresh never replaces good pages. Error messages never include the CSV URLs. | The shop doesn't go blank because of a Sheet mistake. |
| Browser storage | Every `localStorage` read/write is wrapped in try/catch, including the language script. Stored cart data is re-validated on load. | Works in private mode and strict webviews (in-memory cart, default language). |
| Security headers | Set for every page in `next.config.ts` (below). `X-Powered-By` is disabled. | Defense in depth against injection, clickjacking, sniffing and data leaks. |
| Dependencies | Exact versions are pinned in `package.json`, and **Dependabot** (`.github/dependabot.yml`) opens weekly update PRs. | Patches arrive quickly. |

### HTTP headers (final policy)

```
Content-Security-Policy:
  default-src 'self';
  script-src 'self' 'unsafe-inline' https://telegram.org;
  style-src 'self' 'unsafe-inline';
  img-src 'self' data: blob:;
  connect-src 'self';
  font-src 'self';
  object-src 'none';
  base-uri 'self';
  form-action 'self';
  frame-ancestors https://web.telegram.org https://*.telegram.org;
  upgrade-insecure-requests
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=()
Strict-Transport-Security: max-age=63072000; includeSubDomains
```

**CSP compromises, explained:**

- **`script-src 'unsafe-inline'`**: Next.js puts small inline `<script>` tags in every page to load the page data. The strict alternative (a random "nonce" per request) needs middleware and makes every page render on every visit, which would remove the static/ISR caching you asked for. The risk is low here because nothing from the Sheet or from customers is ever inserted as HTML, so there's no way to get an attacker's script into the page in the first place. Our own language script is a separate same-origin file (`/lang-init.js`), not inline.
- **`style-src 'unsafe-inline'`**: `next/image` and `next/font` use inline `style` attributes. Inline styles can't run code.
- **`https://telegram.org`**: the official Telegram Mini App script. No Google domains are needed because the Sheet is read only by the server, and fonts are self-hosted at build time.
- **`frame-ancestors`**: lets Telegram Web (web.telegram.org) show the shop in its frame, and blocks every other site from framing it (clickjacking). `X-Frame-Options` is deliberately **not** set: it can't allow-list Telegram, and `frame-ancestors` replaces it.
- In local development only, `'unsafe-eval'` and `ws:` are added for React's dev tools and hot reload. They're not in production.

### Keep Next.js updated

Next.js publishes security fixes regularly. **Merge Dependabot PRs for `next` promptly** (same week), check that the Vercel preview deploy works, then merge. You can also run `npm audit` at any time.

**`npm audit` result at delivery (Next.js 16.4.6):** `found 0 vulnerabilities` (all dependencies and production-only).

---

## 12. Project structure

```
src/
  config.ts              Telegram username/channel, payment note, site URL, default language
  app/                   Pages: home (catalog), product/[id], cart, checkout, error + 404 pages
  data/                  SERVER-ONLY: fetch CSV, parse, validate (swap for a database later)
  lib/                   Pure shared logic: pricing.ts (all money math), order.ts, safe.ts, filters, phone
  i18n/                  en.ts, km.ts, labels.ts (tag value to EN/KM), size labels
  components/            Server-friendly UI (cards, badges, meters, header, footer, T = bilingual text)
  components/client/     Client Components: cart, catalog filters, language toggle, checkout, Telegram
  content/default-hero.ts
  server/                Reserved for ABA PayWay (empty in v1)
public/                  logo, share image, KHQR, product/banner photos, lang-init.js
sample-data/             Example CSVs for all three tabs
tests/                   Vitest unit tests
```

The UI only talks to `src/data/index.ts` (`getProducts`, `getProduct`, `getCartProducts`, `getBanners`, `getSettings`). To move to a database later, re-implement those functions; pages don't change.

---

## 13. Tests and checks

```bash
npm test            # 93 unit tests
npm run typecheck
npm run build
npm audit
```

Tests cover: the CSV parser (BOM, quoted commas, quotes, line breaks, CRLF), `pricing.ts` (sale prices, sold-out sizes, 10-per-line cap, delivery threshold including `0` and empty, province), `safe.ts` (filename and link checks, control-character stripping), the order number, and the order message's 4096-character limit.
