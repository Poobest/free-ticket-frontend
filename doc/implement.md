# Free Ticket Frontend — Implementation Plan

## Prerequisites

- Backend running at `http://localhost:3000`
- Node.js 20+
- npm

---

## Step 0 — Setup

### 0.1 Install dependencies

```bash
npm install axios
```

### 0.2 Create `.env.local`

```
NEXT_PUBLIC_API_URL=http://localhost:3000/api/v1
```

### 0.3 Enable CORS on backend (if not done)

In `free-ticket/src/main.ts` add before `app.listen(...)`:

```typescript
app.enableCors({ origin: 'http://localhost:3001', credentials: true });
```

Run frontend on port 3001:
```bash
npm run dev -- -p 3001
```

---

## Step 1 — Foundation (lib + middleware)

Order matters: these files are imported by everything else.

### 1.1 `lib/types.ts`

Define all TypeScript interfaces:
- `Concert` — id, name, description, totalSeats, reservedSeats, createdAt, updatedAt, deletedAt
- `User` — id, name, email, role
- `Reservation` — id, userId, concertId, status, reservedAt, cancelledAt, concert?, user?
- `PaginatedResponse<T>` — data, total, page, limit
- `JwtPayload` — sub, email, role, iat, exp

### 1.2 `lib/auth.ts`

Cookie + localStorage helpers:

| Function | Purpose |
|---|---|
| `setCookie(name, value, days?)` | Write cookie with expiry |
| `deleteCookie(name)` | Expire cookie immediately |
| `decodeJwt(token)` | Base64-decode JWT payload → JwtPayload |
| `setUserAuth(token)` | Store accessToken + role=user in both cookie and localStorage |
| `setAdminAuth(token, adminKey)` | Store accessToken + adminKey + role=admin |
| `clearAuth()` | Delete all auth keys from cookie and localStorage |
| `getRole()` | Read role from localStorage |
| `getToken()` | Read accessToken from localStorage |
| `getAdminKey()` | Read adminKey from localStorage |

> Cookies are needed for `middleware.ts` (Edge runtime has no localStorage).

### 1.3 `lib/axios.ts`

Create axios instance with two interceptors:

**Request interceptor** — inject headers:
```
if accessToken exists → Authorization: Bearer <token>
if adminKey exists AND url starts with /admin → x-admin-key: <key>
```

**Response interceptor** — handle 401:
```
clearAuth() → window.location.href = '/login'
```

Export: `export default api`

### 1.4 `middleware.ts` (root of project)

Protect routes by reading cookies:

| Route | Condition | On fail |
|---|---|---|
| `/` | always | redirect `/login` |
| `/login`, `/register` | role cookie exists | redirect `/admin/concerts` or `/user` |
| `/admin/*` | role=admin AND adminKey cookie | redirect `/login` |
| `/user/*` | accessToken cookie exists | redirect `/login` |

```typescript
// matcher config
export const config = {
  matcher: ['/', '/login', '/register', '/admin/:path*', '/user/:path*'],
};
```

---

## Step 2 — Validation Layer

Handle validation at two levels: **client-side** (before API call) and **server-side** (from API error response).

### 2.1 Server-side Validation — NestJS Error Format

NestJS `ValidationPipe` returns errors in this shape:

```json
// Single message (400/401/409/422)
{ "statusCode": 400, "message": "name should not be empty", "error": "Bad Request" }

// Multiple field errors (class-validator)
{
  "statusCode": 400,
  "message": ["name should not be empty", "totalSeats must be a positive integer"],
  "error": "Bad Request"
}
```

### 2.2 `lib/parseError.ts` — Centralised Error Parser

Extract a display-ready string from any axios error:

```typescript
import { AxiosError } from 'axios';

export function parseApiError(error: unknown): string {
  if (error instanceof AxiosError) {
    const data = error.response?.data;
    if (!data) return 'Network error. Please try again.';

    // class-validator array
    if (Array.isArray(data.message)) return data.message.join(', ');

    // single string message
    if (typeof data.message === 'string') return data.message;
  }
  return 'Something went wrong.';
}
```

