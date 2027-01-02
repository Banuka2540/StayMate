# StayMate FR01–FR25 Verification

## Result summary

The React application now calls the Express API for discovery, reservations, student account pages, provider workflows, administrator workflows, and reports. The backend has role/ownership checks, moderation states, bounded disk uploads, price/capacity validation, reservation transactions, and a pending-only payment ledger.

The full workflow is **not signed off**. MongoDB-backed tests could not run because no isolated transaction-capable test database is configured. Real payment collection and verification are intentionally blocked until a trusted gateway is configured. Functional rows marked PARTIAL have implementation evidence, but do not have end-to-end MongoDB evidence.

## Requirement traceability

| FR | Status | Implementation/evidence | Remaining validation or limitation |
|---|---|---|---|
| FR01 | PARTIAL | Student registration UI and server-assigned User role; malformed optional profile data is rejected. API tests cover role tampering and profile input validation. | Registration persistence/duplicate behavior needs isolated MongoDB tests. |
| FR02 | PARTIAL | HTTP-only JWT session cookie, current-user lookup, role-gated routes, and login forms. API tests cover missing/invalid tokens. | Valid login, expiry, logout persistence, and role access need database-backed tests. |
| FR03 | PARTIAL | Home/search fetch public listings from the API; server filters by approved hostel and active provider. | Provider verification still permits legacy accounts with no status; visibility needs database-backed tests. |
| FR04 | PARTIAL | Search supports text/location, price range, provider preference, room type, amenities, sorting, and server pagination. | Distance filters were removed because coordinates are not stored. Combination behavior needs DB tests. |
| FR05 | PARTIAL | Hostel detail loads approved residence information and real room records. | Slug and optional-field behavior needs database-backed API tests. |
| FR06 | PARTIAL | Public room endpoint returns available rooms with beds remaining; UI displays capacity and rates. | Availability consistency needs DB tests. |
| FR07 | BLOCKED | Authenticated student reservation UI posts room/date/duration and guest details; controller uses a transaction and checks overlapping inventory. | No `TEST_MONGO_URI` or `backend/.env.test` is configured, so transaction, rollback, and concurrency cases were not executed. |
| FR08 | BLOCKED | Checkout creates a reservation-deposit payment record as pending and accepts no card details. Unit coverage confirms the verification controller returns 503 without a gateway. | Trusted gateway is not configured; no successful payment path is enabled. |
| FR09 | BLOCKED | UI offers monthly-rent record creation only for confirmed reservations with a verified deposit; backend validates periods and leaves records pending. | Depends on a verified deposit, which cannot currently be produced without a gateway. |
| FR10 | PARTIAL | Student payment history is loaded from the payer-scoped API and displays payment status. | Ownership/data isolation needs database-backed tests. |
| FR11 | PARTIAL | Student reservation history is API-backed and supports cancellation through the owned-reservation endpoint. | Status transitions and cross-account denial need database-backed tests. |
| FR12 | PARTIAL | Provider signup assigns Provider role server-side and new providers are pending verification. | Persistence and administrator approval workflow need database-backed tests. |
| FR13 | PARTIAL | Provider workspace creates owned draft listings and submits them for review. | Ownership, persistence, and moderation transitions need database-backed tests. |
| FR14 | PARTIAL | Provider UI uploads images to disk storage; Multer limits files/size, verifies supported image signatures, generates filenames, and serves from the hostel image directory. Signature detection has unit coverage. | Full upload, ownership, size-limit, storage, and static-delivery tests need an isolated environment. |
| FR15 | PARTIAL | Provider workspace creates, updates, and deletes owned rooms; deletion protects reservation history. | CRUD, ownership, and active-reservation cases need database-backed tests. |
| FR16 | PARTIAL | Room and listing price inputs are bounded and validated server-side; UI displays persisted prices. | Boundary persistence/display behavior needs database-backed tests. |
| FR17 | PARTIAL | Provider can edit capacity and available beds; controller prevents availability below active reservations and booking uses a transaction. | Concurrent update/booking behavior needs transaction-capable MongoDB tests. |
| FR18 | PARTIAL | Provider reservation list is filtered to the authenticated provider. | Multi-provider isolation needs database-backed tests. |
| FR19 | PARTIAL | Provider can edit owned listings; edits to approved/rejected listings return to review. | Owner denial and re-review workflow need database-backed tests. |
| FR20 | PARTIAL | Admin UI lists/searches members and can suspend/restore accounts through admin-only APIs. | Status persistence and non-admin denial need database-backed tests. |
| FR21 | PARTIAL | Admin UI can approve/reject providers; provider routes require approval except for legacy records without the field. | Persisted transitions need DB tests; the legacy compatibility exception is a remaining security finding below. |
| FR22 | PARTIAL | Admin UI approves/rejects pending listings; public discovery excludes non-approved listings. | Moderation persistence and public visibility need database-backed tests. |
| FR23 | PARTIAL | Admin reservation workspace reads persisted reservations and statuses from admin-only APIs. | Authorization and data accuracy need database-backed tests. |
| FR24 | PARTIAL | Admin payment workspace reads ledger records without offering a fake paid/verification action. | Gateway-based verification is intentionally unavailable; payment data flow needs database-backed tests. |
| FR25 | PARTIAL | Signed-in users/providers can submit listing reports; admins can view the queue and mark reports handled. | Persistence, duplicate handling, and admin authorization need database-backed tests. |

## Executed checks

| Command | Result |
|---|---|
| `backend: npm test` | PASS — 16/16 tests |
| `frontend: npm run lint` | PASS |
| `frontend: npm run build` | PASS |
| `backend: npm audit --omit=dev` | PASS — 0 production dependency vulnerabilities |
| `backend: npm audit` | Two moderate development-only minimatch advisories remain through nodemon; remediation was not selected. |

## Security review and dependency status

The specialist review covered the touched application trust boundaries and reported one finding. It was not a full application sign-off and did not verify the legacy-account precondition against a live database.

| # | Severity | File | Lines | Vulnerability | Confidence |
|---|---|---|---|---|---|
| 1 | 🟡 MEDIUM | `backend/middleware/roleMiddleware.js`; `backend/controllers/hostelController.js` | 12–17; 34–40 | Provider records missing `providerVerificationStatus` are treated as approved for provider operations and public visibility. | 8/10 |

The Mongoose high-severity advisories were remediated by upgrading Mongoose from 9.12.1 to 9.13.5. The resolved MongoDB driver is 7.9.0. `npm audit --omit=dev` is clean. Two moderate minimatch advisories remain in the development dependency tree. The legacy-provider verification finding above was not changed in this pass.

## Constraints and next verification gate

- Configure a dedicated transaction-capable MongoDB replica set via `TEST_MONGO_URI` (or `backend/.env.test`) and run end-to-end authorization, CRUD, reservation, payment-ledger, upload, moderation, and report tests. Do not use production data.
- Configure and integrate a trusted payment gateway before enabling successful-payment verification or monthly rent collection.
- Decide how legacy providers should be migrated to an explicit verification status before treating the legacy-provider finding as resolved.
- Add residence coordinates before restoring any distance-to-campus filtering.
