# Free Ticket Frontend — Design Document

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS v4 |
| HTTP Client | Axios |
| Auth | JWT (cookie + localStorage) |
| State | React Context + useState |

---

## Backend API Reference

Base URL: `http://localhost:3000/api/v1`

### Auth — no authentication required

| Method | Path | Body | Response |
|---|---|---|---|
| POST | `/auth/register` | `{ name, email, password }` | `{ accessToken: string }` |
| POST | `/auth/login` | `{ email, password }` | `{ accessToken: string }` |

> JWT payload: `{ sub: uuid, email: string, role: "admin" | "user", iat, exp }`

### Concerts — `Authorization: Bearer <accessToken>`

| Method | Path | Query | Response |
|---|---|---|---|
| GET | `/concerts` | `page`, `limit` | `{ data: Concert[], total, page, limit }` |
| GET | `/concerts/:id` | — | `Concert` |

### Reservations — `Authorization: Bearer <accessToken>`

| Method | Path | Body | Response |
|---|---|---|---|
| POST | `/reservations` | `{ concertId: uuid }` | `Reservation` |
| DELETE | `/reservations/:id` | — | `Reservation` |
| GET | `/reservations` | `page`, `limit` | `{ data: Reservation[], total, page, limit }` |

> GET /reservations returns current user's own reservations (relations: concert)

### Admin — `x-admin-key: <ADMIN_API_KEY>` header

| Method | Path | Body | Response |
|---|---|---|---|
| POST | `/admin/concerts` | `{ name, description?, totalSeats }` | `Concert` |
| DELETE | `/admin/concerts/:id` | — | 204 No Content |
| GET | `/admin/reservations` | `page`, `limit` | `{ data: Reservation[], total, page, limit }` |

> GET /admin/reservations returns ALL reservations (relations: user, concert)

---

## TypeScript Types

```typescript
// lib/types.ts

export interface Concert {
  id: string;
  name: string;
  description: string | null;
  totalSeats: number;
  reservedSeats: number;      // seats already reserved
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'user';
}

export interface Reservation {
  id: string;
  userId: string;
  concertId: string;
  status: 'active' | 'cancelled';
  reservedAt: string;
  cancelledAt: string | null;
  concert?: Concert;          // populated in GET /reservations
  user?: User;                // populated in GET /admin/reservations
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

export interface JwtPayload {
  sub: string;
  email: string;
  role: 'admin' | 'user';
  iat: number;
  exp: number;
}
```

---

## Auth Design

### Token Storage

| Key | Storage | Used By |
|---|---|---|
| `accessToken` | localStorage + cookie | Axios interceptor, Middleware |
| `adminKey` | localStorage + cookie | Axios interceptor (admin routes), Middleware |
| `role` | localStorage + cookie | Middleware redirect, Axios interceptor |

Cookies are needed because Next.js Middleware runs on the Edge (no localStorage access).

### Login Flow

```
User enters email + password
  → POST /auth/login → { accessToken }
  → decode JWT → check role field
  → if role === 'admin':
      show "Enter Admin Key" step
      store accessToken + adminKey → redirect /admin/concerts
  → if role === 'user':
      store accessToken → redirect /user
```

Admin has **both** `accessToken` (JWT) and `adminKey`:
- `accessToken` → used for GET `/concerts` (listing concerts in admin overview)
- `adminKey` → used for POST/DELETE `/admin/concerts` and GET `/admin/reservations`

### Axios Instance (`lib/axios.ts`)

```typescript
const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
});

// Request interceptor
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  const adminKey = localStorage.getItem('adminKey');

  if (token) {
    config.headers['Authorization'] = `Bearer ${token}`;
  }
  if (adminKey && config.url?.startsWith('/admin')) {
    config.headers['x-admin-key'] = adminKey;
  }
  return config;
});

// Response interceptor — handle 401
api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      clearAuth();
      window.location.href = '/login';
    }
    return Promise.reject(error);
  },
);
```

### Middleware (`middleware.ts`)

```
/admin/*  → require cookie role=admin AND adminKey exists
/user/*   → require cookie role=user OR role=admin AND accessToken exists
/login    → redirect /admin or /user if already authenticated
/register → redirect /user if already authenticated
/         → redirect /login
```