Import and call `parseApiError(err)` inside every `catch` block instead of hardcoding messages.

### 2.3 Client-side Validation Rules

Validate **before** calling the API. Display errors inline under the field (not as toast).

| Form | Field | Rule |
|---|---|---|
| Register | name | Required, min 1 char |
| Register | email | Valid email format |
| Register | password | Min 8 characters |
| Login | email | Required, valid email format |
| Login | password | Required |
| Login (admin key) | adminKey | Required, non-empty |
| Create Concert | name | Required, min 1 char |
| Create Concert | totalSeats | Required, integer, min 1 |

### 2.4 Inline Field Error Pattern

Use a `fieldErrors` state object in each form:

```typescript
const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

// Validation function returns error map
function validate(): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!name.trim()) errors.name = 'Concert name is required';
  if (!totalSeats || Number(totalSeats) < 1) errors.totalSeats = 'Must be at least 1';
  return errors;
}

// On submit
const errors = validate();
if (Object.keys(errors).length > 0) {
  setFieldErrors(errors);
  return;          // ← stop here, no API call
}
```

Render error under each input:
```tsx
<input className={fieldErrors.name ? 'border-red-500' : 'border-gray-300'} ... />
{fieldErrors.name && <p className="text-red-500 text-sm mt-1">{fieldErrors.name}</p>}
```

### 2.5 Server Error Display Rules

| Scenario | Where to show |
|---|---|
| 400 Bad Request (validation) | Inline under the relevant field if field name is identifiable, otherwise as error Toast |
| 401 Unauthorized | Toast "Invalid credentials" (login) / auto-redirect (other pages) |
| 409 Conflict | Toast — e.g. "You already have an active reservation" |
| 422 Unprocessable | Toast — e.g. "No seats available for this concert" |
| 500 Server Error | Toast "Something went wrong. Please try again." |
| Network Error | Toast "Network error. Please try again." |

### 2.6 Apply to All Forms

| File | Client validation | Server error display |
|---|---|---|
| `login/page.tsx` | email format, password required | Toast (401) |
| `register/page.tsx` | name, email, password min 8 | Inline (400), Toast (409) |
| `ConcertForm.tsx` | name required, totalSeats ≥ 1 | Inline (400), Toast (others) |
| `user/page.tsx` (reserve) | none (no user input) | Toast (409, 422) |

---

## Step 3 — Shared UI Components

Build these before pages since pages import them.

### 3.1 `components/ui/Toast.tsx`

**'use client'**

Props: `{ message: string; type: 'success' | 'error'; onClose: () => void }`

- Fixed position top-right
- Auto-dismiss with `useEffect` + `setTimeout(onClose, 3000)`
- Green bg for success, red bg for error
- X button to dismiss manually

Usage pattern — create a `useToast` hook or pass state from parent page.

### 3.2 `components/ui/Modal.tsx`

**'use client'**

Props: `{ isOpen: boolean; title: string; message: string; onConfirm: () => void; onCancel: () => void; loading?: boolean }`

- Dark overlay backdrop (`fixed inset-0 bg-black/50`)
- White card centered (`fixed inset-0 flex items-center justify-center`)
- X button top-right to cancel
- Two buttons: Cancel (gray) + Yes, Delete (red)
- `loading` prop disables buttons and shows spinner

---

## Step 4 — Layouts

### 4.1 `app/layout.tsx` (root)

- Keep Geist font
- Update metadata title: "Free Ticket"
- No providers needed here (auth state is localStorage-based)

### 4.2 `app/(auth)/layout.tsx`

**Server Component**

Centered full-screen layout:
```
min-h-screen bg-gray-100 flex items-center justify-center
```
Card: `bg-white rounded-lg shadow p-8 w-full max-w-sm`

### 4.3 `app/admin/layout.tsx`

**'use client'**

Two-column layout: fixed sidebar (w-48) + main content area.

Sidebar content:
- Logo: bold "Admin" text
- Nav links: Home (`/admin/concerts`), History (`/admin/history`)
  - Highlight active link using `usePathname()`
