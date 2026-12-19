# 🍕 PizzaZone

A full-stack pizza delivery app built with **Angular**, **Express**, **Node.js** and **MongoDB** (MEAN). Customers order and track pizzas; admins manage the menu, prices, orders and customers.

🎥 **[Watch the demo on YouTube](https://youtu.be/C9P8E8xytK4)**

## Features

**Customers**
- Browse, search and filter the menu by category
- Customize pizzas: size, crust, extra toppings and notes, with live pricing
- Cart with a free-delivery progress bar (free over $30 by default)
- Checkout with **Cash on Delivery** or **card via Stripe** (test mode)
- Order tracking, order history with one-click reorder, and a confirmation email
- **Sign in with Google** or email and password
- Responsive on phone, tablet and desktop

**Admins** (`/admin`)
- Separate sign-in page at `/admin/login`: email and password only, no Google
- Dashboard with revenue, orders, customers and recent orders
- Add, edit, delete and mark pizzas sold out
- Edit size, crust, topping and delivery prices, and the free-delivery amount
- Manage order status, and export orders to CSV
- Customer list with orders, spend and sign-in method (Google or email)

## Tech Stack

| | |
|---|---|
| **Frontend** | Angular 22 (standalone components, signals, zoneless), plain CSS |
| **Backend** | Node.js, Express |
| **Database** | MongoDB with Mongoose 9 (local or Atlas) |
| **Payments** | Stripe Checkout |
| **Auth** | JWT, bcrypt, Google Identity Services |
| **Email** | Nodemailer (Gmail SMTP) |

## Getting Started

**Requirements:** Node.js 20.19+ and MongoDB (local or a free [Atlas](https://www.mongodb.com/cloud/atlas) cluster).

### 1. Backend

```bash
cd server
npm install
cp .env.example .env    # then fill in the values below
npm run seed            # 15 pizzas + demo accounts
npm run dev             # http://localhost:5000
```

| Variable | Required | Description |
|---|---|---|
| `MONGODB_URI` | ✅ | MongoDB connection string (database name `pizzazone`) |
| `JWT_SECRET` | ✅ | Random string, at least 32 characters |
| `STRIPE_SECRET_KEY` | | Stripe test key (`sk_test_…`) to enable card payments |
| `STRIPE_WEBHOOK_SECRET` | | Stripe webhook secret (`whsec_…`) |
| `SMTP_USER` / `SMTP_PASS` | | Gmail address and [App Password](https://myaccount.google.com/apppasswords) for order emails |
| `GOOGLE_CLIENT_ID` | | Google OAuth Client ID to enable Google sign-in |

Optional features stay hidden until their keys are set. See `.env.example` for all settings.

### 2. Frontend

```bash
cd client
npm install
npm start               # http://localhost:5173
```

### Demo accounts

| Role | Sign in at | Email | Password |
|---|---|---|---|
| Admin | http://localhost:5173/admin/login | `admin@pizzazone.com` | `Admin@12345` |
| Customer | http://localhost:5173/login | `customer@pizzazone.com` | `Customer@12345` |

> Change these before deploying publicly.

## Optional Setup

**Stripe (test mode):** add your test secret key from the [Stripe dashboard](https://dashboard.stripe.com/test/apikeys) and pay with card `4242 4242 4242 4242`, any future date and any CVC.

**Google sign-in:**
1. In [Google Cloud Console](https://console.cloud.google.com/), create a project and set up the OAuth consent screen (External).
2. Create an **OAuth Client ID** (Web application) with the authorized JavaScript origin `http://localhost:5173`.
3. Put the Client ID in `GOOGLE_CLIENT_ID` and restart the server.

**Order emails:** turn on 2-Step Verification on your Google account, create an App Password, and set `SMTP_USER` and `SMTP_PASS`.

## Security

- Prices and totals are always calculated on the server
- Card payments are verified with Stripe (signed webhooks, amount check)
- Google sign-in tokens are verified on the server; admins can only use a password
- Passwords hashed with bcrypt; JWT with role-based admin access
- Helmet headers, rate limiting, input validation and NoSQL-injection protection
- `npm audit`: 0 vulnerabilities

## Project Structure

```text
pizzazone/
├── client/                  # Angular frontend
│   └── src/
│       ├── app/
│       │   ├── core/        # Services (API, auth, cart), guards, models
│       │   ├── layout/      # Navbar, footer
│       │   ├── shared/      # Reusable components (pizza card, Google button…)
│       │   └── pages/       # Home, menu, cart, checkout, dashboard, admin…
│       └── styles/          # Page stylesheets
│
├── server/                  # Express API
│   ├── config/              # Environment, constants, database
│   ├── routes/              # API endpoints
│   ├── controllers/         # Request handling
│   ├── services/            # Business logic (orders, payments, email, Google)
│   ├── models/              # User, Pizza, Order, Setting
│   ├── middleware/          # Auth, validation, errors
│   ├── validators/          # Input checks
│   ├── scripts/             # Seed data, create admin
│   └── .env.example         # Settings template
│
└── README.md
```

## License

[MIT](LICENSE) © 2026 Bilal Raza
