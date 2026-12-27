# Edu Course API — Mission Intermediate Back End 2A

REST API for the Edu Course (videobelajar) website, built with **Node.js**, **Express 5** and **MySQL 8**
(`mysql2`). It uses the database designed in Mission Intermediate Back End 1A ([`../database`](../database)).

## Requirements

- Node.js 22.9 or newer
- MySQL 8 running locally, for example from [XAMPP](https://www.apachefriends.org/), [Laragon](https://laragon.org/)
  or the [MySQL Installer](https://dev.mysql.com/downloads/installer/)
- [Postman](https://www.postman.com/downloads/) to test the endpoints

## Getting started

```bash
cd backend
npm install
cp .env.example .env          # set DB_USER / DB_PASSWORD for your MySQL
npm run db:setup              # creates the edu_course database + sample data
npm run dev                   # http://localhost:3000
```

| Variable | Default | Description |
| -------- | ------- | ----------- |
| `PORT` | `3000` | API port |
| `DB_HOST` | `127.0.0.1` | MySQL host |
| `DB_PORT` | `3306` | MySQL port |
| `DB_USER` | `root` | MySQL user |
| `DB_PASSWORD` | _(empty)_ | MySQL password |
| `DB_NAME` | `edu_course` | Database name |
| `CORS_ORIGIN` | `*` | Origin allowed to call the API from a browser |

`npm run db:setup` generates `schema.sql` from the BE 1A model, creates every table, and inserts sample data:
5 categories, 9 tutors, the 9 courses shown on the website, 9 payment methods and one user who already bought
course 1. It refuses to run when the tables already exist; use `npm run db:setup -- --reset` to drop and
recreate the database (this deletes its data).

## Endpoints

| Endpoint | Method | Description |
| -------- | ------ | ----------- |
| `/health` | GET | Check that the API can reach the database |
| `/category` | GET | List categories with their number of courses |
| `/course` | GET | List courses (filters, sorting, pagination) |
| `/course/:id` | GET | Get one course by id |
| `/course` | POST | Add a course |
| `/course/:id` | PATCH | Update only the fields that are sent |
| `/course/:id` | PUT | Replace a course (all required fields) |
| `/course/:id` | DELETE | Delete a course by id |

### Query parameters for `GET /course`

| Parameter | Example | Description |
| --------- | ------- | ----------- |
| `category` | `desain` or `2` | Category slug or id |
| `search` | `marketing` | Full-text search in title and short description |
| `min_price`, `max_price` | `100000` | Price range in Rupiah |
| `published` | `true` | Only published (`true`) or draft (`false`) courses |
| `sort` | `price_asc` | `newest` (default), `oldest`, `price_asc`, `price_desc`, `rating_desc`, `title_asc` |
| `page`, `limit` | `1`, `10` | Pagination (`limit` max 50) |

### Course payload (`POST`, `PUT`, `PATCH`)

```json
{
  "category_id": 5,
  "title": "Belajar REST API dengan Node.js dan Express",
  "short_description": "Bangun REST API dari nol.",
  "description": "Node.js, Express, mysql2 dan Postman.",
  "thumbnail_url": "/images/courses/card-4.jpg",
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
`rating_avg` and `rating_count` are computed from reviews and cannot be set.

### Responses

Every response has the same shape:

```json
{ "success": true, "message": "Daftar kelas berhasil diambil.", "data": [], "meta": { "page": 1, "limit": 10, "total": 9, "total_pages": 1 } }
```

| Status | When |
| ------ | ---- |
| `200` / `201` | Success (`201` after `POST`) |
| `400` | Invalid id, query parameter or body; `errors` lists each invalid field |
| `404` | Course or endpoint not found |
| `409` | Duplicate value, for example a slug that is already used |
| `503` | The database cannot be reached |

`DELETE /course/:id` runs `DELETE FROM courses`. Courses that were already bought are still referenced by
orders (`ON DELETE RESTRICT` in the schema), so those are archived instead (`deleted_at` is set) and the
response has `"mode": "archived"`. Archived courses no longer appear in `GET` results.

## SQL (DML) used

| Service function | Query |
| ---------------- | ----- |
| `courseService.findAll` | `SELECT ... FROM courses JOIN categories ... WHERE ... ORDER BY ... LIMIT ? OFFSET ?` (+ `COUNT(*)`, `MATCH ... AGAINST` for search) |
| `courseService.findById` | `SELECT ... WHERE c.id = ?` |
| `courseService.create` | `INSERT INTO courses SET ?` and `INSERT INTO course_tutors ... VALUES ?` in one transaction |
| `courseService.update` | `UPDATE courses SET ? WHERE id = ?` and tutor replacement in one transaction |
| `courseService.remove` | `DELETE FROM courses WHERE id = ?` (or `UPDATE ... SET deleted_at` for bought courses) |

All values go through `mysql2` placeholders, so request data is never concatenated into SQL.

## Testing with Postman

1. Open Postman → **Import** → choose [`postman/edu-course-api.postman_collection.json`](postman/edu-course-api.postman_collection.json).
2. Make sure the API runs (`npm run dev`) on a freshly set up database (`npm run db:setup -- --reset`).
3. Open the collection → **Run** to execute all 15 requests in order. Each request has tests (status code
   and response body); request 8 saves the id of the new course for requests 10–14.

The collection variable `baseUrl` is `http://localhost:3000`; change it if you use another port.

## Project structure

```
backend/
├── postman/                  # Postman collection with tests
├── scripts/
│   ├── setup-db.js           # npm run db:setup
│   └── seed-data.js          # sample rows (same courses as the frontend)
└── src/
    ├── config/db.js          # mysql2 connection pool + transactions
    ├── controllers/          # read the request, send the response
    ├── middlewares/          # 404 and error handler (maps MySQL errors to HTTP)
    ├── routes/               # /course, /category
    ├── services/             # SQL queries (SELECT, INSERT, UPDATE, DELETE)
    ├── validators/           # request body / id validation
    ├── app.js                # Express app
    └── server.js             # starts the server after checking the database
```