- Bottom: Logout button → `clearAuth()` + `router.push('/login')`

### 4.4 `app/user/layout.tsx`

**'use client'**

Same two-column structure as admin layout.

Sidebar content:
- Logo: bold "User" text
- Bottom: Logout button → `clearAuth()` + `router.push('/login')`

---

## Step 5 — Auth Pages

### 5.1 `app/(auth)/login/page.tsx`

**'use client'**

Two-step state machine:

```
step: 'credentials' | 'adminKey'
```

**Step 'credentials':**
- Form: email (type=email), password (type=password)
- Submit → POST `/auth/login`
- On success: `decodeJwt(token)` → read `role`
  - role === 'user' → `setUserAuth(token)` → `router.push('/user')`
  - role === 'admin' → store token in local state → set step to 'adminKey'
- On error → show error toast

**Step 'adminKey':**
- Show "Welcome, Admin" heading
- Input for admin key
- Submit → set adminKey in axios header temporarily → call GET `/admin/reservations?page=1&limit=1`
  - 200 → `setAdminAuth(token, adminKey)` → `router.push('/admin/concerts')`
  - 401 → show error "Invalid admin key"

Link at bottom: "Don't have an account? Register" → `/register`

### 5.2 `app/(auth)/register/page.tsx`

**'use client'**

Form: name, email, password (min 8 chars — client-side validation)

Submit → POST `/auth/register`
- On success: `setUserAuth(token)` → `router.push('/user')`
- On error: show toast with API error message

Link: "Already have an account? Login" → `/login`

---

## Step 6 — Admin Components

### 6.1 `components/admin/StatsCard.tsx`

**Server Component** (pure display, no interactivity)

Props: `{ title: string; value: number; icon: ReactNode; color: 'blue' | 'green' | 'red' }`

Color map:
```
blue  → bg-blue-600
green → bg-green-600
red   → bg-red-500
```

Card layout:
```
┌─────────────────────┐
│  [icon]   title     │  ← white text, small
│                     │
│        value        │  ← white text, 2xl bold, centered
└─────────────────────┘
```

### 6.2 `components/admin/ConcertCard.tsx`

**'use client'**

Props: `{ concert: Concert; onDelete: (id: string, name: string) => void }`

Layout matching screenshot:
- Name: blue heading (`text-blue-600 font-semibold text-lg`)
- Description: gray body text, multi-line
- Footer row: person icon + `totalSeats` number (left), Delete button (right, red)
- Card: white bg, border, rounded, padding, full-width

### 6.3 `components/admin/ConcertForm.tsx`

**'use client'**

Props: `{ onSuccess: () => void }`

State: `{ name: '', totalSeats: '', description: '' }`

Layout (two columns for name + seats, full-width for description):
```
Concert Name [______] | Total of seat [______] 🧑
Description [________________________________]
                                      [ 💾 Save ]
```

On submit:
- Validate: name required, totalSeats > 0
- POST `/admin/concerts` `{ name, description, totalSeats: Number(totalSeats) }`
- On success: reset form + `onSuccess()`

### 6.4 `components/admin/HistoryTable.tsx`

**'use client'**

Props: `{ reservations: Reservation[]; total: number; page: number; onPageChange: (p: number) => void }`

Table columns: Date time | Username | Concert name | Action

- Date format: `new Date(reservedAt).toLocaleString('th-TH')` or manual format
- Action: status === 'active' → "Reserve" | status === 'cancelled' → "Cancel"
- Simple pagination: Previous / Next buttons + "Page X of Y"

---

## Step 7 — User Components

### 7.1 `components/user/ConcertCard.tsx`

**'use client'**

Props:
```typescript
{
  concert: Concert;
  reservationId: string | null;
  onReserve: (concertId: string) => void;
  onCancel: (reservationId: string) => void;
  loading: boolean;
}
```

Layout same as admin ConcertCard but button changes:
- `reservationId !== null` → red **Cancel** button
- `reservationId === null` → blue **Reserve** button
- `loading` → disable button + spinner

