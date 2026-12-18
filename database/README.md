# Database Edu Course — Mission Intermediate Back End 1A

Database design for the Edu Course (videobelajar) website, based on the Figma design and the
features built in the frontend of this repository. Target RDBMS: **MySQL 8.0** (InnoDB, utf8mb4).

The submitted files (documentation PDF, ERD and `schema.sql`) are not stored in this repository.
They are generated from one model, so run the build to get them.

## Generating the files

```bash
npm run db:build
```

| Output | What it is |
| ------ | ---------- |
| `database/docs/dokumentasi-skema-database.pdf` | Schema documentation following the FSD-20 template: naming convention, tables & relations, data type justification per column, indexing strategy |
| `database/erd/erd-edu-course.png` / `.pdf` | Entity Relationship Diagram |
| `database/erd/erd-edu-course.drawio` | The same ERD as an editable [draw.io](https://app.diagrams.net) file |
| `database/docs/dokumentasi-skema-database-slides.pdf` | The same documentation as a 16:9 slide deck (1440x810 pt) with a transparent background, laid over the bootcamp submission template |
| `database/schema.sql` | `CREATE DATABASE` + `CREATE TABLE` script with primary keys, foreign keys, indexes and CHECK constraints |

These outputs are listed in `.gitignore`. To build only one of them:

```bash
node database/scripts/build.mjs sql    # only schema.sql
node database/scripts/build.mjs erd    # only the ERD
node database/scripts/build.mjs docs   # only the PDF documentation (A4)
node database/scripts/build.mjs slides # only the slide deck
```

The build first validates [`scripts/model.mjs`](scripts/model.mjs) (naming convention, FK types equal
to the parent PK, every FK indexed, MySQL CHECK/foreign key rules). Rendering the ERD and the PDF uses
Google Chrome; set `CHROME_PATH` if Chrome is not in its default Windows location. The ERD layout uses
[elkjs](https://github.com/kieler/elkjs), loaded from jsDelivr.

## Tables

17 tables, 25 foreign keys and 42 secondary indexes in four groups:

- **Pengguna:** `users`
- **Katalog Kelas:** `categories`, `tutors`, `courses`, `course_tutors`
- **Pembelajaran / Kelas Saya:** `course_modules`, `materials`, `pretests`, `questions`, `question_options`, `enrollments`, `material_progress`, `quiz_attempts`
- **Transaksi & Ulasan:** `orders`, `payment_methods`, `payments`, `reviews`

## Using the schema

```bash
npm run db:build
mysql -u root -p < database/schema.sql
```

It creates the `edu_course` database and every table in dependency order. The schema has been run on
MySQL 8.0.46 with sample data covering the whole app flow, constraint checks and `EXPLAIN` on the main
queries.
