# 🍕 PizzaZone — Full-Stack Pizza Delivery App (MEAN)

A responsive pizza delivery web application built with **Angular**, **Express.js**, **Node.js** and **MongoDB**. Customers can browse the menu, order pizzas and track deliveries. Admins manage the menu, orders and customers from a dedicated portal.

> A personal portfolio project designed and built by **Bilal Raza** · License: [MIT](LICENSE)

---

## 🌟 Features

### 👤 Customer
- **Sign in with Google:** a "Sign in with Google" button on the login and register pages signs customers in with one click, no password needed. If an account already uses that Gmail address, it is linked instead of duplicated, so the email password keeps working too. The button only appears when a Google Client ID is set; otherwise the normal email sign-in is shown on its own.
- **Menu & categories:** filter by *Classic*, *Cheese Lovers*, *Vegetarian*, *Spicy* and *Premium*, search by name or ingredients, and sort by rating or price. Category filters live in the URL, so links like `/menu?category=Spicy` can be shared.
- **Pizza customization:** clicking a pizza's image, name or **Add to Cart** button opens a details panel (side drawer on desktop, bottom sheet on mobile). Choose a size (Small, Medium or Large), a crust (Classic, Thin or Gluten-free) and up to 8 extra toppings, and add a special request. The price updates live, and meat toppings are hidden on vegetarian pizzas. A strip above the add button shows free-delivery progress: how much more is needed after this pizza, "Adding this unlocks free delivery", or that the order already qualifies.
- **Free delivery over a minimum:** orders whose subtotal reaches the free-delivery amount (default **$30**) ship free; smaller orders pay the flat delivery fee (default **$3.99**). Both amounts are set by an admin. The cart and checkout summaries show a progress bar ("Add $14.01 more for free delivery", turning green once unlocked), the home page delivery badge reads "30–40 min · Free over $30", the order confirmation and admin order details show the fee crossed out with the amount saved, and the customer dashboard tags each free-delivery order ("Free delivery · saved $3.99") and shows the total saved under Lifetime Spend. Each order stores the waived fee as `deliverySavings`, so the saving stays correct even if the fee changes later. The server applies the same rule to every order, so it can't be faked from the browser.
- **Cart:** each customization is its own cart line, shown as *Large · Thin crust · + Extra cheese*. Change quantities, remove items and see a live subtotal; the item count includes every pizza, not just distinct lines. The cart is saved in `localStorage`.
- **Secure checkout:** delivery form with validation, plus **Cash on Delivery** or **card payment through Stripe Checkout (test mode)**. The server recalculates every price, so totals can't be tampered with from the browser.
- **Order confirmation email:** customers get a branded email with their items, totals, delivery address and a tracking link. Cash orders are emailed when placed, card orders once Stripe confirms payment. When delivery was free, the email shows the fee crossed out and "you saved $3.99", and the subject line mentions the saving.
- **Order tracking:** a progress tracker (`Pending → Confirmed → Preparing → Out for Delivery → Delivered`) with an estimated 30–40 minute delivery time.
- **Customer dashboard:** order history, one-click **Reorder** and profile editing. The profile tab has a **Free delivery** card showing how much the customer has saved and on how many orders, or, before their first free order, the amount that earns free delivery.
- **Responsive design:** works on phones, tablets and desktops, with a slide-down mobile menu.

