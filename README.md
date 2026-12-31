# StayMate

**Web-Based Student Accommodation Management Platform** developed for **IS5109 – IS Project for Community** (Group No. 17, Department of Computing & Information Systems, Faculty of Computing, Sabaragamuwa University of Sri Lanka), in collaboration with community partner **Sawbhagya Hostel, Pabahinna**.

StayMate connects university students, hostel providers, and platform administrators on a centralized platform to discover verified boarding places, manage rooms and availability, process room reservations and rental payments, send automated notifications, and monitor platform activity.

---

## Tech Stack

- **Frontend:** React 19, Vite, Tailwind CSS v4, React Router v7
- **Backend:** Node.js, Express 5, REST API
- **Database:** MongoDB Atlas with Mongoose 9
- **Security & Auth:** `bcryptjs` password hashing, JWT (`jsonwebtoken`), environment-based configuration (`dotenv`)

---

## System Modules

| # | Module | Purpose |
| ---: | :--- | :--- |
| 1 | **User Authentication & Authorization** | Registration, login, password hashing, JWT authentication, and role-based access (`Student`, `Provider`, `Admin`). |
| 2 | **Student Management** | Student profiles, university details, student IDs, reservation history, payment history, and notifications. |
| 3 | **Hostel Provider Management** | Provider registration, account verification/approval, provider dashboard, and listing management. |
| 4 | **Hostel & Room Management** | Add/edit hostels, upload images, manage room types, prices, facilities, and bed availability. |
| 5 | **Hostel Search & Discovery** | Search and filter approved hostels by location, price, residence type, room type, and facilities, plus residence details. |
| 6 | **Reservation Management** | Room selection, move-in date selection, advance reservation workflow, confirmations, and cancellations. |
| 7 | **Payment Management** | Advance and monthly rental payments (without storing raw card numbers/CVV), payment history, transaction IDs, and refunds. |
| 8 | **Administration** | Manage registered users, approve/reject providers and hostel listings, monitor reservations and payments, and moderate reported content. |
| 9 | **Notification & Reporting** | Reservation, payment, monthly rent reminder, and listing-approval notifications, live system analytics, CSV exports, and content reporting. |

---

## Project Structure

```text
StayMate/
├── backend/
│   ├── config/          # MongoDB connection (db.js)
│   ├── controllers/     # adminController, authController, notificationController, paymentController, reportController
│   ├── middleware/      # authMiddleware, roleMiddleware
│   ├── models/          # User, Hostel, Reservation, Payment, Notification, ContentReport
│   ├── routes/          # adminRoutes, hostelRoutes, paymentRoutes, notificationRoutes, reportRoutes, authRoutes, userRoutes
│   ├── scripts/         # seedDemo.js CLI seeder
│   ├── services/        # notificationService, seedService
│   ├── tests/           # Unit & E2E tests (notificationReport, adminModule, e2eFlow)
│   └── server.js        # Express entry point
├── docs/
│   └── TESTING_AND_DEMO_GUIDE.md
├── frontend/
│   └── src/
│       ├── api/         # adminApi.js, notificationApi.js, paymentApi.js
│       ├── components/  # Layout, Icon, StayCard, AdminNav, ReportListingModal
│       ├── context/     # NotificationContext, useNotifications
│       ├── data/        # Sample stay listings fallback
│       ├── pages/       # Home, Search, StayDetails, Booking, Payments, ProviderAuth, Admin*, Notifications, Reports
│       └── App.jsx
└── README.md
```

---

## Getting Started

### Prerequisites
- **Node.js** (v18+ recommended)
- **MongoDB Atlas** connection string (or local MongoDB instance)

### 1. Configure Environment Variables
Create a `.env` file in the repository root (`StayMate/.env`):

```env
MONGO_URI=your_mongodb_connection_string
PORT=5000
JWT_SECRET=your_jwt_secret
```

### 2. Install Dependencies

```powershell
cd D:\github\StayMate\backend
npm install

cd D:\github\StayMate\frontend
npm install
```

### 3. Run the Backend

```powershell
cd D:\github\StayMate\backend
npm start
```
The API server starts at `http://127.0.0.1:5000` (health check: `GET /api/test`).

### 4. Run the Frontend

```powershell
cd D:\github\StayMate\frontend
npm run dev
```
Open **http://localhost:5173** in your browser.

### 5. Seed Sample Demo Data (Optional)
Populate sample Student, Provider, and Admin accounts, hostels (`Approved`, `Pending`, `Rejected`), rooms, reservations, payments, notifications, and content reports:

```powershell
cd D:\github\StayMate\backend
node scripts/seedDemo.js
```
You can also click **Seed demo dataset** directly in the UI at `/admin`.

---

## Key Frontend Routes

| Area | Route | Description |
| :--- | :--- | :--- |
| **Student Discovery** | `/` , `/search` , `/stay/:stayName` | Home page, search & filters (shows admin-approved listings), hostel details & listing reporting |
| **Booking & Payments** | `/booking` , `/payments` | Room reservation flow, advance & monthly rent checkout, payment history |
| **Provider Auth** | `/provider/sign-in` , `/provider/create-account` | Hostel provider registration and sign-in |
| **Admin Dashboard** | `/admin` | Live KPI overview and quick demo seeder |
| **Admin Management** | `/admin/users` , `/admin/approvals` | Manage registered users; approve/reject providers and hostel listings |
| **Admin Monitoring** | `/admin/reservations` , `/admin/payments` | Monitor reservations and payment records, issue refunds |
| **Notifications** | `/notifications` | Role-aware Notification Center (`Student` / `Provider` / `Admin`) + monthly rent reminders |
| **Reports & Moderation** | `/reports` | System analytics, CSV exports, print reports, and reported content moderation |

---

## Backend API Overview

| Prefix | Highlights |
| :--- | :--- |
| `/api/hostels` | `GET /` returns only `Approved` hostel listings for student search |
| `/api/payments` | `POST /`, `GET /my`, `GET /`, `PATCH /:id/status`, `GET /:id` |
| `/api/notifications` | `GET /`, `GET /unread-count`, `POST /`, `POST /reminders/monthly`, `POST /seed-demo`, `PATCH /:id/read`, `PATCH /read-all`, `DELETE /:id` |
| `/api/reports` | `GET /summary`, `GET /export?type=overview\|payments\|reservations\|hostels\|users\|notifications\|content-reports`, `GET /content`, `POST /content`, `PATCH /content/:id/status` |
| `/api/admin` | `GET /overview`, `POST /seed-demo`, `GET /users`, `PATCH /users/:id/status`, `DELETE /users/:id`, `GET /providers`, `PATCH /providers/:id/approval`, `GET /hostels`, `PATCH /hostels/:id/approval`, `GET /reservations`, `PATCH /reservations/:id/status` |

---

## Testing & Verification

Run the backend test suite:

```powershell
cd D:\github\StayMate\backend
node --test tests/notificationReport.test.js tests/adminModule.test.js tests/e2eFlow.test.js
```

Build the frontend for production:

```powershell
cd D:\github\StayMate\frontend
npm run build
```

For sample demo credentials, the QA checklist, and the team bug tracker, see [docs/TESTING_AND_DEMO_GUIDE.md](docs/TESTING_AND_DEMO_GUIDE.md).
