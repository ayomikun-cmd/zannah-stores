# Zannah Stores

Responsive storefront, customer accounts and admin workspace using HTML, CSS, JavaScript and Node.js with SQLite. The supplied prices apply per pack; unknown prices and exact bottle sizes stay unconfirmed. Every sale is by the pack; quantities vary by product.

## Run locally
Requires Node.js 24 or later. Run `npm start`, then open http://localhost:3000. No dependency installation is needed. Run `npm test` for pricing, delivery and customer/admin workflow checks.

## First administrator
Open the private link in `data/admin-setup-link.txt` on this computer. The form is prefilled for **Adebola Ibikunle-Fasoyiro**, **adebolaadmin@gmail.com**. Choose a private password of at least 8 characters. The link stops working after the first admin is created. Keep it private.

Sign in at /admin to confirm orders, agree delivery fees, record payments, allocate riders, add/edit products and upload images. Riders can be added later; none are invented. Product fields include price, confirmed pack count, stock status, unit weight and bulk price tiers. JPEG, PNG and WebP uploads up to 5 MB are supported.

Promotions can have start/end dates. The optional promo code is a staff reference, not an automatic checkout discount; use product bulk tiers for actual quantity discounts.

Customers register at /account, edit their profiles and view orders placed while signed in. Guests may order, but their orders are not automatically linked by email. Staff notes and admin APIs are unavailable to customer accounts.

## Orders and WhatsApp
Orders persist in `data/store.sqlite`, with server-calculated prices and duplicate-submission protection. Pickup is free. Delivery can be ordered with a fee awaiting staff confirmation. Confirm the fee before accepting a delivery order; assign an active rider before dispatch. Completion requires recorded payment.

Calls and WhatsApp use +2348033247656 and +2348065243435. WhatsApp enquiry buttons request the installed app with a prepared message and show a web fallback. Customers review and send the message themselves. Rider allocation does not send automatic messages.

## Delivery configuration
Copy .env.example to .env. Configure GOOGLE_MAPS_API_KEY with Google Routes API and billing enabled, STORE_PLACE_ID for the verified store entrance, and MAX_DELIVERY_KM for the approved radius. Restart the server after configuration.

Delivery is **₦500 per driving kilometre**, with no base fee, rounded to the nearest naira. Quotes expire after 15 minutes and are tied to the entered address. Until configured, delivery needs a staff quote. The embedded address-search map is not a verified store pin. Keep keys out of public files.

Reference: https://developers.google.com/maps/documentation/routes/compute_route_directions

## Payments
Online payments remain unavailable until a Paystack account is activated and PAYSTACK_SECRET_KEY is set. Set PUBLIC_URL and configure the webhook at /api/paystack/webhook. Test the gateway before accepting real money. Server amount verification and signed webhooks are implemented; redirect URLs alone never mark orders paid. Flutterwave is not integrated.

References: https://paystack.com/docs/api/transaction/ and https://paystack.com/docs/payments/webhooks/

## Photography
The supplied logo and Coke/Fanta/Mr. V pack photos are included. Other manufacturer and retailer photographs are optimised locally as WebP. Some suppliers provide single-bottle references; confirm exact packaging and variants with the store. Aquavie and Dudu juice images remain pending. See PHOTO-NOTES.md and image-sources.json for sources and the generated hero prompt. Confirm image reuse permission before publication.

## Before public launch
This is a local single-server application, not a published website. Use HTTPS hosting and a reverse proxy to the loopback listener, with correct PUBLIC_URL. Keep the SQLite database and uploaded images on persistent storage and back them up together. Live email configuration,  final privacy/returns policies and production monitoring still need to be added. There is no rider GPS tracking.

Passwords are salted and hashed; HttpOnly sessions are stored server-side. Private data and setup tokens are outside the public directory. Do not copy test databases into production. Synced files under sources/ are untouched.

## Customer records update
Submitted WhatsApp enquiries now save in SQLite before opening WhatsApp. Admin > Customers includes guest-order contacts and saved enquiries, with a JSON download of customer records. Profiles, orders and enquiries are verified to survive reopening the database. Unsubmitted form text is not collected. The original logo is unchanged; the main headline is Your Drinks. Your Water. One-Stop Store.

