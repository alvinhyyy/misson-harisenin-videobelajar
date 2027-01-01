# Edu Course API — Mission Advanced Backend A

REST API for the Edu Course (videobelajar) website, built with **Node.js**, **Express 5** and **MySQL 8**
(`mysql2`). It uses the database designed in Mission Intermediate Back End 1A ([`../database`](../database)) and
extends the course API from Mission Intermediate Back End 2A with:

- **Register** with a `bcrypt` password hash (`POST /register`)
- **Login** that returns a `jsonwebtoken` JWT (`POST /login`)
- **Auth middleware** `authMiddleware.verifyToken` that protects every `/course` endpoint and `/upload`
- **Query params** on `GET /course`: filter (`WHERE`), sort (`ORDER BY`) and search (`WHERE ... LIKE`)
- **Email verification** with `nodemailer` and a `uuid` token (`GET /verify-email?token=`)
- **Image upload** with `multer` into the `uploads/` folder (`POST /upload`)

## Requirements

- Node.js 22.9 or newer
- MySQL 8 running locally, for example from [XAMPP](https://www.apachefriends.org/), [Laragon](https://laragon.org/)
  or the [MySQL Installer](https://dev.mysql.com/downloads/installer/)
- [Postman](https://www.postman.com/downloads/) to test the endpoints

## Getting started

```bash
cd backend
npm install
cp .env.example .env          # set DB_USER / DB_PASSWORD and a long JWT_SECRET
npm run db:setup -- --reset   # (re)creates the edu_course database + sample data
npm run dev                   # http://localhost:3000
```

Coming from Mission 2A? Run `npm run db:setup -- --reset` once: the `users` table now has `username` and
`verification_token` columns.

| Variable | Default | Description |
| -------- | ------- | ----------- |
| `PORT` | `3000` | API port |
| `APP_URL` | `http://localhost:3000` | Public URL of the API, used for the link in the verification email |
| `DB_HOST` / `DB_PORT` | `127.0.0.1` / `3306` | MySQL host and port |
| `DB_USER` / `DB_PASSWORD` | `root` / _(empty)_ | MySQL user |
| `DB_NAME` | `edu_course` | Database name |
| `JWT_SECRET` | _(required)_ | Secret used by `jwt.sign` and `jwt.verify`, at least 32 characters |
| `JWT_EXPIRES_IN` | `1d` | Token lifetime |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` | _(empty)_ | SMTP server for nodemailer |
| `MAIL_FROM` | `Edu Course <no-reply@educourse.local>` | Sender of the verification email |
| `CORS_ORIGIN` | `*` | Origin allowed to call the API from a browser |

Generate a secret with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`. The server
refuses to start without it.

**Email:** when `SMTP_HOST` is empty, nodemailer builds the email but does not send it and the verification
link is printed in the server console, so the flow can be tested without an email account. To really send
email, fill in the SMTP variables, for example [Mailtrap](https://mailtrap.io/) (a test inbox) or Gmail
(`smtp.gmail.com`, port `465`, `SMTP_SECURE=true`, and a 16-character
[App Password](https://myaccount.google.com/apppasswords) as `SMTP_PASS`).

`npm run db:setup` creates every table from the BE 1A model and inserts 5 categories, 9 tutors, the 9 courses shown
on the website, 9 payment methods and one verified demo student who already bought course 1:
**`rubyjane@gmail.com` / `Password123`** (local sample data only).

## Endpoints

| Endpoint | Method | Token | Description | Payload / params |
| -------- | ------ | ----- | ----------- | ---------------- |
| `/register` | POST | – | Add a user (password hashed with bcrypt) and email a verification token | `{ fullname, username, email, password }` |
| `/login` | POST | – | Log in with email and password, returns a JWT | `{ email, password }` |
| `/verify-email` | GET | – | Verify the token sent by email | `?token=<uuid>` |
| `/me` | GET | ✔ | The logged-in user | |
| `/course` | GET | ✔ | List courses with query params | `?topic=&search=&sortBy=&order=` |
| `/course/:id` | GET | ✔ | One course | |
| `/course` | POST | ✔ | Add a course | course JSON |
| `/course/:id` | PATCH / PUT | ✔ | Update some / all fields | course JSON |
| `/course/:id` | DELETE | ✔ | Delete (or archive a bought) course | |
| `/upload` | POST | ✔ | Upload one image | form-data `file` |
| `/uploads/<name>` | GET | – | Open an uploaded image | |
| `/category` | GET | – | Categories with their number of courses | |
| `/health` | GET | – | Check the database connection | |

Send the token from `/login` in the header `Authorization: Bearer <token>`.

### Register and login

```http
POST /register
{ "fullname": "Budi Santoso", "username": "budi_santoso", "email": "budi@example.com", "password": "Rahasia123" }
```

- `fullname` 2–100 characters; `username` 3–30 letters, digits, `.` or `_` (stored in lowercase);
  `password` at least 8 characters with letters and digits.
- Response `201` with the user (never the password or hash). A `uuid` v4 token is stored in
  `users.verification_token` and sent to the email address.
- Email or username already used → `409`; invalid fields → `400` with an `errors` list.

```http
GET /verify-email?token=353cd2b7-eda1-4d30-a08e-c8ae5f0ab8ae
```

- Token found → `200 "Email Verified Successfully"`; `email_verified_at` is set and the token is cleared, so a
  link works only once.
- Token not found → `400 "Invalid Verification Token"`.

```http
POST /login
{ "email": "rubyjane@gmail.com", "password": "Password123" }
```

- Success → `200` with `{ token, token_type: "Bearer", expires_at, user }`. The JWT payload holds `sub` (user id),
  `username` and `role`, signed with `JWT_SECRET` (HS256).
- Unknown email or wrong password → `401 "Email atau password salah."` (the same message for both, so the API
  does not reveal which emails are registered).
- Email not verified yet → `403`.

### Middleware

[`src/middlewares/authMiddleware.js`](src/middlewares/authMiddleware.js) reads `req.headers.authorization`,
checks the token with `jwt.verify` and the same `JWT_SECRET`, and then calls `next()`. A missing, malformed,
forged or expired token gets `401` with a message that starts with "Autentikasi gagal". It sits between the
route and the controller:

```js
router.get('/', authMiddleware.verifyToken, courseController.list)
```

### Query parameters for `GET /course`

| Parameter | Example | SQL | Description |
| --------- | ------- | --- | ----------- |
| `topic` | `desain`, `2`, `Pengembangan Diri` | `WHERE cat.id = ? OR cat.slug = ? OR cat.name = ?` | Filter by category (`category` also works) |
| `search` | `marketing` | `WHERE (title LIKE ? OR short_description LIKE ? OR description LIKE ? OR tutor name LIKE ?)` | Search text; `%` and `_` are matched literally |
| `sortBy` | `price` | `ORDER BY c.price` | `created_at` (default), `price`, `rating`, `title`, `duration` |
| `order` | `desc` | `ASC` / `DESC` | Default: `asc` for price/title/duration, `desc` for created_at/rating |
| `min_price`, `max_price` | `100000` | `WHERE c.price >= ? / <= ?` | Price range in Rupiah |
| `published` | `true` | `WHERE c.is_published = ?` | Only published or draft courses |
| `page`, `limit` | `1`, `10` | `LIMIT ? OFFSET ?` | Pagination (`limit` max 50) |

Example: `GET /course?topic=desain&search=ui&sortBy=price&order=asc`. Column names in `ORDER BY` come from a
whitelist (they cannot be `?` placeholders); an unknown `sortBy` or `order` returns `400`.

### Upload

`POST /upload` with `multipart/form-data` and one field `file`: JPG, PNG, WEBP or GIF up to 2 MB. Multer saves it
in [`uploads/`](uploads/) under a random name and the response has its `path` and `url`:

```json
{ "success": true, "message": "Gambar berhasil diunggah.",
  "data": { "filename": "1798816794198-faf26c07-....jpg", "path": "/uploads/1798816794198-faf26c07-....jpg", "url": "http://localhost:3000/uploads/...", "size": 117029 } }
```

The file type is checked from its MIME type, extension and first bytes, so a renamed text or HTML file is
rejected (`400`). Too large → `413`; no file → `400`.

### Course payload (`POST`, `PUT`, `PATCH`)

```json
{
  "category_id": 5,
  "title": "Belajar REST API dengan Node.js dan Express",
  "short_description": "Bangun REST API dari nol.",
  "description": "Node.js, Express, mysql2 dan Postman.",
  "thumbnail_url": "/uploads/1798816794198-faf26c07-....jpg",
  "price": 200000,
  "original_price": 400000,
  "total_duration_minutes": 480,
  "is_published": true,
  "tutor_ids": [4, 1]
}
```

`category_id`, `title`, `short_description`, `description`, `thumbnail_url` and `price` are required for `POST`
and `PUT`. Optional: `slug` (generated from the title when omitted), `original_price`, `discount_ends_at`,
`language`, `total_duration_minutes`, `is_published`, `tutor_ids` (the first tutor becomes the primary tutor).

### Responses

Every response has the same shape: `{ "success", "message", "data", "meta" }`.

| Status | When |
| ------ | ---- |
| `200` / `201` | Success (`201` after register, create and upload) |
| `400` | Invalid body, id, query parameter, file or verification token; `errors` lists each invalid field |
| `401` | Wrong email/password, or missing/invalid/expired token |
| `403` | Login before the email is verified |
| `404` | Course or endpoint not found |
| `409` | Email, username or slug already used |
| `413` | Uploaded file larger than 2 MB |
| `502` | The verification email could not be sent (the registration is rolled back) |
| `503` | The database cannot be reached |

## SQL used

| Service function | Query |
| ---------------- | ----- |
| `authService.register` | `INSERT INTO users (full_name, username, email, password_hash, verification_token) VALUES (...)` |
| `authService.login` | `SELECT ... FROM users WHERE email = ?` + `bcrypt.compare` |
| `authService.verifyEmail` | `UPDATE users SET email_verified_at = NOW(), verification_token = NULL WHERE verification_token = ?` |
| `courseService.findAll` | `SELECT ... FROM courses JOIN categories ... WHERE ... LIKE ... ORDER BY ... LIMIT ? OFFSET ?` (+ `COUNT(*)`) |
| `courseService.create` / `update` / `remove` | `INSERT` / `UPDATE` / `DELETE` on `courses` and `course_tutors` in transactions |

All values go through `mysql2` placeholders, so request data is never concatenated into SQL.

## Testing with Postman

1. Open Postman → **Import** → choose [`postman/edu-course-api.postman_collection.json`](postman/edu-course-api.postman_collection.json).
2. Run the API (`npm run dev`) on a freshly set up database (`npm run db:setup -- --reset`).
3. Open the collection → **Run** to execute the 36 requests in order:
   1. **Auth** – register, duplicate/invalid register, login errors, verify-email, login (saves `token`), `/me`
   2. **Middleware** – `/course` without a token and with a fake token
   3. **Query params** – filter, sort, search and all of them together
   4. **Course CRUD** – the Mission 2A requests, now with the token
   5. **Upload** – upload [`postman/sample-image.jpg`](postman/sample-image.jpg), open it, upload errors

The collection uses **Bearer Token** auth with the variable `{{token}}`, filled in automatically by request
1.10. To verify the account made in request 1.2, copy the token from the email (or from the link in the server
console) into the collection variable `verificationToken` and send request 1.9. If Postman cannot find the
sample image for the upload requests, pick the file again in the request **Body → form-data**.

## Project structure

```
backend/
├── postman/                  # Postman collection + sample image
├── scripts/
│   ├── setup-db.js           # npm run db:setup
│   └── seed-data.js          # sample rows (same courses as the frontend)
├── uploads/                  # images saved by POST /upload
└── src/
    ├── config/               # db.js (mysql2 pool), auth.js (JWT, bcrypt), mailer.js (nodemailer)
    ├── controllers/          # auth, course, category, upload
    ├── middlewares/          # authMiddleware.verifyToken, error handler
    ├── routes/               # /register /login /verify-email /me, /course, /category, /upload
    ├── services/             # authService, mailService, uploadService (multer), courseService, categoryService
    ├── validators/           # register/login and course validation
    ├── app.js                # Express app
    └── server.js             # starts the server after checking the database
```
