# StayMate

Web Based Student Accommodation finding Platform developed as a Community Project to help students find suitable accommodation near Sabaragamuwa University.

Main Modules in StayMate project: 


## Main Modules

| # | Module | Purpose |
|---:|---|---|
| 1 | User Authentication & Authorization | Secure registration, login, logout, password management, JWT authentication, and role-based access. |
| 2 | Student Management | Maintain student profiles, university details, student IDs, reservation and payment histories, saved payment methods, and notifications. |
| 3 | Hostel Provider Management | Support provider registration, provider profiles, hostel registration, verification, dashboards, and listing management. |
| 4 | Hostel & Room Management | Allow providers to create and maintain hostel and room information, images, prices, facilities, and availability. |
| 5 | Hostel Search & Discovery | Help students find accommodation using search and filters, view listing details, and locate hostels on a map. |
| 6 | Reservation Management | Support room selection, move-in dates, reservations, advance payments, confirmations, cancellations, and reservation history. |
| 7 | Payment Management | Manage payment methods, advance and monthly rental payments, confirmations, payment status, history, and transaction records. |
| 8 | Administration | Provide administrative controls for users, providers, listings, reported listings, reservations, and payments. |
| 9 | Notification & Reporting | Send reservation, payment, reminder, and listing-approval notifications, and provide basic system reports. |

## Backend API

The Express API is in `backend/`. It connects to MongoDB before listening; configure
`MONGO_URI` and a strong `JWT_SECRET` in the repository-root `.env` file. `PORT`
defaults to `5000`. The Atlas cluster must be running and allow connections from
the server's network. Reservation and payment verification use MongoDB
transactions, so the database must support transactions (Atlas or a replica set).

Main route groups:

| Route | Purpose |
|---|---|
| `/api/auth` | Student/provider registration, login, and current-user lookup |
| `/api/users` | Profile and password changes; admin user lookup |
| `/api/hostels` | Approved listing search, provider CRUD, and review submission |
| `/api/rooms` | Public room availability and provider room management |
| `/api/reservations` | Student requests, provider decisions, and reservation history |
| `/api/payments` | Payment records and history |
| `/api/admin` | User/listing moderation, reservation/payment views, reports, payment verification |
| `/health` | API and MongoDB connection status |

Public registration only accepts `User` and `Provider`; it cannot create
administrators. To create the initial administrator, set
`ADMIN_BOOTSTRAP_NAME`, `ADMIN_BOOTSTRAP_EMAIL`, and `ADMIN_BOOTSTRAP_PASSWORD`
in the root `.env`, then run `npm run create-admin` from `backend/`. The command
refuses to run once an administrator exists. Alternatively, set a private
`ADMIN_BOOTSTRAP_TOKEN` of at least 32 characters in the root `.env`, restart
the backend, then use **Create the first administrator** at `/admin/login`.
That setup requires the token, creates only the first administrator in a
transaction, and permanently closes after successful creation. Do not commit or
share the token. Generate one locally with
`node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`
from `backend/`, add it as `ADMIN_BOOTSTRAP_TOKEN` in the root `.env`, and
restart the backend. Administrators sign in at `/admin/login`. The console
includes member/provider management, provider and listing review, reservation
and payment monitoring, and reported-content handling.

For local/demo browsing, run `npm run seed:demo-hostels -- --confirm-demo-database`
from `backend/` while connected to a disposable development or test database.
This idempotently adds 20 clearly labeled demo hostels and 40 rooms under an
approved demo provider, and generates local illustrative PNG placeholders for
their listing images. These are generated illustrations, not real property
photos. The command refuses to run when `NODE_ENV=production`.

Payments currently create pending ledger records only. No payment gateway is
configured, no card details are accepted, and payment verification returns
unavailable until a trusted gateway is integrated. Pending records must never be
treated as successful charges. Monthly rent records also require a confirmed
reservation and an already verified deposit. Notifications, refund processing,
saved payment methods, and live payment collection are not configured.

Cookie-authenticated frontend origins are controlled by `CORS_ORIGINS` (or
`FRONTEND_ORIGIN`), as a comma-separated list. The local default is
`http://localhost:5173`; deployments must set their actual frontend origin.

Hostel images are uploaded to server-side disk storage through the provider
workspace. The API accepts up to 8 JPEG, PNG, or WebP files per request, each
limited to 5 MB, and verifies image signatures before publishing generated
filenames. Configure persistent storage and backups for the backend
`uploads/hostels` directory before production use.

Public search, listing details, room availability, student reservations,
provider management, administrator moderation, and report handling use the API.
Distance-to-campus calculations and map views are not available because
residence coordinates are not currently stored.

Run backend checks from `backend/` with `npm test`. MongoDB-backed API flows
require a reachable database and should be tested separately from the isolated
HTTP tests. Reservation and payment integration tests require an isolated
transaction-capable MongoDB replica set; do not point tests at production data.
Run frontend checks from `frontend/` with `npm run lint` and `npm run build`.