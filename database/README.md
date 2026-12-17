# Database Edu Course — Mission Intermediate Back End 1A

Database design for the Edu Course (videobelajar) website, based on the Figma design and the
features built in the frontend of this repository. Target RDBMS: **MySQL 8.0** (InnoDB, utf8mb4).

## Deliverables

| File | What it is |
| ---- | ---------- |
| [`docs/dokumentasi-skema-database.pdf`](docs/dokumentasi-skema-database.pdf) | Schema documentation following the FSD-20 template: naming convention, tables & relations, data type justification per column, indexing strategy |
| [`erd/erd-edu-course.png`](erd/erd-edu-course.png) | Entity Relationship Diagram (also as [`.pdf`](erd/erd-edu-course.pdf)) |
| [`erd/erd-edu-course.drawio`](erd/erd-edu-course.drawio) | The same ERD as an editable [draw.io](https://app.diagrams.net) file |
| [`schema.sql`](schema.sql) | `CREATE DATABASE` + `CREATE TABLE` script with primary keys, foreign keys, indexes and CHECK constraints |

## Tables

17 tables in four groups:

- **Pengguna:** `users`
- **Katalog Kelas:** `categories`, `tutors`, `courses`, `course_tutors`
- **Pembelajaran / Kelas Saya:** `course_modules`, `materials`, `pretests`, `questions`, `question_options`, `enrollments`, `material_progress`, `quiz_attempts`
- **Transaksi & Ulasan:** `orders`, `payment_methods`, `payments`, `reviews`

## Using the schema

```bash
mysql -u root -p < database/schema.sql
```

It creates the `edu_course` database and every table in dependency order.

## Regenerating the files

All files are generated from one model, [`scripts/model.mjs`](scripts/model.mjs), so the SQL, ERD and
documentation always match. After changing the model:

```bash
npm run db:build          # everything
node database/scripts/build.mjs sql    # only schema.sql
node database/scripts/build.mjs erd    # only the ERD
node database/scripts/build.mjs docs   # only the PDF documentation
```

The build first validates the model (naming convention, FK types equal to the parent PK, every FK
indexed, MySQL CHECK/foreign key rules). Rendering the ERD and the PDF uses Google Chrome; set
`CHROME_PATH` if Chrome is not in its default Windows location. The ERD layout uses
[elkjs](https://github.com/kieler/elkjs), loaded from jsDelivr.
