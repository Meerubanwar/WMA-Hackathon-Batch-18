# Sahulat Platform Architecture (`MWAD-F`)

## 1. High-Level System Architecture

```mermaid
flowchart LR
  subgraph Frontend["Client (React 19 + Vite + Tailwind CSS)"]
    Pages["Role Pages (Customer / Provider / Admin)"]
    AuthCtx["AuthContext (JWT)"]
    SockCtx["SocketContext (Real-time Notifications)"]
    Axios["Axios HTTP Client"]
    SIOClient["socket.io-client"]
  end

  subgraph Backend["API & Real-Time Server (Node.js + Express + Socket.IO)"]
    JWTMW["JWT Middleware (protect)"]
    RBACMW["RBAC & Ownership Guards"]
    UploadMW["Multer File Filter (5MB)"]
    Controllers["Domain Controllers"]
    StateMachine["Booking State Machine"]
    SIOServer["Socket.IO Server (JWT Handshake)"]
  end

  subgraph DataAndStorage["Persistence & Media Storage"]
    Mongo[("MongoDB + Mongoose")]
    LocalDisk["Local /uploads (Default)"]
    Cloudinary["Cloudinary (Optional via .env)"]
  end

  Pages --> AuthCtx
  Pages --> SockCtx
  AuthCtx --> Axios
  SockCtx --> SIOClient
  Axios -->|"REST + Authorization Bearer JWT"| JWTMW
  JWTMW --> RBACMW
  RBACMW --> Controllers
  Controllers --> StateMachine
  Controllers --> UploadMW
  UploadMW --> LocalDisk
  UploadMW -.->|"When CLOUDINARY_* configured"| Cloudinary
  Controllers --> Mongo
  StateMachine --> Mongo
  Controllers -->|"Persist Notification + Emit"| SIOServer
  SIOClient <-->|"JWT-Authenticated WebSocket"| SIOServer
```

## 2. Booking Lifecycle & Idempotent Payment Sequence

```mermaid
sequenceDiagram
  actor Customer
  participant API as Express API
  participant DB as MongoDB
  participant IO as Socket.IO
  actor Provider

  Customer->>API: POST /api/bookings (serviceId, slot, address)
  API->>DB: Verify provider status & check slot conflicts
  API->>DB: Create Booking SH-2026-XXXX + initial statusHistory
  API->>DB: Save Notification (BOOKING_CREATED)
  API->>IO: Emit booking:new + notification:new to Provider
  IO-->>Provider: Live New Job Alert

  Provider->>API: PATCH /api/bookings/:id/status (Accepted -> On the way -> In Progress -> Completed)
  API->>DB: Validate state transition & append immutable statusHistory
  API->>IO: Emit booking:updated + notification:new to Customer
  IO-->>Customer: Live Status Update

  Customer->>API: POST /api/wallet/pay/:id (Idempotency-Key: uuid)
  API->>DB: Check existing WalletTransaction for (user, idempotencyKey)
  API->>DB: Atomic $inc (-amount) when walletBalance >= amount
  API->>DB: Create Receipt RCP-2026-XXXX & mark Booking Paid
```
