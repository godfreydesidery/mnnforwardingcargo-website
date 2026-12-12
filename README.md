# MNN Forwarding Cargo: website

The website of MNN Forwarding Cargo, Dar es Salaam. Customers send air and sea cargo requests: either "buy this abroad and bring it to me" (order) or "ship my goods" (freight). The owner handles the requests from a phone at `/admin`.

This site took over the cargo pages that used to be part of the MTG website (mtgsuppliers.com). MTG is now only an online shop, and its old cargo links lead here.

- **Website:** Next.js 16, hosted on Vercel
- **Database, photos, login:** Supabase, the same project as the MTG website (the free plan is enough)
- **Email:** Resend

## What's in it

| Page | What it does |
| --- | --- |
| `/en`, `/sw` | Home: what MNN does, then air cargo and sea cargo, each with an order form and a freight form, how it works, WhatsApp and directions |
| `/en/air-cargo/order` | **Air Cargo Order** form: items to buy abroad (name, quantity, optional link and up to 3 photos each), plus name, phone, email |
| `/en/air-cargo/freight` | **Air Cargo Freight** form: from/to, cargo lines (pieces, L × W × H in cm, kg per piece) with a live chargeable-weight estimate (volume weight ÷ 6000), plus contact details |
| `/en/sea-cargo/order` | **Sea Cargo Order** form: same as the air order form, shipped by sea |
| `/en/sea-cargo/freight` | **Sea Cargo Freight** form: from/to ports, container (shared LCL, 20ft, 40ft, 40ft High Cube or not sure), cargo lines, with a live estimate in CBM and W/M (1 CBM = 1,000 kg) |
| `/en/contact` | WhatsApp, phone, email, map |
| `/admin` | Login, then the cargo requests: filter by status, air or sea, and order or freight; search by reference (`AO-` air order, `AF-` air freight, `SO-` sea order, `SF-` sea freight, e.g. `SF-1001`), name, phone or email. Each request has WhatsApp, call and email buttons, its photos, a status (New, In progress, Done, Cancelled) and private notes. The menu shows how many are new |

The old MTG addresses `/en/cargo`, `/en/air-cargo` and `/en/sea-cargo` redirect to the matching place on the home page.

### Languages: English and Swahili

- Every public page exists in both languages: `/en/...` and `/sw/...`. The **EN | SW** switch in the header keeps you on the same page.
- First-time visitors get English (`defaultLocale` in [src/lib/i18n.ts](src/lib/i18n.ts)). The site remembers each visitor's choice. Addresses without a language (`/`, `/contact`) redirect to it.
- All website text, including the pre-filled WhatsApp messages and the customer's confirmation email, is in [src/lib/i18n.ts](src/lib/i18n.ts).
- The admin panel is in English.

## Brand: placeholders for now

MNN doesn't have its own logo and contact details yet, so the site uses placeholders. Each one lives in a single place:

| What | Where | Now |
| --- | --- | --- |
| Name, phone, WhatsApp, email, map location | [src/lib/site.ts](src/lib/site.ts) | MNN's email (info@mnnforwardingcargo.com); MTG's phone, WhatsApp and office |
| Written address | `address` in [src/lib/i18n.ts](src/lib/i18n.ts) (both languages) | MTG's office in Kijitonyama |
| Logo in the header, footer and login | [src/components/logo.tsx](src/components/logo.tsx) | A plane mark with "MNN / Forwarding Cargo", drawn in code |
| Browser tab icon, phone icon, link preview picture | [src/lib/brand-image.tsx](src/lib/brand-image.tsx) | The same plane mark, generated as PNGs |
| Colours | [src/app/globals.css](src/app/globals.css), and `NAVY`/`GREEN` in [src/lib/email-layout.ts](src/lib/email-layout.ts) for emails | MTG's navy and green |
| Domain | `NEXT_PUBLIC_SITE_URL` | `https://mnnforwardingcargo.com` |

To use a real logo, put the image in `public/` and show it in `logo.tsx`. For the icons, follow the note at the top of `brand-image.tsx`.

## Setup (about 20 minutes)

### 1. Supabase

MNN uses **the same Supabase project as the MTG website**. There is no new project to create. The cargo requests stay in the `cargo_requests` table they were already in, so requests sent from either website show up in both admin panels until MTG's cargo pages are removed.

What the two sites share:

- **Data:** one `cargo_requests` table and one `cargo-photos` bucket. Any test requests sent from the MTG website appear here too; delete them in `/admin/requests`.
- **Admin logins:** one `admins` table. An admin can log in to both `/admin` panels: MNN's login can also manage MTG's products and orders, and MTG's login (`info@mtgsuppliers.com`) can also manage MNN's requests.
- **Free plan limits:** 500 MB of database and 1 GB of photos, between both sites. That is plenty for now.

Steps:

1. Open MTG's project at [supabase.com](https://supabase.com).
2. **SQL Editor → New query**: paste all of [supabase/schema.sql](supabase/schema.sql) and run it. On MTG's database it only adds what MNN needs on top: a small `keepalive` function and MNN's admin login. Everything else already exists with the same definitions, and the file doesn't touch MTG's products, orders or settings.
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

When someone sends a cargo form, two emails go out:

- **To MNN** (`EMAIL_TO`, default `info@mnnforwardingcargo.com`): every detail of the request, plus an **Open in admin** button. Reply-To is the customer, so pressing **Reply** answers them directly.
- **To the customer**, in the language they used: their reference number, a short summary (item names and quantities, or route and sizes), and what happens next. Reply-To is MNN. It doesn't repeat links or notes, so the form can't be used to send strangers someone else's links.

Emails are sent after the customer sees "Request received", so a slow or failed email never loses a request. It is still saved and shown at `/admin/requests`. Failures are written to the Vercel logs as "Could not send …".

**For now:** if MTG's Resend account already has `mtgsuppliers.com` verified, create an API key there and set `RESEND_API_KEY`. The default sender `MNN Forwarding Cargo <orders@mtgsuppliers.com>` then works straight away.

**Later, with MNN's own domain:** in Resend, **Domains → Add domain**, add the TXT records and the MX record on the `send` subdomain at the DNS provider (not the domain's own MX), wait for **Verified**, then set `EMAIL_FROM` (e.g. `MNN Forwarding Cargo <requests@mnnforwardingcargo.com>`) and `EMAIL_TO`, and redeploy.

Until `RESEND_API_KEY` is set, nothing is sent and the forms still work.

## Notes

- **Requests:** saved in the `cargo_requests` table (`mode` says air or sea, `kind` says order or freight). Customers never write to the table directly: the website calls `submit_cargo_request()`, which checks everything again. The database accepts at most 5 requests per phone number or email in 10 minutes, and the forms have a hidden field that catches simple bots.
- **Photos:** customers' photos go in the private `cargo-photos` bucket, which only admins can view. They are shrunk on the phone before upload (about 150–300 KB each). Deleting a request also deletes its photos. A photo a customer uploads but never sends stays in `cargo-photos/incoming`; clear old ones now and then in Storage if space gets tight.
- **Backups:** the free plan has no automatic backups. Export the `cargo_requests` table and MTG's tables (Table Editor → Export to CSV) now and then, or move to Supabase Pro.
- **Updating an existing database:** after pulling changes that touch [supabase/schema.sql](supabase/schema.sql), run the whole file again in the SQL Editor. It only adds what is missing.
