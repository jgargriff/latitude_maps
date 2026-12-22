# Wholesale: how it works and what to do

Plain steps for running wholesale on the Latitude Maps site.
(I'm not a tax advisor or accountant. Use this as a practical checklist, and ask your accountant if anything is unclear for your situation.)

---

## 1. How the pieces fit together

1. A shop fills in the form on **/wholesale**.
2. The website saves the inquiry in the Studio under **Wholesale inquiries**. You also get an email from **Resend** with the shop's details. Press Reply to answer the shop directly.
3. You reply. If they're a good fit, send them the **line sheet password**.
4. They open **/wholesale/line-sheet**, enter the password, and see every published product with its SKU, retail price and wholesale price. They can press **Download PDF** to get the same list as a PDF.
5. They email you their order. You collect their **resale certificate** (section 4) and send an **invoice from Stripe** (section 3).

Wholesale orders don't go through the website cart. The cart always charges retail prices.

### Where to change things

| What | Where |
| --- | --- |
| Discount, minimums, payment terms, lead time | Studio → Site settings → **Wholesale** tab → Publish |
| A product's own wholesale price (optional) | Studio → the product → Basics → **Wholesale price**. Leave it empty to use the discount. For products with sizes, each option has its own wholesale price box. |
| SKUs | Studio → the product → Details → **SKU**, or each option's SKU |
| FAQ and other page text | `src/config/wholesale.ts` (ask Claude to edit it) |
| Line sheet password | Vercel → Settings → Environment Variables → `WHOLESALE_LINE_SHEET_PASSWORD`, then redeploy. Changing it signs everyone out, so send the new password to your current shops. |
| Inquiry status and notes | Studio → Wholesale inquiries → open one → **Status** / **Your notes**. These save straight away; there's no Publish button. |

> Good to know: the line sheet password keeps casual visitors out, which is what most small brands need. Wholesale prices are stored with your products in Sanity, and your Sanity data can be read by anyone who knows how to use its API. If you ever need wholesale prices fully private, that can be changed later.

---

## 2. One-time setup

### Resend (inquiry emails, free)
Resend's free plan sends up to 3,000 emails a month (100 a day). That's far more than wholesale inquiries need.

1. Go to **resend.com** → **Get started** and sign up with the email where you want inquiries to arrive.
2. In the left menu, click **API Keys** → **Create API Key**. Name it `latitude-maps-website`. Permission: **Sending access**. Click **Add**.
3. Copy the key (it starts with `re_`). Resend only shows it once. Don't paste it into chat.
4. In **Vercel** → your project → **Settings** → **Environment Variables**, add the three variables below. Tick **Production** and **Preview** for each.
   - `RESEND_API_KEY` = the key
   - `WHOLESALE_NOTIFY_EMAIL` = the email you signed up to Resend with
   - `WHOLESALE_LINE_SHEET_PASSWORD` = a password you'll give shops, e.g. three random words
5. Redeploy (Deployments → ⋯ on the newest → **Redeploy**).

Until you verify your domain, emails come from Resend's test address (`onboarding@resend.dev`). That address can only send to your own Resend email, which is all the inquiry emails need. **At launch** (it's on the launch checklist): in Resend → **Domains** → **Add domain** → `latitudemaps.com`, then add the DNS records it shows at your domain host. Once Resend shows it as verified, add `WHOLESALE_FROM_EMAIL` = `Latitude Maps <wholesale@latitudemaps.com>` in Vercel.

`SANITY_API_WRITE_TOKEN` is already in Vercel from the orders setup. It also saves inquiries. When that token expires (every 30 days), inquiries stop being saved in the Studio but the emails keep coming.

### Site settings
In the Studio: **Site settings** → **Wholesale** tab. Check the numbers and words, then press **Publish**. The site updates about a minute later.

---

## 3. Sending a wholesale invoice with net terms (Stripe Invoicing)

Cost: Stripe Invoicing adds **0.4% per paid invoice** on top of the normal card or bank fee. Nothing is charged for unpaid or voided invoices, or for invoices you mark as paid because the shop paid by check.

**First, save the shop as a customer (once per shop)**
1. Stripe dashboard → **Customers** → **+ Add customer**.
2. Fill in the business name, email, and billing and shipping addresses.
3. If you have their resale certificate, set the tax status now (section 4, step 4).
4. **Add customer**.

**Then, for each order**
1. Stripe dashboard → **Invoices** → **+ Create invoice**.
2. **Customer**: pick the shop.
3. **Items**: click **Add item** and type each product as a one-time item, e.g. "Colorado relief map – 12 in", at the **wholesale price** from the line sheet, with the quantity. (Don't pick your retail products here; those carry retail prices.)
4. **Shipping**: add another item called "Shipping", at what it will cost you to ship.
5. **Payment collection**: choose **Request payment** (Stripe emails an invoice with a Pay button).
   - **First order:** choose **Due on receipt**, and ship once it's paid.
   - **Repeat accounts on Net 30:** choose **Due in 30 days**. That's Net 30.
6. Optional **Memo**: e.g. "Thank you! Terms: Net 30. Questions: reply to this email."
7. Check the preview on the right, especially that **no sales tax** is added for a shop with a resale certificate. Then click **Review invoice** → **Send invoice**.

**Afterwards**
- Invoices → filter **Open** or **Past due** to see who still owes you.
- Turn on reminders once: **Settings** → **Billing** → **Invoices** → under reminders, choose when to email unpaid customers (e.g. 3 days before due and 7 days after).
- If a shop pays by check: open the invoice → **More** → **Change invoice status** → **Paid** (no Stripe fee).

---

## 4. Collecting a resale certificate (no sales tax on wholesale)

Shops that buy to resell don't pay sales tax on that purchase; their customers pay it later. To sell to a shop tax-free, you need their resale certificate **on file before you invoice**. If you don't have one and you're ever audited, you could owe the tax yourself.

1. **Ask for it** in your welcome email:
   - **California shops:** form **CDTFA-230 (General Resale Certificate)**, filled in and signed, with their California seller's permit number. The blank form is a free download from the CDTFA website (search "CDTFA-230").
   - **Shops in other states:** their own state's resale certificate, or a multistate form (the MTC Uniform Sales & Use Tax Certificate or the Streamlined Sales Tax certificate). Most states accept one of these. Stripe Tax only charges tax in states where you've registered, so this matters most for your registered states, starting with California.
2. **Check it**: the business name and address match, it's signed and dated, and they sell the kind of thing you're selling them (a gift shop buying maps makes sense). For California permits, use CDTFA's free **Verify a Permit, License, or Account** tool online.
3. **Save it**: put the PDF in a folder, e.g. `Wholesale/Resale certificates/<Shop name> – <date>.pdf`. Keep it at least as long as your accountant recommends. Paste the permit number into the inquiry's **Your notes** in the Studio too.
4. **Tell Stripe**: Stripe dashboard → **Customers** → the shop → **Edit** (or the ⋯ menu) → **Tax status** → **Exempt** → Save. Stripe Tax then adds no tax to that shop's invoices. (Retail website orders are unaffected.)
5. **Renewals**: California resale certificates don't expire, but some states require periodic renewal. Ask for a fresh one if the business changes name, address or ownership.

If a shop won't provide a certificate, leave their tax status as **Taxable**. Stripe Tax then adds sales tax to the invoice like a normal sale.
