# MNN Forwarding: website

The website of MNN Forwarding Ltd, Birmingham (UK). MNN ships customers' own goods from the UK (and the USA) to Tanzania: by air every week, or by sea on pallets or in full containers. Customers ask for a quote on the website; the owner handles the requests and sets the air rates from a phone at `/admin`.

MNN only provides the shipping service: it no longer buys goods abroad for customers, so the old "order" forms are gone. MNN's online shop, **Mkulima Shop**, is the MTG website (mtgsuppliers.com); this site links to it.

- **Website:** Next.js 16, hosted on Vercel
- **Database, login:** Supabase, the same project as the MTG website (the free plan is enough)
- **Email:** Resend

## What's in it

| Page | What it does |
| --- | --- |
| `/en`, `/sw` | Home: air and sea cargo (with the lowest air rate and the next flight), how it works, the Mkulima Shop, WhatsApp, the Birmingham office and the collection point in Dar es Salaam |
| `/en/air-cargo` | **Air Cargo**: rates per kg (Dar es Salaam, Zanzibar, Express), minimum weights, the next flight (departs, arrives, last drop-off), UK drop-off points, and the quote form: from (UK or USA), to (Dar es Salaam or Zanzibar), standard or express, drop-off point, cargo lines (pieces, L × W × H in cm, kg per piece) with a live chargeable weight (volume weight ÷ 6000) and **price estimate in £** |
| `/en/sea-cargo` | **Sea Cargo** quote form: from/to, then **full container** (20ft, 40ft or 40ft High Cube, how many, what's inside, weight) or **pallets** (UK 120 × 100, Euro 120 × 80 or any size, how many, height, weight) with a live total in CBM |
| `/en/contact` | WhatsApp, mobile, office phone, email, the UK office on a map, the Tanzania contact |
| `/admin` | Login, then the cargo requests: filter by status, air or sea, quotes or old orders; search by reference (`AF-` air quote, `SF-` sea quote, e.g. `SF-1001`; `AO-`/`SO-` are old buy-for-me orders), name, phone or email. Each request has WhatsApp, call and email buttons, a status (New, In progress, Done, Cancelled) and private notes. The menu shows how many are new |
| `/admin/rates` | **Air rates**: £ per kg for Dar es Salaam, Zanzibar and Express; minimum kg (UK, USA, Express); the next flight's dates; the drop-off points. The website shows changes straight away. The next flight disappears by itself once its departure date has passed (the site then says "Flights every week") |

Old addresses still work: `/en/air-cargo/order` and `/en/air-cargo/freight` lead to `/en/air-cargo`, the sea ones to `/en/sea-cargo`, and `/en/cargo` to the home page.

### Languages: English and Swahili

- Every public page exists in both languages: `/en/...` and `/sw/...`. The **EN | SW** switch in the header keeps you on the same page.
- First-time visitors get English (`defaultLocale` in [src/lib/i18n.ts](src/lib/i18n.ts)). The site remembers each visitor's choice. Addresses without a language (`/`, `/contact`) redirect to it.
- All website text, including the pre-filled WhatsApp messages and the customer's confirmation email, is in [src/lib/i18n.ts](src/lib/i18n.ts).
- The admin panel is in English.

## Brand and business details

| What | Where |
| --- | --- |
| Name, phones, WhatsApp, email, map locations, Tanzania contact, Mkulima Shop link | [src/lib/site.ts](src/lib/site.ts) |
| Written addresses (UK office, Tanzania) | `address` and `tzAddress` in [src/lib/i18n.ts](src/lib/i18n.ts) (both languages) |
| Logo | `public/logo-mark.png` (ship and plane, used in the header with the name beside it) and `public/logo.png` (full logo), made from MNN's logo with a transparent background; shown by [src/components/logo.tsx](src/components/logo.tsx) |
| Browser tab and phone icons | `src/app/icon.png`, `src/app/apple-icon.png` |
| Link preview picture | [src/app/[lang]/opengraph-image.tsx](src/app/[lang]/opengraph-image.tsx) (the logo plus a line of text) |
| Colours (orange and near-black, from the logo) | [src/app/globals.css](src/app/globals.css), and `NAVY`/`GREEN` in [src/lib/email-layout.ts](src/lib/email-layout.ts) for emails |
| Domain | `NEXT_PUBLIC_SITE_URL` (`https://mnnforwardingcargo.com`) |

## Setup (about 20 minutes)

### 1. Supabase

MNN uses **the same Supabase project as the MTG website**. There is no new project to create. The cargo requests stay in the `cargo_requests` table they were already in, so requests sent from either website show up in both admin panels until MTG's cargo pages are removed.

What the two sites share:

- **Data:** one `cargo_requests` table and one `cargo-photos` bucket. Any test requests sent from the MTG website appear here too; delete them in `/admin/requests`.
- **Admin logins:** one `admins` table. An admin can log in to both `/admin` panels: MNN's login can also manage MTG's products and orders, and MTG's login (`info@mtgsuppliers.com`) can also manage MNN's requests.
- **Free plan limits:** 500 MB of database and 1 GB of photos, between both sites. That is plenty for now.

Steps:

1. Open MTG's project at [supabase.com](https://supabase.com).
2. **SQL Editor → New query**: paste all of [supabase/schema.sql](supabase/schema.sql) and run it. On MTG's database it adds what MNN needs on top: the air rates table (`mnn_air_settings`, starting with the rates on MNN's flyer), three columns on `cargo_requests` for the new quote forms (`service`, `dropoff`, `load_type`), the updated `submit_cargo_request()`, a small `keepalive` function and MNN's admin login. It doesn't touch MTG's products, orders or settings, and the MTG website's older cargo forms keep working with the updated function.
3. **Authentication → Users → Add user**: create MNN's login with the email `info@mnnforwardingcargo.com` and a password, and tick "Auto confirm".
4. Run [supabase/schema.sql](supabase/schema.sql) again. Its last lines find that login and make it an admin. (The first run skipped this because the login didn't exist yet.)
   For a staff account, create their login the same way, then run in the SQL Editor:
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'staff@example.com';
   ```
   Only users in `admins` can see requests.
5. **Authentication → Sign In / Providers → Email**: check that "Allow new users to sign up" is **off** (it should already be, from MTG's setup).
6. **Project Settings → API Keys**: copy the project URL and the publishable (or anon) key. They are the same values the MTG website uses.

### 2. Run locally

```bash
cp .env.example .env.local   # then paste in the URL and key
npm install
npm run dev                  # http://localhost:3000, admin at /admin
```

Without the keys the pages still show, but the forms answer "not connected yet" and the admin login is disabled.

### 3. Deploy to Vercel

1. Push this repo to GitHub and import it in Vercel as a **new project** (separate from MTG's Vercel project, same Supabase project).
2. Add the variables from `.env.example` under **Settings → Environment Variables**, then deploy. For the Supabase keys, either type in the same URL and key as MTG, or connect MTG's Supabase project through Vercel's Supabase integration with the prefix `MTG` (it then supplies `NEXT_PUBLIC_MTG_SUPABASE_URL` and `NEXT_PUBLIC_MTG_SUPABASE_ANON_KEY`, which the site also reads). Redeploy after changing any `NEXT_PUBLIC_` variable, because those values are fixed when the site is built.
3. `vercel.json` sets a daily call to `/api/keepalive`, which keeps the free Supabase project from pausing after a quiet week. The MTG website does the same, so either one is enough.

### 4. Connect the domain

In Vercel, **Settings → Domains**: add the domain (e.g. `mnnforwardingcargo.com` and `www.mnnforwardingcargo.com`), then add the A and CNAME records Vercel shows at the domain's DNS provider. If the domain already has email, **don't touch its MX records**.

### 5. Email notifications

When someone sends a quote form, two emails go out:

- **To MNN** (`EMAIL_TO`, default `info@mnnforwardingcargo.com`): every detail of the request, plus an **Open in admin** button. Reply-To is the customer, so pressing **Reply** answers them directly.
- **To the customer**, in the language they used: their reference number, a short summary (route, service, cargo lines, and for air the chargeable weight and estimated price), and what happens next. Reply-To is MNN. It doesn't repeat the note, so the form can't be used to send strangers someone else's message.

Emails are sent after the customer sees "Request received", so a slow or failed email never loses a request. It is still saved and shown at `/admin/requests`. Failures are written to the Vercel logs as "Could not send …".

**For now:** if MTG's Resend account already has `mtgsuppliers.com` verified, create an API key there and set `RESEND_API_KEY`. The default sender `MNN Forwarding <orders@mtgsuppliers.com>` then works straight away.

**Later, with MNN's own domain:** in Resend, **Domains → Add domain**, add the TXT records and the MX record on the `send` subdomain at the DNS provider (not the domain's own MX), wait for **Verified**, then set `EMAIL_FROM` (e.g. `MNN Forwarding <requests@mnnforwardingcargo.com>`) and `EMAIL_TO`, and redeploy.

Until `RESEND_API_KEY` is set, nothing is sent and the forms still work.

## Notes

- **Requests:** saved in the `cargo_requests` table (`mode` says air or sea; `kind` is `freight` for every quote and `order` for old buy-for-me requests; `service` and `dropoff` are set for air, `load_type` for sea). Customers never write to the table directly: the website calls `submit_cargo_request()`, which checks everything again. The database accepts at most 5 requests per phone number or email in 10 minutes, and the forms have a hidden field that catches simple bots.
- **Photos:** only the old order requests have photos, in the private `cargo-photos` bucket, which only admins can view. Deleting a request also deletes its photos.
- **Backups:** the free plan has no automatic backups. Export the `cargo_requests` table and MTG's tables (Table Editor → Export to CSV) now and then, or move to Supabase Pro.
- **Updating an existing database:** after pulling changes that touch [supabase/schema.sql](supabase/schema.sql), run the whole file again in the SQL Editor. It only adds what is missing.
