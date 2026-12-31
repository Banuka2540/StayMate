# StayMate — Member 5 QA Checklist, Bug Tracker & Demo Guide

This guide covers **Day 4 (Integration & Testing)** and **Day 5 (Demo Preparation)** deliverables for **Member 5 (Admin Dashboard, Notifications, Reporting & Testing)**.

---

## 1. Automated Verification Results

- **Backend unit & end-to-end tests** (`cd backend; node --test tests/*.test.js`):
  - `tests/notificationReport.test.js`: 8/8 passing (notification schemas, reservation notifications, duplicate-safe monthly reminders, mark-as-read, CSV formula-escape export, system summary, content report moderation).
  - `tests/adminModule.test.js`: 7/7 passing (User/Hostel defaults, `getAdminOverview`, password-safe `getAllUsers`, provider & hostel approvals with notifications, user status & reservation monitoring updates).
  - `tests/e2eFlow.test.js`: 1/1 passing (full journey: provider approval → hostel approval → reservation confirmation → advance payment → notification generation).
- **Frontend production build** (`cd frontend; npm run build`):
  - Built 47 modules cleanly with Vite.

---

## 2. Demo Accounts & Sample Data (Day 5)

Run the seeder locally with MongoDB connected:

```powershell
cd backend
node scripts/seedDemo.js
```

Or click **Seed demo dataset** directly from `/admin` in the browser (`POST /api/admin/seed-demo`).

| Role | Name | Email | Password | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Admin** | StayMate Administrator | `admin@staymate.lk` | `Admin@StayMate2026` | `Approved` |
| **Student** | Nethmi Perera | `nethmi.perera@ms.sab.ac.lk` | `Student@2026` | `Approved` |
| **Student** | Kavindi Silva | `kavindi.silva@ms.sab.ac.lk` | `Student@2026` | `Approved` |
| **Provider (Approved)** | P.H. Rupawathi (Sawbhagya Hostel) | `sawbhagya.hostel@staymate.lk` | `Provider@2026` | `Approved` |
| **Provider (Approved)** | Saman Fernando (Palm Grove) | `palmgrove@staymate.lk` | `Provider@2026` | `Approved` |
| **Provider (Pending)** | Kasun Jayasinghe (Samanala Lodge) | `samanala.lodge@staymate.lk` | `Provider@2026` | `Pending` |

Sample hostels seeded:
- **Approved (visible in `/search`)**: `Sawbhagya Hostel`, `Palm Grove Student Residence`
- **Pending (hidden until approved)**: `Samanala Lodge`
- **Rejected (hidden from search)**: `Lakeview Annex`

---

## 3. Day 4 Integration & Bug Tracker (Team Ownership)

| ID | Area | Observation / Remaining Integration Item | Owner | Status |
| :--- | :--- | :--- | :--- | :--- |
| **BUG-01** | Auth Middleware | `backend/middleware/authMiddleware.js` and `roleMiddleware.js` are still empty stubs on `aradhya`; routes currently support demo mode until JWT middleware is merged. | Member 1 | Open |
| **BUG-02** | Payments Lint | `frontend/src/pages/PaymentsPage.jsx` triggers `react-hooks/set-state-in-effect` on `loadPayments()` in `useEffect`. | Member 4 | Open |
| **BUG-03** | User Auth Routes | `backend/routes/userRoutes.js` and `authRoutes.js` on `aradhya` need Member 1's latest registration/login merge from `Yuthila`. | Member 1 | Open |
| **BUG-04** | Provider Hostel Forms | Dedicated provider "Add Hostel / Add Room" backend CRUD routes need to be merged from Member 2 before live provider creation works end-to-end. | Member 2 | Open |
| **BUG-05** | Reservation Form API | `BookingPage.jsx` needs Member 4's reservation `POST` endpoint wired into `Reservation` model once merged. | Member 4 | Open |

---

## 4. Day 5 Live Demonstration Flow

1. **Admin Dashboard (`/admin`)**:
   - Show live MongoDB counts for Students, Providers, Hostels, Reservations, Collected Payments, Open Reports, and Unread Alerts.
   - Click **Seed demo dataset** if starting from an empty database.
2. **Provider & Listing Approvals (`/admin/approvals`)**:
   - Show `Samanala Lodge` in `Pending` status and confirm it does **not** appear in `/search`.
   - Approve `Samanala Lodge` with an optional note → navigate to `/search` to show it is now visible to students, and check `/notifications` under the **Provider** role to show the automatic `Listing approved` notification.
3. **User Management (`/admin/users`)**:
   - Filter by role (`Student`, `Provider`, `Admin`), search, and demonstrate Activate/Suspend actions.
4. **Reservation & Payment Monitoring (`/admin/reservations` & `/admin/payments`)**:
   - Filter reservations by status, update a reservation to `Confirmed`, and verify both Student and Provider notifications update.
   - Inspect payment records and refund flow in `/admin/payments`.
5. **Notification Center (`/notifications`) & System Reports (`/reports`)**:
   - Use the header bell dropdown to switch between `Student`, `Provider`, and `Admin` views.
   - Trigger **Monthly rent reminders** and export live CSV reports (`Overview`, `Payments`, `Reservations`, `Hostels`, `Users`, `Notifications`, `Reported Content`).
   - Flag a listing via **Report** on `/stay/:stayName` and resolve it in `/reports` → **Reported content**.
