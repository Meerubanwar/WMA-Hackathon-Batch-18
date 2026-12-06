# Sahulat Platform — MERN + Socket.IO (`MWAD-F`)

Full-stack services marketplace built for **Saylani IT FemHack 2026**. Customers book verified home and health services, providers manage jobs in real time over JWT-authenticated Socket.IO, and admins verify providers and monitor marketplace analytics.

---

## Core Features & Stretch Goals Implemented

1. **Auth & Server-Side RBAC**:
   - JWT authentication (`Authorization: Bearer <token>`), `bcryptjs` password hashing, and role guards (`Customer`, `Provider`, `Admin`).
   - Admin signup requires a valid `ADMIN_INVITE_CODE` checked on the backend.
   - Ownership checks on every booking, payment, receipt, and notification route.
2. **Provider Management & Uploads**:
   - Multer multipart upload (`server/uploads/` by default) with optional Cloudinary persistence when `CLOUDINARY_*` environment variables are configured.
   - Admin verification/rejection workflow with live Socket.IO notifications and **Verified** badge displayed to customers.
3. **Booking Lifecycle & Immutable Audit History**:
   - Sequential tracking numbers (`SH-2026-0001`) generated atomically via MongoDB `Counter`.
   - Enforced state machine: `Requested -> Accepted -> On the way -> In Progress -> Completed` (plus `Cancelled` before `On the way`).
   - Append-only `statusHistory` protected by Mongoose `immutable` schema constraints and `pre('save')` guards.
4. **Real-Time with Socket.IO + Stored Notifications**:
   - JWT handshake verification in `io.use(...)`.
   - Live `booking:new`, `booking:updated`, `provider:verification`, and `notification:new` events persisted in MongoDB with unread count and mark-as-read endpoints.
5. **Simulated Wallet Payment with Idempotency**:
   - `Idempotency-Key` enforcement backed by a unique `{ user, idempotencyKey }` index and atomic `$inc` balance check—preventing double charges on retries.
   - Printable Receipt page (`RCP-2026-XXXX`) per booking.
6. **Admin Dashboard**:
   - Aggregated analytics (bookings by status, category, area; simulated revenue), provider verification queue, and searchable/filterable booking explorer.
7. **Stretch Goals Included**:
   - **QR Code Public Tracking**: Every receipt generates a QR code pointing to `/track/:trackingNumber` with limited non-sensitive tracking data.
   - **Reviews & Rating Aggregation**: Customers can rate completed bookings (`1–5` stars), automatically updating `ratingAvg` and `ratingCount` on `ProviderProfile`.
   - **CSV & PDF Export**: Admin dashboard supports filtered CSV download and print-to-PDF reports.
   - **Availability Calendar & Slot Conflict Prevention**: Providers configure weekly hours; overlapping or out-of-hours bookings are rejected (`409 Conflict`).

---

## Tech Stack

- **Frontend**: React 19, Vite 6, Tailwind CSS v4, React Router, Context API, Axios, React Hook Form, `socket.io-client`, `qrcode.react`, `lucide-react`
- **Backend**: Node.js, Express, MongoDB + Mongoose, JWT, `bcryptjs`, Socket.IO, Multer, Cloudinary (optional), Helmet, CORS

---

## Quick Start

### 1. Configure Environment Variables

Create `server/.env` from `server/.env.example`:
```bash
cp server/.env.example server/.env
```
Set `MONGO_URI` (local MongoDB `mongodb://127.0.0.1:27017/sahulat_db` or your MongoDB Atlas connection string), `JWT_SECRET`, and `ADMIN_INVITE_CODE`.
*(Optional)* Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` to store uploads in Cloudinary instead of local `server/uploads/`.

Create `client/.env` from `client/.env.example`:
```bash
cp client/.env.example client/.env
```

### 2. Install Dependencies

```bash
npm install --prefix server
npm install --prefix client
```

### 3. Seed Synthetic Pakistani Demo Data

```bash
npm run seed --prefix server
```

**Seeded Accounts** (Password for all: `Sahulat@2026`):
- **Admin**: `admin@sahulat.pk`
- **Customer**: `zainab@sahulat.pk` (Wallet: PKR 18,500), `bilal@sahulat.pk`, `hira@sahulat.pk`
- **Provider (Verified)**: `tariq.ac@sahulat.pk`, `sadia.health@sahulat.pk`, `kamran.fix@sahulat.pk`, `farhan.clean@sahulat.pk`
- **Provider (Pending Verification)**: `usman.pending@sahulat.pk`

### 4. Run Development Servers

In terminal 1 (Backend + Socket.IO on port `5000`):
```bash
npm run dev --prefix server
```

In terminal 2 (Frontend on port `5173`):
```bash
npm run dev --prefix client
```

### 5. Run Server Unit Tests

```bash
npm test --prefix server
```

---

## Deliverables Included

- **Architecture Diagram**: [`docs/architecture.md`](docs/architecture.md)
- **Postman Collection**: [`docs/sahulat.postman_collection.json`](docs/sahulat.postman_collection.json)
- **Environment Templates**: [`server/.env.example`](server/.env.example) & [`client/.env.example`](client/.env.example)

---

## AI Tools Declaration

In accordance with FemHack 2026 rules, **Antigravity AI coding assistant** was used during development to help design the architecture, scaffold boilerplate, implement backend/frontend modules, and verify tests/builds. All code, schemas, and security checks were reviewed for explainability.
