-- Dokumentasi Skema Database Edu Course (videobelajar)
-- Mission Intermediate Back End 1A
-- RDBMS: MySQL 8.0 (storage engine InnoDB, charset utf8mb4, collation utf8mb4_unicode_ci)
-- Generated from database/scripts/model.mjs; edit the model and run `npm run db:build` instead of editing this file.

CREATE DATABASE IF NOT EXISTS edu_course
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE edu_course;

-- Akun pengguna (siswa/admin) yang mendaftar, login, membeli, dan mengikuti kelas.
CREATE TABLE users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(254) NOT NULL,
  phone_country_code VARCHAR(5) NOT NULL DEFAULT '+62',
  phone_number VARCHAR(15) NOT NULL,
  password_hash CHAR(60) NULL,
  google_id VARCHAR(64) NULL,
  avatar_url VARCHAR(500) NULL,
  role ENUM('student','admin') NOT NULL DEFAULT 'student',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  email_verified_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  UNIQUE KEY uq_users_google_id (google_id),
  CONSTRAINT chk_users_login_method CHECK (password_hash IS NOT NULL OR google_id IS NOT NULL)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Akun pengguna (siswa/admin) yang mendaftar, login, membeli, dan mengikuti kelas.';

-- Kategori/bidang studi kelas (Pemasaran, Desain, Pengembangan Diri, Bisnis, Digital & Teknologi).
CREATE TABLE categories (
  id SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(50) NOT NULL,
  slug VARCHAR(60) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_categories_name (name),
  UNIQUE KEY uq_categories_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Kategori/bidang studi kelas (Pemasaran, Desain, Pengembangan Diri, Bisnis, Digital & Teknologi).';

-- Pengajar kelas yang tampil di kartu kelas dan bagian 'Belajar bersama Tutor Profesional'.
CREATE TABLE tutors (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NULL,
  full_name VARCHAR(100) NOT NULL,
  job_title VARCHAR(100) NOT NULL,
  company VARCHAR(100) NULL,
  bio TEXT NULL,
  avatar_url VARCHAR(500) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_tutors_user_id (user_id),
  CONSTRAINT fk_tutors_users FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Pengajar kelas yang tampil di kartu kelas dan bagian ''Belajar bersama Tutor Profesional''.';

-- Produk/kelas yang dijual: data kartu kelas, halaman detail, harga & diskon.
CREATE TABLE courses (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  category_id SMALLINT UNSIGNED NOT NULL,
  title VARCHAR(150) NOT NULL,
  slug VARCHAR(180) NOT NULL,
  short_description VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  thumbnail_url VARCHAR(500) NOT NULL,
  price INT UNSIGNED NOT NULL,
  original_price INT UNSIGNED NULL,
  discount_ends_at DATETIME NULL,
  language VARCHAR(30) NOT NULL DEFAULT 'Bahasa Indonesia',
  total_duration_minutes SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  rating_avg DECIMAL(2,1) NOT NULL DEFAULT 0.0,
  rating_count INT UNSIGNED NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_courses_slug (slug),
  KEY idx_courses_category_id (category_id),
  KEY idx_courses_published_created (is_published, deleted_at, created_at),
  KEY idx_courses_price (price),
  KEY idx_courses_rating_avg (rating_avg),
  FULLTEXT KEY ft_courses_title (title, short_description),
  CONSTRAINT fk_courses_categories FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE RESTRICT,
  CONSTRAINT chk_courses_original_price CHECK (original_price IS NULL OR original_price > price),
  CONSTRAINT chk_courses_rating_avg CHECK (rating_avg BETWEEN 0 AND 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Produk/kelas yang dijual: data kartu kelas, halaman detail, harga & diskon.';

-- Tabel penghubung (junction) relasi many-to-many kelas dengan tutor; satu kelas bisa diajar beberapa tutor ('Belajar bersama Tutor Profesional').
CREATE TABLE course_tutors (
  course_id INT UNSIGNED NOT NULL,
  tutor_id INT UNSIGNED NOT NULL,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order TINYINT UNSIGNED NOT NULL DEFAULT 1,
  PRIMARY KEY (course_id, tutor_id),
  KEY idx_course_tutors_tutor_id (tutor_id),
  CONSTRAINT fk_course_tutors_courses FOREIGN KEY (course_id) REFERENCES courses (id) ON DELETE CASCADE,
  CONSTRAINT fk_course_tutors_tutors FOREIGN KEY (tutor_id) REFERENCES tutors (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Tabel penghubung (junction) relasi many-to-many kelas dengan tutor; satu kelas bisa diajar beberapa tutor (''Belajar bersama Tutor Profesional'').';

-- Modul/bab di dalam kelas (mis. 'Introduction to HR') yang tampil di 'Daftar Modul' dan 'Kamu akan Mempelajari'.
CREATE TABLE course_modules (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  course_id INT UNSIGNED NOT NULL,
  title VARCHAR(150) NOT NULL,
  sort_order SMALLINT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_course_modules_course_order (course_id, sort_order),
  CONSTRAINT fk_course_modules_courses FOREIGN KEY (course_id) REFERENCES courses (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Modul/bab di dalam kelas (mis. ''Introduction to HR'') yang tampil di ''Daftar Modul'' dan ''Kamu akan Mempelajari''.';

-- Materi di dalam modul. Satu tabel untuk tiga jenis materi (video, rangkuman, quiz) yang dibedakan kolom type.
CREATE TABLE materials (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  module_id INT UNSIGNED NOT NULL,
  type ENUM('video','summary','quiz') NOT NULL,
  title VARCHAR(150) NOT NULL,
  description TEXT NULL,
  video_url VARCHAR(500) NULL,
  file_url VARCHAR(500) NULL,
  duration_minutes SMALLINT UNSIGNED NULL,
  passing_score TINYINT UNSIGNED NULL,
  sort_order SMALLINT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_materials_module_order (module_id, sort_order),
  CONSTRAINT fk_materials_course_modules FOREIGN KEY (module_id) REFERENCES course_modules (id) ON DELETE CASCADE,
  CONSTRAINT chk_materials_passing_score CHECK (passing_score IS NULL OR passing_score <= 100)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Materi di dalam modul. Satu tabel untuk tiga jenis materi (video, rangkuman, quiz) yang dibedakan kolom type.';

-- Pretest di awal kelas (halaman Rules: durasi, syarat nilai, tombol Mulai Pre-Test).
CREATE TABLE pretests (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  course_id INT UNSIGNED NOT NULL,
  title VARCHAR(150) NOT NULL,
  instructions TEXT NULL,
  duration_minutes TINYINT UNSIGNED NOT NULL,
  passing_score TINYINT UNSIGNED NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_pretests_course_id (course_id),
  CONSTRAINT fk_pretests_courses FOREIGN KEY (course_id) REFERENCES courses (id) ON DELETE CASCADE,
  CONSTRAINT chk_pretests_passing_score CHECK (passing_score IS NULL OR passing_score <= 100)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Pretest di awal kelas (halaman Rules: durasi, syarat nilai, tombol Mulai Pre-Test).';

-- Soal pilihan ganda. Satu soal milik pretest ATAU materi bertipe quiz (dua FK opsional + CHECK).
CREATE TABLE questions (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  pretest_id INT UNSIGNED NULL,
  material_id INT UNSIGNED NULL,
  question_text TEXT NOT NULL,
  sort_order SMALLINT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_questions_pretest_order (pretest_id, sort_order),
  KEY idx_questions_material_order (material_id, sort_order),
  CONSTRAINT fk_questions_pretests FOREIGN KEY (pretest_id) REFERENCES pretests (id),
  CONSTRAINT fk_questions_materials FOREIGN KEY (material_id) REFERENCES materials (id),
  CONSTRAINT chk_questions_single_parent CHECK ((pretest_id IS NULL) <> (material_id IS NULL))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Soal pilihan ganda. Satu soal milik pretest ATAU materi bertipe quiz (dua FK opsional + CHECK).';

-- Pilihan jawaban untuk setiap soal beserta penanda jawaban benar.
CREATE TABLE question_options (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  question_id INT UNSIGNED NOT NULL,
  option_text VARCHAR(500) NOT NULL,
  is_correct BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order TINYINT UNSIGNED NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_question_options_question_order (question_id, sort_order),
  CONSTRAINT fk_question_options_questions FOREIGN KEY (question_id) REFERENCES questions (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Pilihan jawaban untuk setiap soal beserta penanda jawaban benar.';

-- Pesanan pembelian kelas (Pesanan Saya: invoice, status, total).
CREATE TABLE orders (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  course_id INT UNSIGNED NOT NULL,
  invoice_number VARCHAR(30) NOT NULL,
  course_price INT UNSIGNED NOT NULL,
  admin_fee INT UNSIGNED NOT NULL DEFAULT 0,
  total_amount INT UNSIGNED NOT NULL,
  status ENUM('pending','paid','failed','expired','cancelled') NOT NULL DEFAULT 'pending',
  paid_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_orders_invoice_number (invoice_number),
  KEY idx_orders_user_status_created (user_id, status, created_at),
  KEY idx_orders_course_id (course_id),
  KEY idx_orders_status_created (status, created_at),
  CONSTRAINT fk_orders_users FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE RESTRICT,
  CONSTRAINT fk_orders_courses FOREIGN KEY (course_id) REFERENCES courses (id) ON DELETE RESTRICT,
  CONSTRAINT chk_orders_total CHECK (total_amount = course_price + admin_fee)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Pesanan pembelian kelas (Pesanan Saya: invoice, status, total).';

-- Kelas Saya: kepemilikan kelas oleh user setelah pembayaran berhasil, beserta progres & sertifikat.
CREATE TABLE enrollments (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  course_id INT UNSIGNED NOT NULL,
  order_id BIGINT UNSIGNED NULL,
  last_material_id INT UNSIGNED NULL,
  status ENUM('in_progress','completed') NOT NULL DEFAULT 'in_progress',
  progress_percent TINYINT UNSIGNED NOT NULL DEFAULT 0,
  certificate_number VARCHAR(40) NULL,
  enrolled_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at DATETIME NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_enrollments_user_course (user_id, course_id),
  KEY idx_enrollments_user_status (user_id, status, enrolled_at),
  KEY idx_enrollments_course_id (course_id),
  UNIQUE KEY uq_enrollments_order_id (order_id),
  UNIQUE KEY uq_enrollments_certificate_number (certificate_number),
  KEY idx_enrollments_last_material_id (last_material_id),
  CONSTRAINT fk_enrollments_users FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE RESTRICT,
  CONSTRAINT fk_enrollments_courses FOREIGN KEY (course_id) REFERENCES courses (id) ON DELETE RESTRICT,
  CONSTRAINT fk_enrollments_orders FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE SET NULL,
  CONSTRAINT fk_enrollments_materials FOREIGN KEY (last_material_id) REFERENCES materials (id) ON DELETE SET NULL,
  CONSTRAINT chk_enrollments_progress CHECK (progress_percent <= 100)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Kelas Saya: kepemilikan kelas oleh user setelah pembayaran berhasil, beserta progres & sertifikat.';

-- Catatan materi yang sudah diselesaikan user di suatu kelas (ikon centang di Daftar Modul).
CREATE TABLE material_progress (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  enrollment_id BIGINT UNSIGNED NOT NULL,
  material_id INT UNSIGNED NOT NULL,
  completed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_material_progress_enrollment_material (enrollment_id, material_id),
  KEY idx_material_progress_material_id (material_id),
  CONSTRAINT fk_material_progress_enrollments FOREIGN KEY (enrollment_id) REFERENCES enrollments (id) ON DELETE CASCADE,
  CONSTRAINT fk_material_progress_materials FOREIGN KEY (material_id) REFERENCES materials (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Catatan materi yang sudah diselesaikan user di suatu kelas (ikon centang di Daftar Modul).';

-- Hasil pengerjaan pretest/quiz (Nilai, Soal, Benar, Salah, Tanggal) untuk halaman Congrats/Try Again.
CREATE TABLE quiz_attempts (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  enrollment_id BIGINT UNSIGNED NOT NULL,
  pretest_id INT UNSIGNED NULL,
  material_id INT UNSIGNED NULL,
  score TINYINT UNSIGNED NOT NULL,
  total_questions TINYINT UNSIGNED NOT NULL,
  correct_answers TINYINT UNSIGNED NOT NULL,
  is_passed BOOLEAN NOT NULL,
  started_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  submitted_at DATETIME NULL,
  PRIMARY KEY (id),
  KEY idx_quiz_attempts_enrollment_pretest (enrollment_id, pretest_id, submitted_at),
  KEY idx_quiz_attempts_enrollment_material (enrollment_id, material_id, submitted_at),
  KEY idx_quiz_attempts_pretest_id (pretest_id),
  KEY idx_quiz_attempts_material_id (material_id),
  CONSTRAINT fk_quiz_attempts_enrollments FOREIGN KEY (enrollment_id) REFERENCES enrollments (id) ON DELETE CASCADE,
  CONSTRAINT fk_quiz_attempts_pretests FOREIGN KEY (pretest_id) REFERENCES pretests (id),
  CONSTRAINT fk_quiz_attempts_materials FOREIGN KEY (material_id) REFERENCES materials (id),
  CONSTRAINT chk_quiz_attempts_single_target CHECK ((pretest_id IS NULL) <> (material_id IS NULL)),
  CONSTRAINT chk_quiz_attempts_score CHECK (score <= 100 AND correct_answers <= total_questions)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Hasil pengerjaan pretest/quiz (Nilai, Soal, Benar, Salah, Tanggal) untuk halaman Congrats/Try Again.';

-- Daftar metode pembayaran (Transfer Bank, E-Wallet, Kartu Kredit/Debit).
CREATE TABLE payment_methods (
  id TINYINT UNSIGNED NOT NULL AUTO_INCREMENT,
  code VARCHAR(20) NOT NULL,
  name VARCHAR(50) NOT NULL,
  type ENUM('bank_transfer','e_wallet','card') NOT NULL,
  va_prefix VARCHAR(10) NULL,
  logo_url VARCHAR(500) NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order TINYINT UNSIGNED NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE KEY uq_payment_methods_code (code),
  KEY idx_payment_methods_active_type (is_active, type, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Daftar metode pembayaran (Transfer Bank, E-Wallet, Kartu Kredit/Debit).';

-- Percobaan pembayaran sebuah order. Mengganti metode pembayaran membuat baris payment baru.
CREATE TABLE payments (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_id BIGINT UNSIGNED NOT NULL,
  payment_method_id TINYINT UNSIGNED NOT NULL,
  va_number VARCHAR(30) NULL,
  reference_code VARCHAR(64) NULL,
  amount INT UNSIGNED NOT NULL,
  status ENUM('pending','success','failed','expired') NOT NULL DEFAULT 'pending',
  expires_at DATETIME NOT NULL,
  paid_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_payments_order_created (order_id, created_at),
  KEY idx_payments_payment_method_id (payment_method_id),
  UNIQUE KEY uq_payments_reference_code (reference_code),
  KEY idx_payments_status_expires (status, expires_at),
  CONSTRAINT fk_payments_orders FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE,
  CONSTRAINT fk_payments_payment_methods FOREIGN KEY (payment_method_id) REFERENCES payment_methods (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Percobaan pembayaran sebuah order. Mengganti metode pembayaran membuat baris payment baru.';

-- Rating & ulasan kelas ('Tulis Review Terbaikmu!' dan bagian 'Rating dan Review').
CREATE TABLE reviews (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  course_id INT UNSIGNED NOT NULL,
  rating DECIMAL(2,1) NOT NULL,
  comment TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_reviews_user_course (user_id, course_id),
  KEY idx_reviews_course_created (course_id, created_at),
  CONSTRAINT fk_reviews_users FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE RESTRICT,
  CONSTRAINT fk_reviews_courses FOREIGN KEY (course_id) REFERENCES courses (id) ON DELETE RESTRICT,
  CONSTRAINT chk_reviews_rating CHECK (rating BETWEEN 1.0 AND 5.0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Rating & ulasan kelas (''Tulis Review Terbaikmu!'' dan bagian ''Rating dan Review'').';
