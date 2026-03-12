# Frontend Tutorial: Free Ticket — สอนจาก 0 ถึง Production

> **สำหรับ:** นักพัฒนา Backend (NestJS/Node.js) ที่ยังไม่เคยทำ Frontend
> **เป้าหมาย:** เข้าใจ Next.js + React + TypeScript จนสร้างโปรเจกต์นี้ได้จริง
> **สิ่งที่จะได้:** วิธีคิด, ทำไมถึงทำแบบนี้, มีทางเลือกอะไรบ้าง

---

## สารบัญ

1. [Mental Model — Frontend คิดต่างจาก Backend อย่างไร](#1-mental-model)
2. [Project Setup](#2-project-setup)
3. [Next.js App Router — โครงสร้างโฟลเดอร์คือ Route](#3-nextjs-app-router)
4. [React Basics — Component, State, Effect](#4-react-basics)
5. [TypeScript สำหรับ Frontend](#5-typescript)
6. [Tailwind CSS — Styling ด้วย Utility Class](#6-tailwind-css)
7. [การจัดการ Auth — JWT, Cookie, localStorage](#7-auth)
8. [Axios — HTTP Client พร้อม Interceptor](#8-axios)
9. [Form Validation — Client Side และ Server Side](#9-form-validation)
10. [Middleware — Route Protection](#10-middleware)
11. [Reusable Components](#11-reusable-components)
12. [Pagination](#12-pagination)
13. [สรุปโครงสร้างโปรเจกต์](#13-สรุป)

---

## 1. Mental Model

### Backend vs Frontend คิดต่างกันอย่างไร

| Backend (NestJS)                   | Frontend (Next.js)                     |
|------------------------------------|----------------------------------------|
| Request → Process → Response       | State เปลี่ยน → UI re-render           |
| Stateless (each request แยกกัน)    | Stateful (UI จำค่าไว้ตลอด session)    |
| Controller handle route            | Component = UI + Logic รวมกัน         |
| Module/Service/Repository          | Page/Component/Hook                    |
| Validation ที่ DTO                  | Validation ที่ฟอร์มก่อน ส่ง API        |
| Error → throw Exception            | Error → แสดงใน UI (toast, text)       |

### ภาพรวมโปรเจกต์นี้

```
Browser
  │
  ├─ Next.js App Router (routing + SSR)
  │    ├─ middleware.ts (ตรวจสิทธิ์ก่อนเข้าหน้า)
  │    ├─ app/(auth)/login    → หน้า Login
  │    ├─ app/admin/*         → หน้า Admin
  │    └─ app/user/*          → หน้า User
  │
  ├─ React Components (UI)
  │    ├─ components/ui/      → Toast, Modal (ใช้ทุกที่)
  │    ├─ components/admin/   → StatsCard, ConcertCard, ConcertForm, HistoryTable
  │    └─ components/user/    → ConcertCard
  │
  └─ Lib (utilities)
       ├─ lib/axios.ts        → HTTP client + interceptors
       ├─ lib/auth.ts         → JWT decode, cookie, localStorage
       ├─ lib/types.ts        → TypeScript interfaces
       └─ lib/parseError.ts   → แปลง error จาก API
```

---

## 2. Project Setup

### สร้างโปรเจกต์

```bash
npx create-next-app@latest free-ticket-frontend \
  --typescript \
  --tailwind \
  --app \
  --no-src-dir \
  --import-alias "@/*"

cd free-ticket-frontend
npm install axios
```

**ทำไมต้องเลือกแบบนี้:**
- `--typescript` — type safety เหมือน NestJS, ช่วยจับ bug ก่อน runtime
- `--tailwind` — styling ด้วย class แทน CSS file แยก
- `--app` — ใช้ App Router (วิธีใหม่ของ Next.js 13+)
- `--no-src-dir` — ไม่มีโฟลเดอร์ `src/` เพิ่มความเรียบง่าย

### ตั้งค่า Environment Variable

สร้างไฟล์ `.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:3000
```

**ทำไมขึ้นต้นด้วย `NEXT_PUBLIC_`:**
Next.js expose env ให้ browser เฉพาะตัวที่ขึ้นต้นด้วย `NEXT_PUBLIC_` เท่านั้น
ตัวที่ไม่มี prefix จะถูกใช้ได้แค่ฝั่ง Server (SSR, API Routes)

---

## 3. Next.js App Router

### โฟลเดอร์คือ Route — เหมือน NestJS Controller

```
app/
├─ layout.tsx          → Layout ครอบทุกหน้า (เหมือน Global Middleware)
├─ page.tsx            → Route: /
├─ (auth)/             → Route Group (วงเล็บ = ไม่นับใน URL)
│   ├─ layout.tsx      → Layout เฉพาะหน้า auth
│   ├─ login/
│   │   └─ page.tsx    → Route: /login
│   └─ register/
│       └─ page.tsx    → Route: /register
├─ admin/
│   ├─ layout.tsx      → Layout เฉพาะ admin
│   ├─ page.tsx        → Route: /admin
│   ├─ concerts/
│   │   └─ page.tsx    → Route: /admin/concerts
│   └─ history/
│       └─ page.tsx    → Route: /admin/history
└─ user/
    ├─ layout.tsx
    └─ page.tsx        → Route: /user
```

**เปรียบเทียบกับ NestJS:**
```
NestJS:   @Controller('admin') @Get('concerts')  → GET /admin/concerts
Next.js:  app/admin/concerts/page.tsx            → GET /admin/concerts
```

### ไฟล์พิเศษใน App Router

| ไฟล์           | หน้าที่                                           |
|---------------|---------------------------------------------------|
| `page.tsx`    | UI ของ route นั้น (เหมือน handler method)         |
| `layout.tsx`  | ครอบ children ทุกหน้าใน folder นั้น               |
| `loading.tsx` | แสดงระหว่าง page กำลัง load                       |
| `error.tsx`   | แสดงเมื่อ page throw error                         |
| `not-found.tsx` | แสดงเมื่อ 404                                   |

### Route Groups `(auth)`

วงเล็บรอบชื่อ folder หมายความว่า "จัดกลุ่ม แต่ไม่เอาชื่อเข้า URL"

```
app/(auth)/login/page.tsx  → URL: /login  (ไม่มี /auth ใน URL)
```

ประโยชน์: แยก layout ได้โดยไม่กระทบ URL เช่น `/login` และ `/register` ใช้ layout กล่องขาวตรงกลาง ส่วน `/admin` ใช้ layout sidebar

### Server vs Client Component

**สิ่งสำคัญที่สุดใน Next.js App Router:**

```tsx
// Server Component (default) — render บน server
// ✅ ดึง data ตรงๆ ได้, ✅ ลด JS ส่งให้ browser
// ❌ ใช้ useState, useEffect, onClick ไม่ได้
export default function Page() {
  return <h1>Hello</h1>
}

// Client Component — ใช้ 'use client' บนสุด
// ✅ ใช้ useState, useEffect, event handlers ได้
// ❌ ส่ง JS เพิ่มให้ browser
'use client';
export default function Page() {
  const [count, setCount] = useState(0);
  return <button onClick={() => setCount(c => c + 1)}>{count}</button>
}
```

**โปรเจกต์นี้ใช้ `'use client'` เกือบทุกหน้า** เพราะมี form, state, และ interaction เยอะ

---

## 4. React Basics

### Component คืออะไร

ใน NestJS คุณเขียน Service ที่ return data
ใน React คุณเขียน Component ที่ return **UI (JSX)**

```tsx
// JSX คือ HTML ที่เขียนใน TypeScript
// ต้องมี root element เดียว (หรือใช้ Fragment <>)
function StatsCard({ title, value }: { title: string; value: number }) {
  return (
    <div className="bg-white p-4 rounded-lg shadow">
      <p className="text-gray-500">{title}</p>
      <p className="text-2xl font-bold">{value.toLocaleString()}</p>
    </div>
  );
}
```

### useState — State คือข้อมูลที่เมื่อเปลี่ยนแล้ว UI update ตาม

```tsx
'use client';
import { useState } from 'react';

function LoginForm() {
  // [ค่าปัจจุบัน, function เปลี่ยนค่า] = useState(ค่าเริ่มต้น)
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  return (
    <input
      value={email}                          // bind ค่า
      onChange={(e) => setEmail(e.target.value)}  // เปลี่ยนค่าเมื่อพิมพ์
    />
  );
}
```

**Concept สำคัญ:** ห้าม mutate state โดยตรง ต้องเรียก setter เสมอ

```tsx
// ❌ ผิด
email = 'new@email.com';

// ✅ ถูก
setEmail('new@email.com');
```

### useEffect — ทำงานหลัง Component render

เหมือน `onModuleInit()` ใน NestJS แต่ทำงานหลัง UI แสดงผล

```tsx
useEffect(() => {
  // โค้ดที่ต้องการรัน
  fetchData();
}, [dependency]); // รันเมื่อ dependency เปลี่ยน
```

**กฎของ dependency array:**

```tsx
useEffect(() => { ... }, []);          // รันครั้งเดียวตอน mount (เหมือน constructor)
useEffect(() => { ... }, [page]);      // รันเมื่อ page เปลี่ยน
useEffect(() => { ... });              // รันทุกครั้งที่ render (ระวัง infinite loop)
```

**ตัวอย่างจากโปรเจกต์ — fetch data เมื่อ page เปลี่ยน:**

```tsx
const [page, setPage] = useState(1);
const [reservations, setReservations] = useState<Reservation[]>([]);

useEffect(() => {
  async function fetchData() {
    setLoading(true);
    try {
      const res = await api.get(`/admin/reservations?page=${page}&limit=20`);
      setReservations(res.data.data);
      setTotal(res.data.total);
    } catch (err) {
      setToast({ message: parseApiError(err), type: 'error' });
    } finally {
      setLoading(false);
    }
  }
  fetchData();
}, [page]); // ✅ fetch ใหม่ทุกครั้งที่ page เปลี่ยน
```

### Props — ส่งข้อมูลระหว่าง Component

เหมือนส่ง argument ให้ function:

```tsx
// Parent ส่ง props
<HistoryTable
  reservations={reservations}
  total={total}
  page={page}
  onPageChange={setPage}     // ส่ง function ไปด้วยได้ (callback)
/>

// Child รับ props
function HistoryTable({ reservations, total, page, onPageChange }: HistoryTableProps) {
  // ใช้ onPageChange เพื่อ update state ใน parent
  return <button onClick={() => onPageChange(page + 1)}>Next</button>;
}
```

---

## 5. TypeScript

### Interface สำหรับ Data

เหมือน DTO ใน NestJS แต่ใช้สำหรับ type-check เท่านั้น ไม่ validate runtime

```ts
// lib/types.ts
export interface Concert {
  id: string;
  name: string;
  description: string | null;
  totalSeats: number;
  reservedSeats: number;
  createdAt: string;
}

export interface Reservation {
  id: string;
  userId: string;
  concertId: string;
  status: 'active' | 'cancelled';   // Union type เหมือน enum
  reservedAt: string;
  concert?: Concert;                  // Optional field ใช้ ?
  user?: User;
}
```

### Generic Type

```ts
export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

// ใช้งาน
const res: PaginatedResponse<Concert> = await api.get('/concerts');
```

### Interface สำหรับ Component Props

```tsx
interface HistoryTableProps {
  reservations: Reservation[];
  total: number;
  page: number;
  onPageChange: (p: number) => void;   // type ของ function
}
```

---

## 6. Tailwind CSS

### วิธีคิด: Class แทน CSS File

แทนที่จะเขียน:
```css
.button {
  background: blue;
  color: white;
  padding: 8px 16px;
  border-radius: 6px;
}
```

ใน Tailwind เขียนตรงใน JSX:
```tsx
<button className="bg-blue-600 text-white px-4 py-2 rounded-md">
  Click
</button>
```

### Class ที่ใช้บ่อยในโปรเจกต์นี้

| Class                      | CSS เทียบเท่า                         |
|----------------------------|---------------------------------------|
| `flex items-center gap-4`  | flexbox + align-items + gap           |
| `w-full`                   | width: 100%                           |
| `px-3 py-2`                | padding-left/right: 12px, top/bottom: 8px |
| `rounded-md`               | border-radius: 6px                    |
| `text-sm text-gray-600`    | font-size: 14px, color: #4b5563       |
| `border border-gray-300`   | border: 1px solid #d1d5db             |
| `hover:bg-gray-50`         | background on hover                   |
| `disabled:opacity-40`      | opacity when disabled                 |
| `focus:ring-2 focus:ring-blue-500` | outline on focus              |

### Conditional Class

เมื่อ class ขึ้นกับ state ใช้ template literal:

```tsx
className={`border px-3 py-2 ${
  fieldErrors.email ? 'border-red-500' : 'border-gray-300'
}`}
```

---

## 7. Auth

### ภาพรวม Flow

```
Login → ได้ JWT token → เก็บใน localStorage + cookie
                                │
                    ┌───────────┴────────────┐
                    ↓                        ↓
              localStorage             cookie
          (อ่านใน browser)      (อ่านใน middleware/server)
```

**ทำไมต้องเก็บสองที่:**
- **localStorage** — อ่านได้เร็วใน client component (เรียก `getToken()`)
- **cookie** — middleware ของ Next.js อ่านได้ (localStorage อ่านไม่ได้ฝั่ง server)

### ทำไมถึงไม่ใช้ Context หรือ Redux

โปรเจกต์นี้ใช้ localStorage โดยตรงแทน global state เพราะ:
1. ข้อมูล auth ไม่ค่อยเปลี่ยนระหว่าง session
2. ไม่มี Component หลายตัวที่ต้อง subscribe การเปลี่ยนแปลงพร้อมกัน
3. Simple กว่า — ไม่ต้องตั้ง Context Provider

### JWT Decode ฝั่ง Client

```ts
// lib/auth.ts
export function decodeJwt(token: string): JwtPayload | null {
  try {
    // JWT มี 3 ส่วนคั่นด้วย .
    // header.payload.signature
    const base64 = token.split('.')[1];
    // browser ใช้ atob() แปลง base64
    return JSON.parse(atob(base64));
  } catch {
    return null;
  }
}
```

**ทำไมไม่ verify signature:** signature verify ต้องมี secret key ซึ่งอยู่แค่ฝั่ง server เท่านั้น frontend decode เพื่ออ่าน `role` และ `exp` เท่านั้น server จะ verify จริงอยู่แล้ว

### ตรวจสอบ Role หลัง Login

```ts
// หลัง login สำเร็จ
const payload = decodeJwt(accessToken);
if (payload?.role === 'admin') {
  // admin ต้องผ่านด่านที่ 2: ใส่ admin key
  setPendingToken(accessToken);
  setStep('admin-key');
} else {
  // user ธรรมดา login สำเร็จเลย
  setUserAuth(accessToken);
  router.push('/user');
}
```

---

## 8. Axios

### สร้าง Axios Instance พร้อม Base URL

```ts
// lib/axios.ts
import axios from 'axios';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
});
```

เหมือนการ inject `HttpModule` ใน NestJS แต่ config ครั้งเดียวใช้ทุกที่

### Request Interceptor — เพิ่ม Header อัตโนมัติ

แทนที่จะเขียน header ทุก request:
```ts
// ❌ ต้องเขียนซ้ำทุกครั้ง
api.get('/admin/concerts', {
  headers: {
    Authorization: `Bearer ${token}`,
    'x-admin-key': adminKey,
  }
});
```

ใช้ interceptor แทน:
```ts
// ✅ ทำครั้งเดียว ทุก request ได้ header อัตโนมัติ
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  // เพิ่ม admin key เฉพาะ route /admin/*
  if (config.url?.startsWith('/admin')) {
    const adminKey = getAdminKey();
    if (adminKey) config.headers['x-admin-key'] = adminKey;
  }

  return config;
});
```

**เหมือน Guard หรือ Middleware ใน NestJS แต่ทำงานฝั่ง client**

### Response Interceptor — Handle 401 อัตโนมัติ

```ts
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // token หมดอายุหรือ invalid → logout
      clearAuth();
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);
```

แทนที่จะ handle 401 ทุก API call ทำครั้งเดียวใน interceptor

---

## 9. Form Validation

### ภาพรวม: มีสองชั้น

```
User พิมพ์ข้อมูล
      │
      ▼
┌─────────────────────────────────────────┐
│  Client-side Validation                  │
│  (ทำก่อน ส่ง API)                        │
│  • ตรวจสอบ required fields              │
│  • ตรวจรูปแบบ (email regex)             │
│  • ตรวจความยาว (password min 8)         │
│  ✅ เร็ว — ไม่ต้องรอ server              │
│  ❌ ข้ามได้ (เปิด DevTools แก้ request) │
└─────────────────────────────────────────┘
      │ ถ้าผ่าน
      ▼
┌─────────────────────────────────────────┐
│  API Call → NestJS Backend              │
└─────────────────────────────────────────┘
      │
      ▼
┌─────────────────────────────────────────┐
│  Server-side Validation                  │
│  (NestJS DTO + class-validator)          │
│  • ตรวจซ้ำทุกอย่าง                      │
│  • ตรวจสิ่งที่ client ทำไม่ได้         │
│    (email ซ้ำใน DB, concert เต็มหรือยัง) │
│  ✅ ปลอดภัย — ข้ามไม่ได้               │
└─────────────────────────────────────────┘
      │
      ▼
แสดง error ใน UI (ถ้ามี)
```

**หลักการ: Client validation เพื่อ UX ที่ดี, Server validation เพื่อ Security**

---

### 9.1 Client-side Validation

#### วิธีที่ 1: Validate ใน onSubmit (วิธีที่โปรเจกต์นี้ใช้)

```tsx
'use client';
import { useState } from 'react';

export default function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // เก็บ error แยกเป็น field
  const [fieldErrors, setFieldErrors] = useState({
    name: '',
    email: '',
    password: '',
  });

  function validate(): boolean {
    const errors = { name: '', email: '', password: '' };
    let isValid = true;

    if (!name.trim()) {
      errors.name = 'Name is required';
      isValid = false;
    }

    // ตรวจรูปแบบ email ด้วย regex
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.trim()) {
      errors.email = 'Email is required';
      isValid = false;
    } else if (!emailRegex.test(email)) {
      errors.email = 'Invalid email format';
      isValid = false;
    }

    if (!password) {
      errors.password = 'Password is required';
      isValid = false;
    } else if (password.length < 8) {
      errors.password = 'Password must be at least 8 characters';
      isValid = false;
    }

    setFieldErrors(errors);
    return isValid;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();        // ป้องกัน page reload (default HTML form behavior)

    if (!validate()) return;   // หยุดถ้า validate ไม่ผ่าน

    // ถ้าผ่าน → ส่ง API
    try {
      await api.post('/auth/register', { name, email, password });
    } catch (err) {
      // Handle server error
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <input
        value={name}
        onChange={(e) => {
          setName(e.target.value);
          // ล้าง error ทันทีที่ user เริ่มพิมพ์ (UX ที่ดี)
          setFieldErrors(prev => ({ ...prev, name: '' }));
        }}
      />
      {/* แสดง error ใต้ input */}
      {fieldErrors.name && (
        <p className="text-red-500 text-sm mt-1">{fieldErrors.name}</p>
      )}
    </form>
  );
}
```

**ทำไมล้าง error เมื่อ user พิมพ์:**
ถ้าไม่ล้าง error จะค้างอยู่จนกว่าจะ submit ใหม่ ทำให้ UX แย่ user จะงงว่า error หายไปหรือยัง

#### วิธีที่ 2: Real-time Validation (validate ทุก keystroke)

```tsx
// validate ทันทีที่ค่าเปลี่ยน
const emailError = useMemo(() => {
  if (!email) return '';
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? '' : 'Invalid email';
}, [email]);
```

**ข้อดี:** feedback ทันที
**ข้อเสีย:** error ขึ้นทันทีที่พิมพ์ตัวแรก ซึ่งน่ารำคาญ (user ยังพิมพ์ไม่เสร็จ)
**ทางสาย:** validate เมื่อ blur (เมื่อ user คลิกออกจาก field)

```tsx
const [touched, setTouched] = useState({ email: false });

<input
  onBlur={() => setTouched(prev => ({ ...prev, email: true }))}
/>
{touched.email && emailError && <p>{emailError}</p>}
```

#### วิธีที่ 3: ใช้ Library (React Hook Form + Zod)

สำหรับ form ที่ซับซ้อน:

```tsx
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';

// กำหนด schema เหมือน class-validator ใน NestJS
const schema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(8, 'Min 8 characters'),
});

type FormData = z.infer<typeof schema>;

function LoginForm() {
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <input {...register('email')} />
      {errors.email && <p>{errors.email.message}</p>}
    </form>
  );
}
```

**โปรเจกต์นี้ไม่ใช้ library** เพราะ form ไม่ซับซ้อนพอ ไม่คุ้มกับ dependency เพิ่ม

---

### 9.2 Server-side Validation และการแสดงผล Error

#### NestJS ส่ง Error กลับมาอย่างไร

class-validator ใน NestJS ส่ง response format นี้เมื่อ validation fail:

```json
{
  "statusCode": 400,
  "message": ["email must be an email", "password must be longer than or equal to 8 characters"],
  "error": "Bad Request"
}
```

หรือ error ทั่วไป:
```json
{
  "statusCode": 409,
  "message": "Email already registered"
}
```

#### parseError — แปลง Axios Error เป็น String

```ts
// lib/parseError.ts
import axios from 'axios';

export function parseApiError(err: unknown): string {
  if (!axios.isAxiosError(err)) return 'Something went wrong.';

  const data = err.response?.data;
  if (!data) return 'Something went wrong.';

  // กรณี array (class-validator errors)
  if (Array.isArray(data.message)) {
    return data.message.join(', ');
  }

  // กรณี string เดียว
  if (typeof data.message === 'string') {
    return data.message;
  }

  return 'Something went wrong.';
}
```

#### แสดง Server Error ใน UI

```tsx
async function handleSubmit(e: React.FormEvent) {
  e.preventDefault();
  if (!validate()) return;   // client validation ก่อน

  setLoading(true);
  try {
    await api.post('/auth/register', { name, email, password });
    router.push('/user');
  } catch (err) {
    // แปลง error แล้วแสดงใน toast
    setToast({ message: parseApiError(err), type: 'error' });
  } finally {
    setLoading(false);
  }
}
```

#### แยก Server Error ตาม Field (Advanced)

บางกรณีอยากแสดง error ใต้ field ที่ผิด ไม่ใช่ toast:

```tsx
try {
  await api.post('/auth/register', { name, email, password });
} catch (err) {
  if (axios.isAxiosError(err) && err.response?.status === 409) {
    // 409 Conflict = email ซ้ำ → แสดงใต้ email field
    setFieldErrors(prev => ({ ...prev, email: 'Email already registered' }));
  } else {
    setToast({ message: parseApiError(err), type: 'error' });
  }
}
```

#### Login: ตรวจ Status Code เพื่อแสดง Error ที่เหมาะสม

```tsx
} catch (err) {
  if ((err as { response?: { status?: number } }).response?.status === 401) {
    // Admin key ผิด → แสดงใต้ field
    setFieldErrors({ adminKey: 'Invalid admin key' });
  } else {
    // Error อื่น → toast
    setToast({ message: parseApiError(err), type: 'error' });
  }
}
```

---

### 9.3 สรุป: เมื่อไหรใช้อะไร

| สถานการณ์                    | วิธีแสดง Error              |
|------------------------------|-----------------------------|
| Required field ว่าง          | ใต้ field (`fieldErrors`)   |
| Format ผิด (email, เบอร์)    | ใต้ field (`fieldErrors`)   |
| Duplicate (email ซ้ำ)        | ใต้ field หรือ toast        |
| Unauthorized (401)           | ใต้ field (invalid key)     |
| Server error (500)           | Toast                       |
| Network error                | Toast                       |

---

## 10. Middleware

### Route Protection ก่อนถึง Page

```ts
// middleware.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // อ่าน cookie (ไม่ใช่ localStorage เพราะนี่คือ server)
  const role = request.cookies.get('role')?.value;
  const token = request.cookies.get('accessToken')?.value;
  const adminKey = request.cookies.get('adminKey')?.value;

  // ถ้า login แล้ว ห้ามเข้าหน้า login/register
  if (pathname === '/login' || pathname === '/register') {
    if (role === 'admin' && adminKey) {
      return NextResponse.redirect(new URL('/admin/concerts', request.url));
    }
    if (role === 'user' && token) {
      return NextResponse.redirect(new URL('/user', request.url));
    }
  }

  // admin routes ต้องมี role=admin และ adminKey
  if (pathname.startsWith('/admin')) {
    if (role !== 'admin' || !adminKey) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
  }

  // user routes ต้องมี token
  if (pathname.startsWith('/user')) {
    if (!token) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
  }

  return NextResponse.next();
}

// บอก Next.js ว่า middleware นี้ทำงานกับ route ไหนบ้าง
export const config = {
  matcher: ['/', '/login', '/register', '/admin/:path*', '/user/:path*'],
};
```

**เปรียบเทียบกับ NestJS Guard:**
```
NestJS:    @UseGuards(AuthGuard) → ทำงานก่อน Controller
Next.js:   middleware.ts         → ทำงานก่อน Page render
```

**ทำไมอ่าน cookie แทน localStorage:**
middleware ทำงานบน server (Node.js runtime) ไม่มี `window` object ดังนั้นไม่มี localStorage
cookie ส่งมาพร้อม HTTP request ทุกครั้ง middleware อ่านได้เลย

---

## 11. Reusable Components

### ทำไมต้องสร้าง Common Component

**ก่อน (copy-paste):**
```tsx
// login/page.tsx
<input className="w-full rounded-md border px-3 py-2 text-sm text-black outline-none focus:ring-2 focus:ring-blue-500 border-gray-300" />

// register/page.tsx
<input className="w-full rounded-md border px-3 py-2 text-sm text-black outline-none focus:ring-2 focus:ring-blue-500 border-gray-300" />
// ← ถ้าอยากเปลี่ยนสี ต้องแก้ทุกที่
```

**หลัง (common component):**
```tsx
// components/ui/Input.tsx
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: string;
}

export default function Input({ error, className = '', ...props }: InputProps) {
  return (
    <div>
      <input
        className={`w-full rounded-md border px-3 py-2 text-sm text-black outline-none
          focus:ring-2 focus:ring-blue-500
          ${error ? 'border-red-500' : 'border-gray-300'}
          ${className}`}
        {...props}
      />
      {error && <p className="text-red-500 text-sm mt-1">{error}</p>}
    </div>
  );
}
```

```tsx
// ใช้งาน — สั้นกว่าเดิมมาก
<Input
  type="email"
  placeholder="Email"
  value={email}
  error={fieldErrors.email}
  onChange={(e) => setEmail(e.target.value)}
/>
```

**`...props` คืออะไร:**
Spread operator ส่ง props ที่เหลือทั้งหมด (type, placeholder, value, onChange ฯลฯ) เข้า `<input>` โดยตรง ทำให้ component ยืดหยุ่นโดยไม่ต้องประกาศ prop ทุกตัว

### Toast Component — Global Notification

```tsx
// components/ui/Toast.tsx
'use client';
import { useEffect } from 'react';

interface ToastProps {
  message: string;
  type: 'success' | 'error';
  onClose: () => void;
}

export default function Toast({ message, type, onClose }: ToastProps) {
  // ปิดอัตโนมัติหลัง 3 วินาที
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);  // cleanup เพื่อป้องกัน memory leak
  }, [onClose]);

  return (
    <div className={`fixed top-4 right-4 z-50 rounded-lg px-4 py-3 text-white shadow-lg
      ${type === 'success' ? 'bg-green-500' : 'bg-red-500'}`}
    >
      <div className="flex items-center gap-3">
        <span>{message}</span>
        <button onClick={onClose} className="text-white/80 hover:text-white">✕</button>
      </div>
    </div>
  );
}
```

**ใช้งาน:**
```tsx
const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

// แสดง toast
setToast({ message: 'Concert created!', type: 'success' });

// ใน JSX
{toast && (
  <Toast
    message={toast.message}
    type={toast.type}
    onClose={() => setToast(null)}
  />
)}
```

---

## 12. Pagination

### Logic ฝั่ง Frontend

```ts
const LIMIT = 20;
const totalPages = Math.ceil(total / LIMIT);

// คำนวณ records ที่แสดง
const from = total === 0 ? 0 : (page - 1) * LIMIT + 1;
const to = Math.min(page * LIMIT, total);
// "Showing 21–40 of 150 records"
```

### Smart Page Numbers

แสดงแค่บางหน้าเมื่อมีหลายหน้า เพื่อไม่ให้ UI ล้น:

```ts
function getPageNumbers(page: number, totalPages: number): (number | '...')[] {
  if (totalPages <= 7) {
    // น้อยกว่า 7 หน้า แสดงทั้งหมด
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  if (page <= 4) {
    // อยู่หน้าแรกๆ: [1, 2, 3, 4, 5, ..., 20]
    return [1, 2, 3, 4, 5, '...', totalPages];
  }

  if (page >= totalPages - 3) {
    // อยู่หน้าท้ายๆ: [1, ..., 16, 17, 18, 19, 20]
    return [1, '...', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
  }

  // อยู่กลาง: [1, ..., 8, 9, 10, ..., 20]
  return [1, '...', page - 1, page, page + 1, '...', totalPages];
}
```

### เชื่อมกับ API

```tsx
// state เก็บ page ปัจจุบัน
const [page, setPage] = useState(1);

// useEffect รัน fetch ใหม่เมื่อ page เปลี่ยน
useEffect(() => {
  fetchData(page);
}, [page]);

// ส่ง callback ให้ component ลูก
<HistoryTable
  page={page}
  onPageChange={setPage}  // เมื่อ user กดเปลี่ยนหน้า → setPage → useEffect trigger
/>
```

**Data Flow:**
```
กดปุ่มหน้า 2
    → onPageChange(2)
    → setPage(2)
    → state เปลี่ยน → component re-render
    → useEffect [page] trigger
    → fetch /admin/reservations?page=2&limit=20
    → setReservations(newData)
    → table แสดงข้อมูลหน้า 2
```

---

## 13. สรุป

### โครงสร้างไฟล์ทั้งหมด

```
free-ticket-frontend/
├─ app/
│   ├─ globals.css              ← สีหลัก, font
│   ├─ layout.tsx               ← Root layout (metadata, font)
│   ├─ page.tsx                 ← Redirect → /login
│   ├─ (auth)/
│   │   ├─ layout.tsx           ← กล่องขาวตรงกลาง
│   │   ├─ login/page.tsx       ← Login form (2 steps)
│   │   └─ register/page.tsx    ← Register form
│   ├─ admin/
│   │   ├─ layout.tsx           ← Dark sidebar
│   │   ├─ page.tsx             ← Redirect → /admin/concerts
│   │   ├─ concerts/page.tsx    ← Concert management + stats
│   │   └─ history/page.tsx     ← Paginated reservation history
│   └─ user/
│       ├─ layout.tsx           ← Dark sidebar
│       └─ page.tsx             ← Concert list + reserve/cancel
├─ components/
│   ├─ ui/
│   │   ├─ Toast.tsx            ← Notification (auto-dismiss)
│   │   └─ Modal.tsx            ← Confirmation dialog
│   ├─ admin/
│   │   ├─ StatsCard.tsx        ← Stat display card
│   │   ├─ ConcertCard.tsx      ← Concert + delete button
│   │   ├─ ConcertForm.tsx      ← Create concert form
│   │   └─ HistoryTable.tsx     ← Paginated table
│   └─ user/
│       └─ ConcertCard.tsx      ← Concert + reserve/cancel button
├─ lib/
│   ├─ axios.ts                 ← HTTP client + interceptors
│   ├─ auth.ts                  ← JWT, cookie, localStorage utils
│   ├─ types.ts                 ← TypeScript interfaces
│   └─ parseError.ts            ← Axios error → string
├─ middleware.ts                 ← Route protection
└─ .env.local                   ← NEXT_PUBLIC_API_URL
```

### Checklist สิ่งที่ต้องรู้

- [ ] Next.js App Router: folder = route, layout wraps children
- [ ] `'use client'` เมื่อใช้ state/effect/event
- [ ] `useState` เปลี่ยน state → UI re-render
- [ ] `useEffect([dep])` รันเมื่อ dep เปลี่ยน
- [ ] Props ส่งข้อมูลและ callback ระหว่าง component
- [ ] Tailwind: className ยาวๆ แทน CSS file
- [ ] Validate ใน onSubmit → setFieldErrors → แสดงใต้ field
- [ ] ล้าง field error เมื่อ user เริ่มพิมพ์
- [ ] Server error → parseApiError → toast หรือ field error
- [ ] Axios interceptor: ใส่ header อัตโนมัติ, handle 401
- [ ] Middleware อ่าน cookie (ไม่ใช่ localStorage)
- [ ] เก็บ token ใน localStorage (อ่านใน client) + cookie (อ่านใน middleware)