## Accounts, availability and service connections
The header now has Sign in and Create account links. Password fields have accessible show/hide eye buttons. Registration confirms the password. Products are sold by the pack; Maltina cans contain 24, and pack counts are editable individually; no individual-bottle purchases are offered. Admin > Products has a direct availability selector; out-of-stock products are rejected during checkout. Existing open storefronts refresh availability when revisited.

Password reset and email verification use hashed, expiring, single-use tokens. Resets revoke existing sessions. Transactional email uses Resend and is disabled until RESEND_API_KEY and EMAIL_FROM are configured. With a configured verified sender, registration sends verification links and customers can request password resets. Order emails are disabled; previously pending order emails are cancelled. The running server retries pending messages up to five attempts. Do not enable sending against real addresses merely to test; use the mocked tests. There is no automatic WhatsApp messaging.

Daily private database and uploaded-image backups run while the server is running, under data/backups. Store a secure copy separately for device-loss protection. Code ZIPs exclude customer data. Read /setup-guide.html for Paystack, email and Maps setup. Live payment credentials, a verified email sender, Maps credentials and public hosting are still pending. The domain purchase is on hold. The customer information page describes current operations; the full returns policy is still to be finalised with the owner.

## September 25 checkout and sign-in update
Checkout requires name and phone, with optional company name; guest orders do not require or store email. Account passwords require at least 8 characters. A floating bag shows live pack quantities throughout the storefront. Both store contact lines are in the top bar, with a compact mobile menu.

Google and Apple authorization-code sign-in are implemented with server-side signed-token validation, browser-bound expiring single-use state, nonce checks and Google PKCE. Provider credentials are not configured, so buttons are disabled. Google can be tested on localhost; Apple requires a registered public HTTPS origin and Apple Developer setup. See /setup-guide.html. No accounts are silently linked by email. No provider access or refresh tokens are stored. Configure the sender to support recovery of password accounts.

Paystack requires email: customers must sign in to use online payment with their account email. Guest pickup and arranged payment require no email. No live payment or social-provider end-to-end test has been performed without owner credentials.

## Admin transaction reports
Admin → Reports uses the saved order records, with Lagos date filters for order creation or payment receipt, payment/status filters, search, pagination and CSV export of all matching rows. Recorded payments are distinct from unpaid totals; unconfirmed delivery fees remain unknown, and cancelled orders are excluded from outstanding amounts. Order view links allow existing confirmation and payment workflows. Reports do not include expenses, profit, refunds or bank reconciliation. Existing orders need no migration. Only authenticated administrators can access the underlying overview API.

## Packs, stock, colour modes and transactions
Confirmed packs: 12 by default; Maltina can, Dudu juice big/small and Bobo 24; Pulpy big 6. Maca is Energy drinks. Admin → Stock quantities accepts available packs and low-stock thresholds. Quantities start untracked until the owner enters a count. New orders reserve packs atomically, cancellation releases them once, legacy orders do not deduct again. Enter stock excluding items already reserved for legacy orders.

Admin delivery orders include a manually checked road-distance calculator at NGN 500/km. It does not fetch a route. Customers can repeat orders after reviewing current prices, changed pack sizes and availability. Checkout rechecks stock and the shown product subtotal. Receipts/invoices are restricted to the owning account or an administrator and preserve saved order prices.

Light mode is the default. The header toggle remembers the selected mode on that browser. Dark mode uses charcoal panels, high-contrast controls and unchanged white product-photo backgrounds.

Admin → Transactions & profit records paid walk-in sales (with stock deduction), operating expenses, per-pack purchase-cost defaults and order-specific cost corrections. Do not re-enter existing website orders as shop sales. Each submission has duplicate protection. Profit uses payment dates and expense dates in Lagos time: product income minus saved pack costs gives product margin; adding delivery income and subtracting operating expenses gives a net operating estimate before tax. Missing costs block profit calculation, rather than assuming zero. It excludes unpaid/cancelled orders; dated paid orders are included regardless of fulfillment status. This is not accrual accounting, tax reporting, purchase inventory valuation, or a refund system. For mixed-price stock, the owner supplies a checked average default cost. Stock purchases must not also be entered as operating expenses. Old costs are not overwritten when product defaults change; corrections are audited. Expenses can be voided with a reason without deleting the original record. Purchase costs are admin-only and stripped from public APIs.

## Source repository

This repository includes the application source and setup instructions. Build output, local databases, credentials, uploaded runtime files, and deployment archives are excluded. Configure your own environment and create a development database before running the application.