---

## Step 8 — Admin Pages

### 8.1 `app/admin/page.tsx`

Simple redirect:
```typescript
import { redirect } from 'next/navigation';
export default function AdminPage() {
  redirect('/admin/concerts');
}
```

### 8.2 `app/admin/concerts/page.tsx`

**'use client'**

State:
```typescript
concerts: Concert[]
activeCount: number
cancelledCount: number
tab: 'overview' | 'create'
deleteTarget: { id: string; name: string } | null
toast: { message: string; type: 'success' | 'error' } | null
loading: boolean
```

On mount (`useEffect`):
1. `GET /concerts?page=1&limit=100` → store concerts, compute totalSeats
2. `GET /admin/reservations?page=1&limit=1000` → count active + cancelled

**Stats Header:**
```tsx
<StatsCard title="Total of seats" value={totalSeats} color="blue" />
<StatsCard title="Reserve" value={activeCount} color="green" />
<StatsCard title="Cancel" value={cancelledCount} color="red" />
```

**Tabs:**
```tsx
<button onClick={() => setTab('overview')}>Overview</button>
<button onClick={() => setTab('create')}>Create</button>
```
Active tab: blue underline border

**Overview tab:**
```tsx
{concerts.map(c => (
  <ConcertCard key={c.id} concert={c} onDelete={(id, name) => setDeleteTarget({ id, name })} />
))}
```

**Create tab:**
```tsx
<ConcertForm onSuccess={() => { setTab('overview'); fetchData(); }} />
```

**Delete Modal:**
```tsx
<Modal
  isOpen={deleteTarget !== null}
  message={`Are you sure to delete "${deleteTarget?.name}"?`}
  onConfirm={handleDelete}
  onCancel={() => setDeleteTarget(null)}
/>
```

`handleDelete`:
- DELETE `/admin/concerts/:id`
- Close modal + show toast "Delete successfully"
- Re-fetch concert list

### 8.3 `app/admin/history/page.tsx`

**'use client'**

State: `reservations`, `total`, `page` (default 1), `loading`

On mount + on page change:
```
GET /admin/reservations?page={page}&limit=20
```

Render: `<HistoryTable ... onPageChange={setPage} />`

---

## Step 9 — User Page

### 9.1 `app/user/page.tsx`

**'use client'**

State:
```typescript
concerts: Concert[]
reservationMap: Map<string, string>   // concertId → reservationId
loadingId: string | null              // concertId currently being processed
toast: { message: string; type: 'success' | 'error' } | null
```

On mount — fetch in parallel:
```typescript
const [concertRes, reservationRes] = await Promise.all([
  api.get('/concerts?page=1&limit=100'),
  api.get('/reservations?page=1&limit=100'),
]);
```

Build `reservationMap`:
```typescript
reservationRes.data.data
  .filter(r => r.status === 'active')
  .forEach(r => reservationMap.set(r.concertId, r.id));
```

**handleReserve(concertId):**
```
setLoadingId(concertId)
POST /reservations { concertId }
→ reservationMap.set(concertId, reservation.id)
→ toast "Reserved successfully"
setLoadingId(null)
```

**handleCancel(concertId):**
```
setLoadingId(concertId)
reservationId = reservationMap.get(concertId)
DELETE /reservations/:reservationId
→ reservationMap.delete(concertId)
→ toast "Cancelled successfully"
setLoadingId(null)
```

Render:
```tsx
{concerts.map(c => (
  <ConcertCard
    key={c.id}
    concert={c}
    reservationId={reservationMap.get(c.id) ?? null}
    onReserve={handleReserve}
    onCancel={handleCancel}
    loading={loadingId === c.id}
  />
))}
```

---

## Step 10 — Root Page

### 10.1 `app/page.tsx`

```typescript
import { redirect } from 'next/navigation';
export default function RootPage() {
  redirect('/login');
}
```

---

## Implementation Order Summary