---

## Folder Structure

```
free-ticket-frontend/
├── app/
│   ├── layout.tsx                  # Root layout — sets metadata
│   ├── page.tsx                    # Redirect → /login
│   ├── (auth)/
│   │   ├── layout.tsx              # Centered card layout
│   │   ├── login/
│   │   │   └── page.tsx
│   │   └── register/
│   │       └── page.tsx
│   ├── admin/
│   │   ├── layout.tsx              # Sidebar layout
│   │   ├── page.tsx                # Redirect → /admin/concerts
│   │   ├── concerts/
│   │   │   └── page.tsx            # Overview + Create tabs
│   │   └── history/
│   │       └── page.tsx            # All reservations table
│   └── user/
│       ├── layout.tsx              # Sidebar layout
│       └── page.tsx                # Concert list
├── components/
│   ├── ui/
│   │   ├── Toast.tsx
│   │   └── Modal.tsx
│   ├── admin/
│   │   ├── StatsCard.tsx
│   │   ├── ConcertCard.tsx
│   │   ├── ConcertForm.tsx
│   │   └── HistoryTable.tsx
│   └── user/
│       └── ConcertCard.tsx
├── context/
│   └── AuthContext.tsx
├── lib/
│   ├── axios.ts
│   ├── auth.ts
│   └── types.ts
├── middleware.ts
└── .env.local
```

---

## Pages

### `/login`

Two-step login:

**Step 1 — Credentials**
```
┌──────────────────────────────────┐
│         Free Ticket              │
│                                  │
│  Email    [____________________] │
│  Password [____________________] │
│                                  │
│            [ Login ]             │
│                                  │
│  Don't have an account? Register │
└──────────────────────────────────┘
```

**Step 2 — Admin Key** (only shown when JWT role === 'admin')
```
┌──────────────────────────────────┐
│  Welcome, Admin                  │
│                                  │
│  Admin Key [___________________] │
│                                  │
│           [ Continue ]           │
└──────────────────────────────────┘
```

- Validate admin key client-side by calling GET /admin/reservations?limit=1
- If 401 → show error "Invalid admin key"

### `/register`

```
┌──────────────────────────────────┐
│         Free Ticket              │
│                                  │
│  Name     [____________________] │
│  Email    [____________________] │
│  Password [____________________] │
│  (min 8 characters)              │
│                                  │
│           [ Register ]           │
│                                  │
│  Already have an account? Login  │
└──────────────────────────────────┘
```

- POST /auth/register → role always 'user' → redirect /user

### Admin Sidebar

```
┌────────────────┐
│ Admin          │
│                │
│ 🏠 Home        │  → /admin/concerts
│ 📋 History     │  → /admin/history
│                │
│                │
│ ↪ Logout       │
└────────────────┘
```

### `/admin/concerts`

#### Stats Header (top of page, 3 colored cards)

| Card | Color | Value | Source |
|---|---|---|---|
| Total of seats | Blue | sum of all concert `totalSeats` | GET /concerts (JWT) |
| Reserve | Green | count of `status=active` | GET /admin/reservations (adminKey) |
| Cancel | Red | count of `status=cancelled` | GET /admin/reservations (adminKey) |

> Fetch all reservations (high limit) to compute totals, or add a pagination total shortcut

#### Tab: Overview

List of concert cards:
```
┌──────────────────────────────────────────────┐
│ Concert Name 1                               │
│                                              │
│ Lorem ipsum dolor sit amet consectetur...   │
│                                              │
│ 🧑 500                        [🗑 Delete]   │
└──────────────────────────────────────────────┘
```

- Concert name: blue, clickable heading
- Seat count: icon + `totalSeats`
- **Delete** button → opens Modal

#### Confirm Delete Modal

```
┌─────────────────────────────────┐
│                             [x] │
│                                 │
│  Are you sure to delete         │
│  "Concert Name 2"?              │
│                                 │
│  [ Cancel ]  [ Yes, Delete ]    │
└─────────────────────────────────┘
```

On confirm:
- DELETE /admin/concerts/:id
- Toast: "Delete successfully"
- Re-fetch concert list