### 🛡️ Admin portal (`/admin`)
- **Dashboard:** totals for revenue, orders, customers and menu items, plus recent orders with quick status changes. The revenue card also shows how much delivery was given away free and on how many orders.
- **Pizza management (CRUD):** add, edit and delete pizzas, set tags (*Vegetarian*, *Spicy*) and a rating, and switch a pizza between **Available** and **Sold Out**.
- **Toppings:** change size prices (Small and Large, relative to the Medium menu price), crust surcharges, extra-topping prices, the delivery fee ($0 = free delivery) and the order amount that earns free delivery (default $30, 0 = off), and switch toppings on or off. Changes are saved in the database and apply to new orders immediately. Customers' carts re-price automatically, and orders already placed keep the price they were charged.
- **Order dispatch:** filter by status, search by order number, customer or phone, view full order details (including each pizza's size, crust, toppings and special request, and the amount saved when delivery was free) and update the status. Free-delivery orders carry a green **Free delivery** pill in the orders list and the dashboard's recent orders. Item counts in the orders list, order details and dashboard ("1 item", "5 items") include every pizza in the order, not just distinct lines. **Export CSV** downloads exactly the orders on screen (current status tab and search) as a spreadsheet: order number, date, status, customer, recipient, contact and address, item count and details (size, crust, toppings, notes), subtotal, delivery fee, **Free delivery (Yes/No)**, **Delivery saved**, total and payment. The file opens cleanly in Excel, Google Sheets and Numbers (UTF-8, quoted fields), and text starting with `=`, `+`, `-` or `@` gets a leading apostrophe so it can't run as a spreadsheet formula (CSV injection).
- **Customer directory:** registered customers with contact details, sign-up dates, number of orders, total spent and delivery fees saved through free delivery, plus a total-saved tag above the list. A **Sign-in** column shows how each customer logs in (**Google**, **Google + email** for an email account that linked Google, or **Email**), and a tag counts the Google sign-ins. Passwords and Google IDs are never sent to the page. Totals use the same orders as dashboard revenue (no cancelled or unpaid card orders).

---

## 🛠️ Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | Angular 22 (standalone components, signals, zoneless change detection, built-in control flow), Angular Router (lazy-loaded routes, functional guards), HttpClient with a functional interceptor, template-driven forms, Lucide icons |
| **Styling** | Hand-written CSS3 design system (custom properties, Flexbox, Grid) with no UI framework |
| **Backend** | Node.js, Express.js REST API |
| **Database** | MongoDB with the Mongoose 9 ODM (async schema hooks, `returnDocument: 'after'` updates; works with local MongoDB or MongoDB Atlas) |
| **Payments** | Stripe Checkout (hosted page, test mode) with signed webhooks |
| **Email** | Nodemailer over SMTP (Gmail App Password) |
| **Google sign-in** | Google Identity Services button (popup), ID tokens verified on the server with `google-auth-library` |
| **Auth & security** | JWT (HS256), bcrypt password hashing (12 rounds), role-based access, Helmet security headers, rate limiting, input sanitization, CORS |
| **Tooling** | Angular CLI (Vite/esbuild dev server), nodemon, Morgan request logging |

---

## 📁 Project Structure

```text
pizzazone/
├── client/                         # Angular frontend
│   ├── public/                     # Static assets (favicon)
│   ├── src/
│   │   ├── app/
│   │   │   ├── core/               # App-wide logic
│   │   │   │   ├── api.service.ts       # Typed REST API client (/api/*)
│   │   │   │   ├── auth.service.ts      # Session state (signals + localStorage)
│   │   │   │   ├── cart.service.ts      # Cart state, persisted to localStorage
│   │   │   │   ├── auth.interceptor.ts  # Adds JWT, normalizes HTTP errors
│   │   │   │   ├── guards.ts            # authGuard / adminGuard
│   │   │   │   ├── toast.service.ts     # Toast notifications
│   │   │   │   ├── format.pipes.ts      # price, fmtDate, dateTime, statusClass pipes
│   │   │   │   ├── helpers.ts           # Constants & formatting helpers
│   │   │   │   └── models.ts            # TypeScript interfaces (User, Pizza, Order…)
│   │   │   ├── layout/             # Main layout, navbar, footer
│   │   │   ├── shared/             # <app-icon>, <app-pizza-card>, <app-pizza-detail>, <app-free-delivery-progress>, <app-google-sign-in>, <app-toaster>
│   │   │   ├── pages/
│   │   │   │   ├── home/  menu/  about/  contact/  cart/
│   │   │   │   ├── auth/                # Login & register
│   │   │   │   ├── checkout/  order-confirmation/  dashboard/
│   │   │   │   ├── admin/               # Admin layout, dashboard, pizzas, orders, users
│   │   │   │   └── not-found/           # 404 page
│   │   │   ├── app.routes.ts       # Routes (lazy-loaded) + guards
│   │   │   ├── app.config.ts       # Providers: router, HttpClient, interceptor
│   │   │   └── app.ts              # Root component
│   │   ├── styles/                 # Global design system + per-page stylesheets
│   │   ├── styles.css              # Imports all stylesheets in order
│   │   ├── index.html
│   │   └── main.ts
│   ├── angular.json                # Dev server on port 5173 with API proxy
│   ├── proxy.conf.json             # /api → http://localhost:5000
│   └── package.json
│
├── server/                         # Express REST API (layered architecture)
│   ├── config/
│   │   ├── env.js                  # Validated, frozen config (fails fast on bad env)
│   │   ├── constants.js            # Statuses, categories, fees, limits (single source of truth)
│   │   └── db.js                   # MongoDB connection
│   ├── routes/                     # URL → middleware → controller wiring
│   ├── middleware/                 # JWT protect/optionalAuth/adminOnly, input sanitizer, error handler
│   ├── controllers/                # Thin HTTP layer: read request, call service, send response
│   ├── validators/                 # Request validation + field whitelists (auth, pizza, order)
│   ├── services/                   # Business logic (auth incl. Google sign-in, pizza, order pricing, Stripe payments, emails, dashboard)
│   ├── models/                     # User, Pizza, Order, Setting (Mongoose schemas)
│   ├── scripts/
│   │   ├── seed.js                 # 15 pizzas + demo accounts
│   │   └── createAdmin.js          # Interactive admin creator
│   ├── utils/
│   │   ├── AppError.js             # Error class carrying an HTTP status
│   │   ├── asyncHandler.js         # Forwards async errors to the error middleware
│   │   ├── dto.js                  # Response shapes (never leaks password hashes)
│   │   ├── generateToken.js        # JWT helper
│   │   └── validate.js             # Type checks, password rule, regex escaping
│   ├── .env.example                # Environment template
│   ├── app.js                      # Express app factory (middleware + routes)
│   └── server.js                   # Entry point: DB → seed → listen → graceful shutdown
│
├── LICENSE
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js 20.19+** (Node 22 LTS recommended)
- **MongoDB:** a local install (`mongodb://localhost:27017`) or a free [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) cluster

### 1. Backend

```bash
cd server
npm install
cp .env.example .env      # Windows PowerShell: Copy-Item .env.example .env
```

Edit `server/.env`:

| Variable | Description |
|---|---|
| `PORT` | API port (default `5000`) |
| `MONGODB_URI` | MongoDB connection string. For Atlas, use your cluster string with `/pizzazone` as the database name |
| `JWT_SECRET` | **Required, at least 32 characters** (the server refuses to start otherwise). A long random string, e.g. the output of `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `JWT_EXPIRE` | Token lifetime (default `7d`) |
| `NODE_ENV` | `development` or `production` |
| `CLIENT_URL` | *(optional)* Allowed CORS origin, default `http://localhost:5173` |
| `TRUST_PROXY` | *(optional, production)* Set to `1` behind a proxy or load balancer (Render, Heroku, Nginx) so rate limiting sees the real client IP |
| `STRIPE_SECRET_KEY` | *(optional)* Stripe **test** secret key (`sk_test_…`). The card option appears at checkout only when this is set |
| `STRIPE_WEBHOOK_SECRET` | *(optional)* Webhook signing secret (`whsec_…`) from the Stripe CLI or Dashboard |
| `SMTP_HOST` / `SMTP_PORT` | *(optional)* Mail server for order emails. Gmail: `smtp.gmail.com` and `465` |
| `SMTP_USER` / `SMTP_PASS` | *(optional)* Your Gmail address and a 16-character **App Password** (spaces are fine). Order emails are skipped while these are empty |
| `GOOGLE_CLIENT_ID` | *(optional)* OAuth Web Client ID for **Sign in with Google** (ends in `.apps.googleusercontent.com`). The button is hidden while this is empty |
| `MAIL_FROM` | *(optional)* Sender shown to customers, default `PizzaZone <SMTP_USER>` |
| `SEED_ON_START` | *(optional, production)* `true` to auto-seed an empty database on startup. Off by default in production, so demo accounts are never created by accident |

Then seed the database and start the API:

```bash
npm run seed     # adds 15 pizzas + demo accounts (skips anything that already exists)
npm run dev      # starts the API at http://localhost:5000 (auto-restarts on changes)
```

> **Atlas tip:** if you get `querySrv ECONNREFUSED`, your network's DNS is blocking SRV lookups. In Atlas, open **Connect → Drivers** and use the standard `mongodb://host1,host2,host3/...` connection string instead of `mongodb+srv://`.

### 💳 Card payments with Stripe (test mode, optional)

Card checkout uses **Stripe Checkout**, Stripe's hosted payment page. Card numbers go straight to Stripe and never touch this server, and no real money moves in test mode.

1. Create a free account at [stripe.com](https://stripe.com). Test mode needs no business verification.
2. Copy your **secret** test key from **Developers → API keys** (`sk_test_…`) into `server/.env` as `STRIPE_SECRET_KEY`, then restart the API.
3. At checkout, choose **Card** and pay with test card `4242 4242 4242 4242`, any future expiry date and any CVC. Card `4000 0000 0000 9995` simulates a declined payment.
4. *(Optional)* Receive webhooks locally with the [Stripe CLI](https://docs.stripe.com/stripe-cli):
   ```bash
   stripe listen --forward-to localhost:5000/api/payments/webhook
   ```
   Put the `whsec_…` secret it prints into `STRIPE_WEBHOOK_SECRET`. Without it, payments are still confirmed when the customer returns to the site (see the flow below).

**How the payment flow works**

```
Checkout (Card) → POST /api/payments/checkout
   server prices the cart from the DB → saves an "unpaid" order → creates a Stripe Checkout Session
→ customer pays on Stripe's page
→ Stripe → POST /api/payments/webhook (signature verified) → order marked "paid"
→ customer returns to /order-confirmation/:id?session_id=… → GET /api/payments/verify/:id
   (asks Stripe directly, so it works even without the webhook) → cart cleared
Back button on Stripe → /checkout?canceled=:id → session expired, order cancelled, cart kept
```

**Safety checks:**
- Prices come only from the database.
- The amount Stripe charged must equal the order total before an order is marked paid.
- Webhooks with a bad signature are rejected.
- Marking an order paid is idempotent, so a webhook and the return page can both run safely.
- Abandoned sessions expire after 30 minutes and cancel the order.
- A background job checks with Stripe every 10 minutes on card orders still unpaid after 35 minutes, so a missed webhook or a closed tab can't leave an order in the wrong state.
- Orders with free delivery have no delivery-fee line on the Stripe page.
- Card payments only, always charged in USD (Stripe's automatic currency conversion is turned off).
- Unpaid card orders don't count towards dashboard revenue.

> Go live only after switching to live keys (`sk_live_…`), adding a webhook endpoint in the Stripe Dashboard, and completing Stripe's account activation.

### ✉️ Order confirmation emails with Gmail (optional)

1. Turn on **2-Step Verification** for your Google account.
2. Create an App Password at [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords) (name it e.g. "PizzaZone").
3. Add it to `server/.env` and restart the server:
   ```env
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=465
   SMTP_USER=you@gmail.com
   SMTP_PASS=abcd efgh ijkl mnop
   ```

**How it works:**
- `services/emailService.js` builds the email (HTML plus a plain-text version) and sends it with Nodemailer.
- Sending happens after the order is saved and never blocks or fails an order; problems are only logged. With no SMTP settings, emails are skipped and the server logs one note.
- Card orders are emailed exactly once: marking an order paid is a single atomic update, so if the webhook and the return page confirm the same payment at the same moment, only one of them sends the email.
- Everything a customer typed (name, address, notes) is HTML-escaped before it goes into the email.
- Gmail allows roughly 500 emails a day from a personal account, which is plenty for a demo. For real traffic, switch the SMTP settings to a transactional provider (Resend, Brevo, SendGrid) without code changes.

### 🔵 Sign in with Google (optional)

You need a free **Google Cloud** project and an **OAuth Client ID**. No client secret or billing is needed.

**1. Create a project**
1. Open [console.cloud.google.com](https://console.cloud.google.com/) and sign in.
2. Click the project picker (top left) → **New Project**, name it `PizzaZone`, click **Create**, and make sure it is selected.

**2. Set up the consent screen** (what people see in the Google popup)
1. Menu ☰ → **APIs & Services → OAuth consent screen** (newer layout: **Google Auth Platform → Get started**).
2. Enter the app name `PizzaZone` and your support email, choose **External** as the audience, add a contact email, accept the terms and click **Create**.

**3. Create the Client ID**
1. Open **Clients** (or **Credentials → Create credentials → OAuth client ID**) → **Create client**.
2. Application type: **Web application**, name: `PizzaZone web`.
3. Under **Authorized JavaScript origins**, add exactly `http://localhost:5173` (`http`, `localhost`, no slash at the end). Add your real domain too when you deploy, e.g. `https://pizzazone.example.com`.
4. Leave **Authorized redirect URIs** empty: the button uses a popup, so none is needed.
5. Click **Create** and copy the **Client ID** (it ends in `.apps.googleusercontent.com`). Ignore the client secret; this app does not use it.

**4. Add it to the server**
1. In `server/.env`, paste it after the `=` with no spaces or quotes, and save the file:
   ```env
   GOOGLE_CLIENT_ID=1234567890-abc123.apps.googleusercontent.com
   ```
2. Restart the backend (`Ctrl+C`, then `npm run dev`). Nodemon does not reload `.env` changes on its own.
3. Open `http://localhost:5173/login`: a **Sign in with Google** button now sits above the email form.

**5. Let everyone sign in (publish the app)**
- A new app starts in **Testing** mode, where Google only promises sign-in for the accounts listed under **Audience → Test users**.
- To open it to any Google account, go to **Google Auth Platform → Audience** (older layout: **OAuth consent screen**) and click **Publish app**. PizzaZone only asks for basic profile information (name, email, picture), so no Google review is needed and it goes live straight away.

**Troubleshooting**

| Problem | Fix |
|---|---|
| No Google button at all | `GOOGLE_CLIENT_ID` is empty, the file wasn't saved, or the backend wasn't restarted. `GET http://localhost:5000/api/auth/google/config` should return `"enabled": true` |
| Empty space where the button should be; console says *"The given origin is not allowed for the given client ID"* | Add `http://localhost:5173` to **Authorized JavaScript origins** of *that* client and save. New origins can take 5 minutes or longer to apply |
| *"Access blocked: app has not completed verification"* | The app is in Testing and that account isn't a test user: add it, or publish the app (step 5) |
| *"Admin accounts must sign in with email and password"* | By design: admins can't use Google sign-in |

**How it works:**
- The page loads Google's button script only when the server reports a Client ID (`GET /api/auth/google/config`). Google returns a signed ID token, which the page sends to `POST /api/auth/google`.
- `services/googleVerifier.js` checks the token's signature, expiry and audience (it must be *your* Client ID) with `google-auth-library`. The server never trusts a name or email sent by the browser.
- `authService.googleLogin` finds the customer by Google ID, otherwise by verified email (linking the Google account), otherwise creates a new customer with no password. It then returns the usual PizzaZone JWT, so the rest of the app works the same.
- The Client ID is public by design; there is no client secret to keep.

### 2. Frontend

In a second terminal:

```bash
cd client
npm install
npm start        # or: npm run dev
```

Open **http://localhost:5173**. The dev server forwards `/api` requests to `http://localhost:5000` (see `client/proxy.conf.json`), so no frontend environment file is needed.

### Production build

```bash
cd client
npm run build    # output: client/dist/pizzazone-client/browser
```

Serve that folder with any static host, routing `/api` to the Express server and falling back to `index.html` for client-side routes.

### 🔑 Demo accounts (created by `npm run seed`)

| Role | Email | Password |
|---|---|---|
| **Admin** | `admin@pizzazone.com` | `Admin@12345` |
| **Customer** | `customer@pizzazone.com` | `Customer@12345` |

Change these passwords, or remove the accounts, before deploying anywhere public.

---

## 🏗️ Architecture & Design Patterns

### Backend: layered architecture

```
Request → Route → Middleware (sanitize · auth · role) → Controller → Validator → Service → Model → MongoDB
                                                            ↓ errors (AppError / Mongoose / JWT)
                                                     Central error handler → { success: false, message }
```

Each layer has one job. Controllers know HTTP, services know the business rules, and models know the database.

| Pattern | Where | Why |
|---|---|---|
| **Layered (Controller → Service → Model)** | `controllers/`, `services/`, `models/` | Business rules such as order pricing live in one place and can be reused or tested without HTTP |
| **MVC** | Models + controllers, with Angular as the view | Clear separation between data, request handling and UI |
| **Middleware / Chain of Responsibility** | `middleware/`, `routes/` | Security checks (sanitize → protect → adminOnly) are composed per route instead of repeated in handlers |
| **Factory** | `app.js` (`createApp()`), `AppError.notFound()` and similar helpers | Builds the Express app without starting a server, ready for tests, and creates consistent errors |
| **Singleton config** | `config/env.js` | Environment variables are read and validated once, then frozen; the server won't start with a weak secret |
| **Strategy (lookup map)** | `SORTS` in `pizzaService.js` | Each sort option is a key; unknown values safely fall back to "newest" |
| **DTO** | `utils/dto.js` | Responses always have the same shape and never include password hashes |
| **Whitelist validation** | `validators/` | Only known fields are accepted, which blocks mass-assignment (for example, setting `role: admin`) |
| **Async wrapper** | `utils/asyncHandler.js` | Removes repeated `try/catch` blocks; every error reaches one central handler |
| **Single source of truth** | `config/constants.js` | Models, validators and services share one list of statuses, categories, fees and limits |
| **Graceful shutdown** | `server.js` | On `SIGINT`/`SIGTERM`, the server finishes in-flight requests, then closes the database connection |

**Performance:** placing an order loads all its pizzas with one `$in` query instead of one query per cart line. Money is calculated in integer cents to avoid floating-point rounding errors. Dashboard statistics run in parallel with `Promise.all`.

### Frontend (Angular)

| Pattern | Where | Why |
|---|---|---|
| **Dependency injection + singleton services** | `core/*.service.ts` (`providedIn: 'root'`) | One shared instance of auth, cart, toast and API state across the app |
| **Facade** | `core/api.service.ts` | Components call `api.orders.place()` and never build URLs or HTTP requests themselves |
| **Reactive state with signals** | `AuthService`, `CartService` | `signal` / `computed` give fine-grained UI updates without zone.js |
| **Interceptor** | `core/auth.interceptor.ts` | Adds the JWT, a request timeout and consistent error messages in one place |
| **Guards** | `core/guards.ts` | Route protection (`authGuard`, `adminGuard`) is declared in the router, not in each page |
| **Container / presentational components** | Pages vs. `shared/pizza-card.ts` | Pages load data; small components only display inputs, so they can be reused |
| **Pure pipes** | `core/format.pipes.ts` | Price and date formatting kept out of templates and components |
| **Lazy loading** | `app.routes.ts` (`loadComponent`) | Each page is its own chunk, keeping the first load small |

---

## 🔒 Security

1. **Server-side price validation:** the client never sets prices. Size, crust and topping prices, the delivery fee and the free-delivery minimum come from one server-side list: defaults in `config/constants.js` (`DELIVERY_FEE`, `FREE_DELIVERY_MIN`), overridden by any values an admin saved in the `settings` collection. The delivery fee is decided on the server from the order's subtotal (free at or above the minimum). Meat toppings on vegetarian pizzas are rejected. When an order is placed (`POST /api/orders`), the server loads each pizza by `_id`, checks it is available and calculates the subtotal and total itself.
2. **JWT authentication:** protected endpoints require a `Bearer` token. Angular's `authInterceptor` attaches it to every request automatically.
3. **Role-based access:** admin endpoints need a valid token and `role === 'admin'`, and otherwise return `403 Forbidden`. On the frontend, `authGuard` and `adminGuard` keep users out of pages they can't access, and logged-out users are sent back to the page they wanted after logging in.
4. **Password hashing and policy:** bcrypt with 12 salt rounds; plain-text passwords are never stored or logged. New passwords need 8–72 characters with at least one letter and one number, checked on both the sign-up page and the server.
5. **Login hardening:** a wrong email and a wrong password return the same message and take the same time, so attackers can't find out which emails have accounts.
6. **Google sign-in safety:**
   - Google ID tokens are verified on the server (signature, expiry, and audience must match `GOOGLE_CLIENT_ID`). Only addresses Google marks as verified are accepted.
   - An existing account is linked only through that verified email, and an account already linked to a different Google ID is refused.
   - **Admin accounts can't use Google sign-in** and are never linked; admins always log in with their password.
   - A Google-only account has no password, so a password login for it fails with the usual generic message.
7. **Token safety:** tokens are signed and verified with HS256 only, so forged `alg: none` tokens are rejected. The server won't start without a `JWT_SECRET` of at least 32 characters.
8. **NoSQL-injection protection:** keys starting with `$` or containing `.` are stripped from every request body, query and URL parameter. Auth, profile and order fields must be plain strings, so payloads like `{"email": {"$gt": ""}}` are rejected.
9. **Input validation:**
   - **Pizzas:** admin create and update only accept known fields. Price must be 0–1000, rating 0–5, the category must be one of the five menu categories, and image links must start with `https://`.
   - **Orders:** at most 30 lines per order and 50 of each pizza. Address and phone lengths are limited, and every ID is checked before the database is queried.
10. **Safe search:** menu search text is escaped and capped at 60 characters, so it is matched literally and can't be used for regex injection or ReDoS.
11. **HTTP hardening:** [Helmet](https://helmetjs.github.io/) security headers (CSP, HSTS, `X-Frame-Options`, and more); `X-Powered-By` is removed; JSON and form bodies are capped at 20 KB.
12. **Rate limiting:** the whole API allows 500 requests per 15 minutes per IP, and login, register and Google sign-in allow 20.
13. **Error handling:**
    - Malformed JSON and oversized bodies get clear `4xx` responses.
    - Outside development, server errors return a generic message without internal details or stack traces.
14. **Safe production defaults:** demo accounts are only auto-seeded in production when `SEED_ON_START=true`. Order numbers (`PZ-…`) use cryptographically random suffixes.
15. **Up-to-date dependencies:** `npm audit` reports **0 vulnerabilities** for both the server and the Angular client. On the server this needed an upgrade to Mongoose 9, which ships a patched MongoDB driver (7.x), plus patched `body-parser` and `minimatch`. Run `npm audit` in `server/` and `client/` to re-check after installing.
16. **Safe CSV export:** exported order files neutralise spreadsheet formulas (`=`, `+`, `-`, `@` at the start of a cell), so customer-entered text can't run code when an admin opens the file.

> **Before going live:** change the demo account passwords, use a fresh `JWT_SECRET`, and rotate your database password if it has ever been shared.

---

## 📡 REST API Reference

### 🔐 Auth (`/api/auth`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register a customer (`name`, `email`, `password`, optional `confirmPassword` and `phone`) |
| `POST` | `/api/auth/login` | Public | Log in and receive a JWT and user object |
| `GET` | `/api/auth/me` | Protected | Get the current user |
| `GET` | `/api/auth/google/config` | Public | Whether Google sign-in is on, and the public Client ID |
| `POST` | `/api/auth/google` | Public | Sign in with a Google ID token (`credential`); returns a JWT and user object. Customers only |

### 🍕 Pizzas (`/api/pizzas`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/pizzas/options` | Public | Sizes, crusts and available toppings with their current prices, plus the delivery fee and free-delivery minimum |
| `GET` | `/api/pizzas/options/admin` | Admin | Same, including switched-off toppings |
| `PUT` | `/api/pizzas/options` | Admin | Update prices. Any of `sizes: [{ id, priceDelta }]` (Small −$15–$0, Large $0–$15; Medium is always the menu price), `crusts: [{ id, priceDelta }]` ($0–$10), `toppings: [{ id, price, active }]` ($0–$20), `deliveryFee` ($0–$20; 0 = free) and `freeDeliveryMin` ($0–$500; subtotal for free delivery, 0 = off). Everything is validated before anything is saved |
| `GET` | `/api/pizzas` | Public | List pizzas (`?category=`, `?search=`, `?sort=rating\|price_asc\|price_desc`; admins can add `?showUnavailable=true`) |
| `GET` | `/api/pizzas/:id` | Public | Get one pizza |
| `POST` | `/api/pizzas` | Admin | Create a pizza |
| `PUT` | `/api/pizzas/:id` | Admin | Update a pizza or its availability |
| `DELETE` | `/api/pizzas/:id` | Admin | Delete a pizza |

### 📦 Orders (`/api/orders`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/orders` | Customer | Place an order. Each item: `pizzaId`, `quantity` and optional `size`, `crust`, `toppings[]` and `note`. Prices are recalculated on the server |
| `GET` | `/api/orders/my-orders` | Customer | The logged-in customer's orders |
| `GET` | `/api/orders/:id` | Owner / Admin | Get one order |
| `GET` | `/api/orders/admin/all` | Admin | All orders (`?status=`) |
| `PATCH` | `/api/orders/admin/:id/status` | Admin | Update order status |

### 💳 Payments (`/api/payments`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/payments/config` | Public | `{ cardEnabled }`, which tells the client whether to show the card option |
| `POST` | `/api/payments/checkout` | Customer | Create an unpaid card order and a Stripe Checkout Session; returns its `url` |
| `GET` | `/api/payments/verify/:orderId` | Owner | Confirm the payment with Stripe after the customer returns |
| `POST` | `/api/payments/cancel/:orderId` | Owner | Expire the session and cancel the unpaid order |
| `POST` | `/api/payments/webhook` | Stripe | Signed webhook (`checkout.session.completed` / `expired`); reads the raw body |

### 📊 Users (`/api/users`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/users/me` | Customer | View profile |
| `PATCH` | `/api/users/me` | Customer | Update name or phone |
| `GET` | `/api/users/admin/dashboard` | Admin | Revenue, order, pizza and customer totals, delivery fees waived by free delivery (`deliverySavings`, `freeDeliveryOrders`), plus recent orders |
| `GET` | `/api/users/admin/users` | Admin | List registered customers with `orderCount`, `totalSpent`, `deliverySavings` and `signIn` (`email`, `google` or `both`) |

---

## 🎨 Design System
- **Primary:** `#E63946` (tomato red) · **Accent:** `#F4A261` (crust orange)
- **Background:** `#F8F8F8` with `#FFFFFF` cards and `#1D1D1D` dark sections
- **Typography:** *Poppins* for headings, *Inter* for body text
- **Details:** hover lifts, badge pills, an animated hero (a slowly turning pizza with two compact frosted-glass badges on the plate rim, ★ 4.9 · 2,000+ reviews and 30–40 min · free-delivery info, that float gently without hiding the pizza), a pulsing status tracker and toast notifications. Animations are disabled for users who turn on "reduce motion".

---

## ✅ Highlights

- [x] Full-stack **MEAN** architecture: **Angular** + **Express** + **Node.js** + **MongoDB**
- [x] RESTful API connecting the Angular client to the Express backend
- [x] JWT authentication, bcrypt hashing and role-based admin access
- [x] Sign in with Google (ID tokens verified on the server, account linking by verified email)
- [x] Layered backend (routes → controllers → validators → services → models) with documented design patterns
- [x] Stripe Checkout card payments (test mode) with signed webhooks, amount checks and idempotent confirmation
- [x] Security hardening: Helmet headers, NoSQL-injection sanitizing, input validation, rate limiting and safe error responses
- [x] Modern Angular: standalone components, signals, zoneless change detection, lazy routes, functional guards and interceptors
- [x] Responsive layout tested on mobile (375px), tablet (768px/1024px) and desktop
- [x] Seed script with 15 pizzas and demo accounts

---

## 📄 License

Released under the [MIT License](LICENSE) © 2026 **Bilal Raza**.
