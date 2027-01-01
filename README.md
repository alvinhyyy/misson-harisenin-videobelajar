# Video Belajar — React

Interactive Video Belajar website built with React + Vite. Courses and orders are stored in a
REST API ([MockAPI](https://mockapi.io)), fetched with Axios, and kept in a **Redux Toolkit** store.
The assignment brief (Mission Front End Advanced - 2: Redux state management) is in [`docs/`](docs/).

**Live demo:** https://misson-harisenin-videobelajar.vercel.app

**REST API (Mission Advanced Backend A, built on Intermediate Back End 2A):** see [`backend/`](backend/) — Node.js, Express and MySQL with register/login (bcrypt + JWT), auth middleware, query params, email verification (nodemailer) and image upload (multer), plus a Postman collection.

**Database design (Mission Intermediate Back End 1A):** see [`database/`](database/). Run `npm run db:build` to generate the ERD, `schema.sql` (MySQL 8) and the schema documentation PDF.

## Getting Started

```bash
npm install
cp .env.example .env        # then fill in VITE_API_BASE_URL
npm run seed:api            # optional: reset the API to the sample data
npm run dev
```

| Variable            | Description                                                        |
| ------------------- | ------------------------------------------------------------------ |
| `VITE_API_BASE_URL` | MockAPI project URL, e.g. `https://<project-id>.mockapi.io` (no trailing slash) |

The MockAPI project needs two resources: `courses` and `orders`. On Vercel, add the same variable
under **Project Settings → Environment Variables** and redeploy.

## Pages

| Route                          | Page                                              |
| ------------------------------ | ------------------------------------------------- |
| `/`                            | Homepage — course CRUD (add, edit, delete, filter) |
| `/login`, `/register`          | Login & Register                                  |
| `/kelas`                       | All courses — filter, sort, search, pagination    |
| `/kelas/:id`                   | Course detail                                     |
| `/kelas/:id/sertifikat`        | Certificate                                       |
| `/checkout/:courseId`          | Choose payment method                             |
| `/pembayaran/:orderId`         | Payment (virtual account, guide, countdown)       |
| `/pembayaran/:orderId/ubah`    | Change payment method                             |
| `/pembayaran/:orderId/status`  | Payment success / pending / failed                |
| `/profil`                      | Edit profile & photo                              |
| `/profil/kelas`                | My courses with progress                          |
| `/profil/pesanan`              | My orders (cancel / delete)                       |
| `/belajar/:courseId/:lessonId` | Learning: video, summary, pretest/quiz, review    |

## How to View Each Page

Every link below opens the live demo directly. The **How to get there** column shows the clicks
a user makes from the homepage. Links rely on the sample data, so they work on a fresh visit
(see [Resetting the sample data](#resetting-the-sample-data) if something redirects).

The sample data starts with this state:

| Course (id)                                      | Status                                  |
| ------------------------------------------------ | --------------------------------------- |
| Big 4 Auditor Financial Analyst (`1`)            | Purchased, all modules completed        |
| Digital Marketing untuk Pemula (`2`)             | Purchased, not started                  |
| Gapai Karier Impianmu sebagai UI/UX Designer (`4`) | Purchased, 2 of 8 modules completed   |
| Dasar Desain Grafis dengan Figma (`8`)           | Order `5` waiting for payment           |
| Other courses (`3`, `5`, `6`, `7`, `9`)          | Not purchased                           |

### Homepage & catalog

| Page | Link | How to get there |
| --- | --- | --- |
| Homepage + CRUD | [`/`](https://misson-harisenin-videobelajar.vercel.app/) | Click **Tambah Kelas**, or **Edit** / **Hapus** on any card |
| Profile dropdown | [`/`](https://misson-harisenin-videobelajar.vercel.app/) | Click the avatar in the top-right corner |
| All courses (filter, sort, search) | [`/kelas`](https://misson-harisenin-videobelajar.vercel.app/kelas) | Click **Kategori** in the navbar |
| Course detail | [`/kelas/3`](https://misson-harisenin-videobelajar.vercel.app/kelas/3) | Click a course image or title |

### Payment flow

| Page | Link | How to get there |
| --- | --- | --- |
| Payment method | [`/checkout/3`](https://misson-harisenin-videobelajar.vercel.app/checkout/3) | Open a course you have **not** bought → **Beli Sekarang** |
| Payment (virtual account) | [`/pembayaran/5`](https://misson-harisenin-videobelajar.vercel.app/pembayaran/5) | On the payment method page, pick a method → **Beli Sekarang** |
| Change payment method | [`/pembayaran/5/ubah`](https://misson-harisenin-videobelajar.vercel.app/pembayaran/5/ubah) | On the payment page → **Ganti Metode Pembayaran** |
| Payment pending | [`/pembayaran/5/status`](https://misson-harisenin-videobelajar.vercel.app/pembayaran/5/status) | **Pesanan Saya** → click the invoice number of a *Belum Bayar* order |
| Payment success | [`/pembayaran/1/status`](https://misson-harisenin-videobelajar.vercel.app/pembayaran/1/status) | On the payment page → **Bayar Sekarang** |
| Payment failed | [`/pembayaran/4/status`](https://misson-harisenin-videobelajar.vercel.app/pembayaran/4/status) | **Pesanan Saya** → click the invoice number of a *Gagal* order |

> The payment method page only opens for a course you have not bought yet. A course you already own
> shows **Lanjutkan Belajar** instead of **Beli Sekarang**.

### Account

| Page | Link | How to get there |
| --- | --- | --- |
| Profile | [`/profil`](https://misson-harisenin-videobelajar.vercel.app/profil) | Avatar → **Profil Saya** |
| My courses | [`/profil/kelas`](https://misson-harisenin-videobelajar.vercel.app/profil/kelas) | Avatar → **Kelas Saya** |
| My orders | [`/profil/pesanan`](https://misson-harisenin-videobelajar.vercel.app/profil/pesanan) | Avatar → **Pesanan Saya** |

### Learning

| Page | Link | How to get there |
| --- | --- | --- |
| Video | [`/belajar/4/video-2`](https://misson-harisenin-videobelajar.vercel.app/belajar/4/video-2) | **Kelas Saya** → **Lanjutkan Pembelajaran** |
| Rules (pretest) | [`/belajar/2/pretest`](https://misson-harisenin-videobelajar.vercel.app/belajar/2/pretest) | Click **Pre-Test** in the module list |
| Rules (quiz) | [`/belajar/4/quiz`](https://misson-harisenin-videobelajar.vercel.app/belajar/4/quiz) | Click **Quiz** in the module list |
| Questions + submit dialog | [`/belajar/4/quiz`](https://misson-harisenin-videobelajar.vercel.app/belajar/4/quiz) | **Mulai Quiz** → answer all 10 → **Submit** |
| Congrats | [`/belajar/2/pretest`](https://misson-harisenin-videobelajar.vercel.app/belajar/2/pretest) | Finish the pretest (always passes), or score 60+ on a quiz |
| Try Again | [`/belajar/4/quiz`](https://misson-harisenin-videobelajar.vercel.app/belajar/4/quiz) | Score below 60 on the quiz (e.g. always pick the last option) |
| Summary (download) | [`/belajar/4/summary`](https://misson-harisenin-videobelajar.vercel.app/belajar/4/summary) | Click **Rangkuman** in the module list |
| Review & rating | any learning page | Click **Beri Review & Rating** below the module list |
| Course completed | [`/belajar/1/final`](https://misson-harisenin-videobelajar.vercel.app/belajar/1/final) | Top bar shows **Ambil Sertifikat** once every module is done |
| Certificate | [`/kelas/1/sertifikat`](https://misson-harisenin-videobelajar.vercel.app/kelas/1/sertifikat) | **Kelas Saya** → **Unduh Sertifikat** on a completed course |

### Resetting the sample data

Courses and orders live in the shared API, so every visitor sees the same data. If a link above
redirects (for example, the pending order was already paid or a course was deleted), run
`npm run seed:api` to restore the sample courses and orders.

Profile, learning progress, quiz results and reviews are stored in the browser's `localStorage`.
To reset them, open DevTools → **Application** → **Local Storage** → delete the keys starting
with `videobelajar:`, then refresh (or use an incognito window).

## State Management (Redux Toolkit)

```
            ┌──────────── useSelector ────────────┐
            ▼                                     │
Component (e.g. CourseListView) ──dispatch(thunk)──▶ Redux store ──services/api──Axios──▶ MockAPI
                                                   (src/store/redux)
```

The store lives in [`src/store/redux/store.js`](src/store/redux/store.js) and is connected to the
app with `<Provider store={store}>` in [`src/main.jsx`](src/main.jsx).

| Slice | Initial state | What it holds | Source |
| ----- | ------------- | ------------- | ------ |
| [`courses`](src/store/redux/slices/coursesSlice.js) | `{ items: [], status: 'idle', error: null }` | Course list | MockAPI `/courses` |
| [`orders`](src/store/redux/slices/ordersSlice.js) | `{ items: [], status: 'idle', error: null }` | Orders and payments | MockAPI `/orders` |
| [`profile`](src/store/redux/slices/profileSlice.js) | sample profile | Name, email, phone, photo | `localStorage` |
| [`learning`](src/store/redux/slices/learningSlice.js) | sample progress | Completed lessons, quiz results | `localStorage` |
| [`reviews`](src/store/redux/slices/reviewsSlice.js) | sample reviews | Course reviews | `localStorage` |

How the API data flows:

1. [`useInitialData`](src/hooks/useInitialData.js) dispatches `fetchCourses()` and `fetchOrders()`
   when the app starts.
2. Each thunk (`createAsyncThunk`) calls a function from [`services/api`](src/services/api/), and
   the slice's reducers store the response (`pending` → `loading`, `fulfilled` → `items`,
   `rejected` → `error`).
3. Components read the data with `useSelector`, e.g.
   [`CourseListView`](src/components/home/CourseListView.jsx) uses `useSelector(selectCourses)`.
4. Add, edit and delete dispatch `createCourse`, `updateCourse`, `deleteCourse` (and the order
   thunks). Each one calls the API first and then updates the store with the server response.

Custom hooks built on top of the store: [`useDataStatus`](src/hooks/useDataStatus.js) (combined
loading/error state with retry), [`useAsyncAction`](src/hooks/useAsyncAction.js) (pending/error
state for a button) and [`useInitialData`](src/hooks/useInitialData.js).

Install [Redux DevTools](https://github.com/reduxjs/redux-devtools) in the browser to watch the
actions and state change while using the app.

## API

- [`src/services/api/client.js`](src/services/api/client.js): Axios instance. The base URL comes from
  `VITE_API_BASE_URL`, and interceptors turn network/HTTP failures into readable error messages.
- [`courseService`](src/services/api/courseService.js) and [`orderService`](src/services/api/orderService.js):
  one function per operation (`getAll`, `getById`, `create`, `update`, `remove`).

| Operation | HTTP request            | Where in the UI                                          |
| --------- | ----------------------- | -------------------------------------------------------- |
| GET       | `GET /courses`, `GET /orders` | Homepage, catalog, detail, Kelas Saya, Pesanan Saya |
| ADD       | `POST /courses`         | Homepage → **Tambah Kelas**                              |
| ADD       | `POST /orders`          | Payment method page → **Beli Sekarang**                  |
| UPDATE    | `PUT /courses/:id`      | Homepage → **Edit** on a course card                     |
| UPDATE    | `PUT /orders/:id`       | **Ganti Metode Pembayaran** and **Bayar Sekarang**       |
| DELETE    | `DELETE /courses/:id`   | Homepage → **Hapus** on a course card                    |
| DELETE    | `DELETE /orders/:id`    | Pesanan Saya → **Batalkan** / **Hapus**                  |

Every request shows a loading state (skeleton cards or a spinner, and disabled buttons while
saving). Failed requests show an error message with a **Coba Lagi** button.

Data that is not part of the API (the `profile`, `learning` and `reviews` slices) is saved to the
browser's `localStorage`. A course counts as purchased when it has a paid order in the API
(`selectEnrollments` in the `learning` slice).

## Project Structure

```
public/images/         # course thumbnails and tutor avatars (referenced by API records)
scripts/seed-api.mjs   # resets the API to the sample data
src/
├── assets/            # logo, banners, illustrations
├── components/
│   ├── ui/            # Button, Modal, ConfirmDialog, Accordion, Tabs, Dropdown, Pagination, ...
│   ├── layout/        # Navbar, ProfileMenu, Footer, MainLayout, AccountLayout, PaymentLayout
│   ├── home/          # HeroBanner, CourseSection, CourseListView, CourseCard, CourseFormModal, ...
│   ├── course/        # FilterPanel, CourseSummaryCard, ReviewCard, InstructorInfo
│   ├── payment/       # PaymentMethodSelector, OrderSummary, MethodLogo, CountdownBanner
│   ├── account/       # MyCourseCard, OrderCard, ListToolbar
│   └── learning/      # LearningHeader, ModuleSidebar, VideoLesson, QuizLesson, ...
├── data/              # static data and API seed records (courses, orders, curriculum, ...)
├── hooks/             # useInitialData, useDataStatus, useAsyncAction, usePageTitle, useToast
├── pages/             # one file per route
├── services/api/      # Axios client + one service per API resource
├── store/redux/       # store.js, slices/ (courses, orders, profile, learning, reviews), persist.js
├── styles/            # design tokens, component and page styles
└── utils/             # formatting helpers
```

Responsive layouts use CSS media queries (1200px, 900px, and 600px breakpoints).

Previous missions are kept as git tags: `mission-3-html` (HTML/CSS), `mission-intermediate-fe1a` (static React), `mission-intermediate-fe2` (useState & local CRUD) and `mission-advance-fe1` (API with Context).
