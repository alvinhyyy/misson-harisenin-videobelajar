# Video Belajar — React

Interactive Video Belajar website built with React + Vite. Courses and orders are stored in a
REST API ([MockAPI](https://mockapi.io)) and consumed with Axios.
The assignment brief (Mission Advance Front End 1: API integration) is in [`docs/`](docs/).

**Live demo:** https://misson-harisenin-videobelajar.vercel.app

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

## Data & API

```
Component ──props──▶ Page ──useAppStore()──▶ AppStore (Context)
                                              ├── useCourses() ─┐
                                              └── useOrders()  ─┴─▶ useApiCollection ──▶ services/api ──Axios──▶ MockAPI
```

- [`src/services/api/client.js`](src/services/api/client.js): Axios instance. The base URL comes from
  `VITE_API_BASE_URL`, and interceptors turn network/HTTP failures into readable error messages.
- [`courseService`](src/services/api/courseService.js) and [`orderService`](src/services/api/orderService.js):
  one function per operation.
- [`useApiCollection`](src/hooks/useApiCollection.js): custom hook that loads a resource and keeps
  `items`, `loading` and `error` in state. Its `create`, `update` and `remove` call the API first,
  then sync the list with the server response.
- [`AppStore`](src/store/AppStore.jsx) (React Context) shares the data with every page; components
  receive values and callbacks through props.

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

Data that is not part of the API stays in the browser's `localStorage`: profile, learning progress,
quiz results and reviews. A course counts as purchased when it has a paid order in the API.

## Project Structure

```
public/images/         # course thumbnails and tutor avatars (referenced by API records)
scripts/seed-api.mjs   # resets the API to the sample data
src/
├── assets/            # logo, banners, illustrations
├── components/
│   ├── ui/            # Button, Modal, ConfirmDialog, Accordion, Tabs, Dropdown, Pagination, ...
│   ├── layout/        # Navbar, ProfileMenu, Footer, MainLayout, AccountLayout, PaymentLayout
│   ├── home/          # HeroBanner, CourseSection, CourseCard, CourseFormModal, NewsletterBanner
│   ├── course/        # FilterPanel, CourseSummaryCard, ReviewCard, InstructorInfo
│   ├── payment/       # PaymentMethodSelector, OrderSummary, MethodLogo, CountdownBanner
│   ├── account/       # MyCourseCard, OrderCard, ListToolbar
│   └── learning/      # LearningHeader, ModuleSidebar, VideoLesson, QuizLesson, ...
├── data/              # static data and API seed records (courses, orders, curriculum, ...)
├── hooks/             # useApiCollection, useCourses, useOrders, useAsyncAction, useDataStatus, ...
├── pages/             # one file per route
├── services/api/      # Axios client + one service per API resource
├── store/             # AppStore (shared state + actions)
├── styles/            # design tokens, component and page styles
└── utils/             # formatting helpers
```

Responsive layouts use CSS media queries (1200px, 900px, and 600px breakpoints).

Previous missions are kept as git tags: `mission-3-html` (HTML/CSS), `mission-intermediate-fe1a` (static React) and `mission-intermediate-fe2` (useState & local CRUD).