```
Step 0   Setup (install axios, .env.local, CORS)
Step 1   lib/types.ts → lib/auth.ts → lib/axios.ts → middleware.ts  ✅
Step 2   lib/parseError.ts  (validation layer — used by all forms)   ✅
Step 3   Toast.tsx → Modal.tsx                                        ✅
Step 4   app/layout.tsx → (auth)/layout.tsx → admin/layout.tsx → user/layout.tsx  ✅
Step 5   login/page.tsx → register/page.tsx                          ✅
Step 6   StatsCard → ConcertCard (admin) → ConcertForm → HistoryTable  ✅
Step 7   ConcertCard (user)                                           ✅
Step 8   admin/page.tsx → admin/concerts/page.tsx → admin/history/page.tsx  ✅
Step 9   user/page.tsx                                                ✅
Step 10  app/page.tsx                                                ✅
```

---

## Testing Checklist

### Auth
- [ ] Register new user → redirect to /user
- [ ] Login as user → redirect to /user
- [ ] Login as admin (email+password) → show admin key step
- [ ] Enter wrong admin key → show error
- [ ] Enter correct admin key → redirect to /admin/concerts
- [ ] Logout from admin → redirect to /login
- [ ] Logout from user → redirect to /login
- [ ] Access /admin/* without auth → redirect to /login
- [ ] Access /user/* without auth → redirect to /login

### Validation — Client-side
- [ ] Register: submit empty form → inline errors on all fields (no API call)
- [ ] Register: invalid email format → inline error under email field
- [ ] Register: password < 8 chars → inline error under password field
- [ ] Login: submit empty form → inline errors (no API call)
- [ ] Admin key step: submit empty key → inline error (no API call)
- [ ] Create Concert: submit empty form → inline errors on name and totalSeats (no API call)
- [ ] Create Concert: totalSeats = 0 → inline error (no API call)

### Validation — Server-side errors displayed to user
- [ ] Login with wrong password → toast "Invalid credentials"
- [ ] Register with duplicate email → toast "Email already registered"
- [ ] Reserve already-reserved concert → toast "You already have an active reservation"
- [ ] Reserve fully booked concert → toast "No seats available for this concert"
- [ ] Enter wrong admin key → error shown inline on admin key field
- [ ] Network error → toast "Network error. Please try again."

### Admin Concerts
- [ ] Stats cards show correct total seats, reserve count, cancel count
- [ ] Concert list renders with name, description, seats, Delete button
- [ ] Click Delete → confirm modal appears with correct concert name
- [ ] Confirm delete → concert removed from list + success toast
- [ ] Cancel modal → modal closes, no change
- [ ] Create tab: fill form → Save → success toast → switch to Overview → new concert appears
- [ ] Create with empty name → inline validation error (no API call)

### Admin History
- [ ] Table shows all reservations with correct columns
- [ ] Date formatted correctly
- [ ] Action column shows "Reserve" for active, "Cancel" for cancelled

### User
- [ ] Concert list shows all concerts
- [ ] Concert with active reservation shows red Cancel button
- [ ] Concert without reservation shows blue Reserve button
- [ ] Click Reserve → button changes to Cancel → toast success
- [ ] Click Cancel → button changes to Reserve → toast success
- [ ] Clicking Reserve on fully booked concert → error toast "No seats available"
- [ ] Clicking Reserve on already-reserved concert → error toast

---

## Notes

- All pages that use `localStorage` must be `'use client'` — cannot be Server Components
- `middleware.ts` uses `request.cookies` (Edge-compatible) — NOT `localStorage`
- Admin requires BOTH `accessToken` (for GET /concerts) and `adminKey` (for /admin/* endpoints)
- Pagination: use `limit=100` for simple cases; add proper pagination UI only for admin history
- Error messages from API are in `error.response.data.message` (NestJS format)
- Use `parseApiError(err)` from `lib/parseError.ts` in every catch block — never hardcode error strings
- Client validation fires **before** the API call — if `fieldErrors` is non-empty, return early
- Clear `fieldErrors` when the user starts typing again (`onChange` → `setFieldErrors(prev => ({ ...prev, [field]: '' }))`)
