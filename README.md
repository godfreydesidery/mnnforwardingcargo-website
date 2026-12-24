# MNN Forwarding: website

The website of MNN Forwarding Ltd, Birmingham (UK). It opens on the **Organic Farm Shop**, MNN's own online shop, and also has quote forms for air cargo and sea freight from the UK to Tanzania (in the menu). The owner runs everything from a phone at `/admin`.

The Organic Farm Shop has two parts. **For Order** (first, marked “New sale” on the home page) is fresh produce that doesn't keep long, such as avocados: it is sold by weight (e.g. a 10 kg box), its price already includes the flight, and MNN flies it in once customers order. **Buy Now** is for products MNN already has here. Both go in **one cart**, paid at the end **by card through Stripe, in pounds**. MNN and MTG are separate businesses: neither website mentions or links to the other.

- **Website:** Next.js 16, hosted on Vercel
- **Database, login:** Supabase, the same project as the MTG website (the free plan is enough)
- **Email:** Resend
- **Card payments:** Stripe Checkout (Stripe's own payment page)

## What's in it

| Page | What it does |
| --- | --- |
| `/en`, `/sw` | Home: only the shop. For Order, then Buy Now (8 of each, with “See all”), how to buy, WhatsApp and the Birmingham office. Cargo is left out on purpose |
| `/en/for-order`, `/en/buy-now` | All the For Order products, and all the Buy Now products |
| `/en/products/<name>` | Photos, price (with the old price crossed out when on sale), weight, description, **Add to cart** (quantity with a live total and, for For Order, the weight) and **Ask on WhatsApp**. Products without a price show “Ask for the price” and can't go in the cart |
| `/en/cart` | **The cart**: For Order and Buy Now products in one list, quantities, total, the For Order weight, then the customer's details and **Pay by card**, which opens Stripe's payment page. The cart is kept in the browser; prices are always the current ones |
| `/en/cart/paid` | Where Stripe sends customers after paying: the order number, and the cart is emptied |
| `/en/air-cargo` | **Air Cargo**: rates per kg (Dar es Salaam, Zanzibar, Express), minimum weights, the next flight (departs, arrives, cargo cut-off), and the quote form: from the UK to Dar es Salaam or Zanzibar, standard or express, an optional request to collect the cargo, cargo lines (pieces, L × W × H in cm, kg per piece) with a live chargeable weight (volume weight ÷ 6000) and **price estimate in £** |
| `/en/sea-cargo` | **Sea Cargo** quote form: from the UK to any destination, then **full container** (20ft, 40ft or 40ft High Cube, how many, what's inside, weight) or **pallets** (UK 120 × 100, Euro 120 × 80 or any size, how many, height, weight) with a live total in CBM |
| `/en/contact` | WhatsApp, mobile, office phone, email, the UK office on a map |
| `/admin` | Login, then the **shop orders**: Open, Done, Cancelled, **Not paid** (the customer opened the payment page but didn't pay) and All; search by number (`OF-1001`; older orders were shown as `MS-1001`, same number), name, phone or email. Each order shows its products, the total paid, the For Order weight, WhatsApp, call and email buttons, a status and private notes. The menu shows how many are new |
| `/admin/products` | **Shop products**: add, edit, hide or delete. For each one: For Order or Buy Now, up to 6 photos (shrunk before upload), name, price in £, the **price before the sale** (optional: when higher than the price, the site shows a Sale badge and crosses it out), what the price is for (box, bag…), the **weight in kg** (required for For Order), descriptions, and whether it can be bought now. An empty price shows “Ask for the price”. The website shows changes straight away |
| `/admin/requests` | The cargo requests: filter by status, air or sea, quotes or old orders; search by reference (`AF-` air quote, `SF-` sea quote, e.g. `SF-1001`; `AO-`/`SO-` are old buy-for-me orders), name, phone or email. Each request has WhatsApp, call and email buttons, a status (New, In progress, Done, Cancelled) and private notes. The menu shows how many are new |
| `/admin/rates` | **Air rates**: £ per kg for Dar es Salaam, Zanzibar and Express; minimum kg (UK, Express); the next flight's dates. The website shows changes straight away. The next flight disappears by itself once its departure date has passed (the site then says "Flights every week") |

Old addresses still work: `/en/by-order` leads to `/en/for-order`, `/en/shop` to `/en/buy-now`, `/en/air-cargo/order` and `/en/air-cargo/freight` lead to `/en/air-cargo`, the sea ones to `/en/sea-cargo`, and `/en/cargo` to `/en/air-cargo`.

### Languages: English and Swahili

- Every public page exists in both languages: `/en/...` and `/sw/...`. The **EN | SW** switch in the header keeps you on the same page.
- First-time visitors get English (`defaultLocale` in [src/lib/i18n.ts](src/lib/i18n.ts)). The site remembers each visitor's choice. Addresses without a language (`/`, `/contact`) redirect to it.
- All website text, including the pre-filled WhatsApp messages and the customer's confirmation email, is in [src/lib/i18n.ts](src/lib/i18n.ts).
- The admin panel is in English.

## Brand and business details

| What | Where |
| --- | --- |
| Name, phones, WhatsApp, email, map location | [src/lib/site.ts](src/lib/site.ts) |
| Written address | `address` in [src/lib/i18n.ts](src/lib/i18n.ts) (both languages) |
| Logo | `public/logo-mark.png` (ship and plane, used in the header with the name beside it) and `public/logo.png` (full logo), made from MNN's logo with a transparent background; shown by [src/components/logo.tsx](src/components/logo.tsx) |
| Browser tab and phone icons | `src/app/icon.png`, `src/app/apple-icon.png` |
| Link preview picture | [src/app/[lang]/opengraph-image.tsx](src/app/[lang]/opengraph-image.tsx) (the logo plus a line of text) |
| Colours (orange and near-black, from the logo) | [src/app/globals.css](src/app/globals.css), and `NAVY`/`GREEN` in [src/lib/email-layout.ts](src/lib/email-layout.ts) for emails |
| Domain | `NEXT_PUBLIC_SITE_URL` (`https://mnnforwardingcargo.com`) |

## Setup (about 20 minutes)

### 1. Supabase

MNN uses **the same Supabase project as the MTG website**, with its own tables. Visitors can't see this. To separate the two completely, create a new Supabase project, run [supabase/schema.sql](supabase/schema.sql) there (it creates everything MNN needs) and change the two Supabase variables; requests already received stay in the old project.

What the two sites share:

- **Data:** one database, with separate tables. MNN's are `cargo_requests` and the ones starting with `mnn_` (products, shop orders, air rates); its photos are in the `mnn-product-photos` and `cargo-photos` buckets.
- **Admin logins:** one `admins` table. An admin can log in to both `/admin` panels: MNN's login can also manage MTG's products and orders, and MTG's login (`info@mtgsuppliers.com`) can also manage MNN's requests.
- **Free plan limits:** 500 MB of database and 1 GB of photos, between both sites. That is plenty for now.

Steps:

1. Open MTG's project at [supabase.com](https://supabase.com).
2. **SQL Editor → New query**: paste all of [supabase/schema.sql](supabase/schema.sql) and run it. On MTG's database it adds what MNN needs on top: the shop's tables (`mnn_products`, `mnn_shop_orders`), the photo bucket and `start_mnn_checkout()`, the air rates table (`mnn_air_settings`, starting with the rates on MNN's flyer), three columns on `cargo_requests` for the new quote forms (`service`, `dropoff`, `load_type`), the updated `submit_cargo_request()`, a small `keepalive` function and MNN's admin login. It doesn't touch MTG's products, orders or settings, and the MTG website's older cargo forms keep working with the updated function.
3. **Authentication → Users → Add user**: create MNN's login with the email `info@mnnforwardingcargo.com` and a password, and tick "Auto confirm".
4. Run [supabase/schema.sql](supabase/schema.sql) again. Its last lines find that login and make it an admin. (The first run skipped this because the login didn't exist yet.)
   For a staff account, create their login the same way, then run in the SQL Editor:
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'staff@example.com';
   ```
   Only users in `admins` can see requests.
5. **Authentication → Sign In / Providers → Email**: check that "Allow new users to sign up" is **off** (it should already be, from MTG's setup).
6. **Project Settings → API Keys**: copy the project URL and the publishable (or anon) key. They are the same values the MTG website uses. Also copy the **secret** key (older projects: `service_role`) for `SUPABASE_SECRET_KEY`: the website uses it only to mark orders paid. Keep it secret: it can read and change everything in the project, MTG's data too.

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

### 5. Card payments (Stripe)

Customers pay for the whole cart at once, by card, on Stripe's payment page. Until this is set up, **Pay by card** answers “Card payment is not connected yet” and points to WhatsApp.

1. Create MNN's account at [stripe.com](https://stripe.com) and complete the business details so it can take live payments in pounds.
2. **Developers → API keys**: copy the **secret key** into `STRIPE_SECRET_KEY` in Vercel.
3. **Developers → Webhooks → Add endpoint**: the address `https://<the site's domain>/api/stripe/webhook`, events `checkout.session.completed` and `checkout.session.async_payment_succeeded`. Copy its **signing secret** (`whsec_…`) into `STRIPE_WEBHOOK_SECRET`.
4. Set `SUPABASE_SECRET_KEY` (step 1.6), run [supabase/schema.sql](supabase/schema.sql) again, and redeploy.

To try it first without real money, use Stripe's **test mode** keys (`sk_test_…`, and a test webhook) and pay with the card `4242 4242 4242 4242`, any future date and any CVC.

How it works: **Pay by card** saves the order as *Not paid* (prices from the database, so nothing changed in the browser counts) and opens Stripe's page. When the customer has paid, the website asks Stripe directly, checks the amount, marks the order **Paid** and sends the emails. That happens when the customer comes back to `/cart/paid`, and through the webhook if they close the page first. Refunds are done in the Stripe Dashboard. The price doesn't include delivery: MNN arranges it with the customer.

### 6. Email notifications

When someone sends a quote form or pays for a shop order, two emails go out:

- **To MNN** (`EMAIL_TO`, default `info@mnnsuppliers.com`, the address shown on the website): every detail, plus an **Open in admin** button. Reply-To is the customer, so pressing **Reply** answers them directly.
- **To the customer**, in the language they used: their reference number, a short summary (route, service, cargo lines, and for air the chargeable weight and estimated price), and what happens next. Reply-To is MNN. It doesn't repeat the note, so the form can't be used to send strangers someone else's message.

Emails are sent after the customer sees "Request received", so a slow or failed email never loses a request. It is still saved and shown at `/admin/requests`. Failures are written to the Vercel logs as "Could not send …".

The default sender is `MNN Forwarding <orders@mnnforwardingcargo.com>`. **No email is sent until `mnnforwardingcargo.com` is verified in Resend** (requests and orders are still saved and shown in `/admin`).

In Resend, **Domains → Add domain**: `mnnforwardingcargo.com`. Add the TXT records and the MX record on the `send` subdomain at the DNS provider (not the domain's own MX), and wait for **Verified**. Then create an API key, set `RESEND_API_KEY` in Vercel and redeploy. If `EMAIL_FROM` is already set there, change it to an address at `mnnforwardingcargo.com`.

Until `RESEND_API_KEY` is set, nothing is sent and the forms still work.

## Notes

- **Shop orders:** saved in `mnn_shop_orders` through `start_mnn_checkout()`, with the cart's products in `items`. Prices, names and weights come from the products table, so a price changed in the browser has no effect. Hidden or unavailable products, products without a price and products still priced in TSh can't be bought. At most 8 checkouts per phone number or email in 10 minutes. `payment_status` is `unpaid`, then `paid` once Stripe confirms; orders from before card payment have `none` and hold one product each.
- **Requests:** saved in the `cargo_requests` table (`mode` says air or sea; `kind` is `freight` for every quote and `order` for old buy-for-me requests; `service` and `dropoff` are set for air, `load_type` for sea). Customers never write to the table directly: the website calls `submit_cargo_request()`, which checks everything again. The database accepts at most 5 requests per phone number or email in 10 minutes, and the forms have a hidden field that catches simple bots.
- **Photos:** only the old order requests have photos, in the private `cargo-photos` bucket, which only admins can view. Deleting a request also deletes its photos.
- **Backups:** the free plan has no automatic backups. Export the `cargo_requests` table and MTG's tables (Table Editor → Export to CSV) now and then, or move to Supabase Pro.
- **Updating an existing database:** after pulling changes that touch [supabase/schema.sql](supabase/schema.sql), run the whole file again in the SQL Editor. It only adds what is missing.