#### Tab: Create

```
┌───────────────────────────────────────────┐
│ Create                                    │
│                                           │
│  Concert Name         Total of seat       │
│  [__________________] [__________] 🧑     │
│                                           │
│  Description                              │
│  [_______________________________________] │
│  [_______________________________________] │
│                                           │
│                           [ 💾 Save ]     │
└───────────────────────────────────────────┘
```

On submit:
- POST /admin/concerts `{ name, description, totalSeats }`
- Toast: "Create successfully"
- Switch to Overview tab + re-fetch

### `/admin/history`

Table of all reservations:

| Column | Source |
|---|---|
| Date time | `reservation.reservedAt` (formatted: DD/MM/YYYY HH:mm:ss) |
| Username | `reservation.user.name` |
| Concert name | `reservation.concert.name` |
| Action | `reservation.status` → "Reserve" (active) / "Cancel" (cancelled) |

- GET /admin/reservations with pagination
- Default page size: 20

### `/user`

User sidebar: **User** logo + Logout

Concert list — GET /concerts + GET /reservations (to determine button state):

```
┌──────────────────────────────────────────────┐
│ Concert Name                                 │
│                                              │
│ Lorem ipsum dolor sit amet consectetur...   │
│                                              │
│ 🧑 500                        [ Cancel ]    │  ← user has reservation
└──────────────────────────────────────────────┘

┌──────────────────────────────────────────────┐
│ Concert Name                                 │
│                                              │
│ Lorem ipsum dolor sit amet consectetur...   │
│                                              │
│ 🧑 2,000                      [ Reserve ]   │  ← no reservation
└──────────────────────────────────────────────┘
```

**Button logic:**
```
activeReservations = GET /reservations (all pages or large limit)
reservationMap = Map<concertId, reservationId>

for each concert:
  if reservationMap.has(concert.id) → show red "Cancel" button
  else → show blue "Reserve" button
```

**Reserve:**
- POST /reservations `{ concertId }` → update reservationMap → button → Cancel
- Toast: "Reserved successfully"

**Cancel:**
- DELETE /reservations/:id → remove from reservationMap → button → Reserve
- Toast: "Cancelled successfully"

---

## Components

### `<Toast />`

```typescript
// Props
{ message: string; type: 'success' | 'error'; onClose: () => void }
```

- Position: top-right, fixed
- Auto-dismiss: 3 seconds
- Success: green background with checkmark icon
- Error: red background with x icon

### `<Modal />`

```typescript
// Props
{ isOpen: boolean; title: string; onConfirm: () => void; onCancel: () => void; loading?: boolean }
```

### `<StatsCard />`

```typescript
// Props
{ title: string; value: number; icon: ReactNode; color: 'blue' | 'green' | 'red' }
```

### `<ConcertCard />` (admin)

```typescript
// Props
{ concert: Concert; onDelete: (id: string, name: string) => void }
```

### `<ConcertCard />` (user)

```typescript
// Props
{
  concert: Concert;
  reservationId: string | null;
  onReserve: (concertId: string) => void;
  onCancel: (reservationId: string) => void;
  loading: boolean;
}
```

### `<ConcertForm />`

```typescript
// Props
{ onSuccess: () => void }
```

### `<HistoryTable />`

```typescript
// Props
{ reservations: Reservation[]; total: number; page: number; onPageChange: (p: number) => void }
```

---

## Error Handling

| HTTP Status | Meaning | Frontend Action |
|---|---|---|
| 401 | Unauthorized | Clear auth → redirect /login |
| 403 | Forbidden | Toast error message |
| 404 | Not found | Toast "Not found" |
| 409 | Conflict (already reserved / already cancelled) | Toast error from API message |
| 422 | Concert fully booked | Toast "Concert is fully booked" |
| 500 | Server error | Toast "Something went wrong" |

---

## Environment Variables

```
# .env.local
NEXT_PUBLIC_API_URL=http://localhost:3000/api/v1
NEXT_PUBLIC_ADMIN_KEY=<admin-api-key-from-backend-.env>
```

> `NEXT_PUBLIC_ADMIN_KEY` is used for the initial key validation step. The key the user enters is validated against the backend, not against this env var.
