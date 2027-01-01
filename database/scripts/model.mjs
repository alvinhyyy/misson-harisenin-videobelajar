// Single source of truth for the Edu Course database (MySQL 8 / InnoDB).
// build.mjs turns this model into schema.sql, the ERD (Mermaid) and the documentation.

const ts = (name, reason) => ({ name, type: 'DATETIME', nullable: false, default: 'CURRENT_TIMESTAMP', reason })

const timestamps = () => [
  ts('created_at', 'Waktu data dibuat. DATETIME dipilih (bukan TIMESTAMP) agar rentang nilainya sampai tahun 9999 (tidak terkena batas 2038) dan tidak dikonversi zona waktu oleh server; aplikasi menyimpan waktu dalam UTC.'),
  {
    name: 'updated_at',
    type: 'DATETIME',
    nullable: false,
    default: 'CURRENT_TIMESTAMP',
    onUpdate: 'CURRENT_TIMESTAMP',
    reason: 'Waktu terakhir data diubah, diperbarui otomatis oleh MySQL (ON UPDATE CURRENT_TIMESTAMP).',
  },
]

const fk = (table, { onDelete = 'RESTRICT', cardinality = '1 : N', label, explanation, enforced = true } = {}) => ({
  table,
  column: 'id',
  onDelete,
  cardinality,
  label,
  explanation,
  enforced,
})

export const meta = {
  title: 'Dokumentasi Skema Database Edu Course (videobelajar)',
  mission: 'Mission Intermediate Back End 1A',
  rdbms: 'MySQL 8.0 (storage engine InnoDB, charset utf8mb4, collation utf8mb4_unicode_ci)',
  database: 'edu_course',
}

// Entities given in the brief and the tables that implement them
export const entityMap = [
  { entity: 'User', tables: ['users'] },
  { entity: 'Produk/Kelas', tables: ['courses'] },
  { entity: 'Kategori Kelas', tables: ['categories'] },
  { entity: 'Tutor', tables: ['tutors', 'course_tutors'] },
  { entity: 'Modul Kelas', tables: ['course_modules'] },
  { entity: 'Material (Rangkuman, Video, Quiz)', tables: ['materials', 'questions', 'question_options'] },
  { entity: 'Pretest', tables: ['pretests', 'questions', 'question_options'] },
  { entity: 'Kelas Saya', tables: ['enrollments', 'material_progress', 'quiz_attempts'] },
  { entity: 'Order', tables: ['orders'] },
  { entity: 'Pembayaran', tables: ['payments', 'payment_methods'] },
  { entity: 'Review', tables: ['reviews'] },
]

export const tables = [
  {
    name: 'users',
    group: 'user',
    description: 'Akun pengguna (siswa/admin) yang mendaftar, login, membeli, dan mengikuti kelas.',
    columns: [
      { name: 'id', type: 'BIGINT UNSIGNED', pk: true, autoIncrement: true, reason: 'Jumlah pengguna bisa mencapai jutaan dan id-nya menjadi FK di tabel transaksi bervolume besar (orders, enrollments, reviews). BIGINT UNSIGNED (8 byte, s.d. 1,8 x 10^19) mencegah kehabisan id.' },
      { name: 'full_name', type: 'VARCHAR(100)', nullable: false, reason: 'Nama lengkap di form daftar & profil. 100 karakter cukup untuk nama Indonesia terpanjang; VARCHAR hanya memakai ruang sesuai panjang isi.' },
      { name: 'username', type: 'VARCHAR(30)', nullable: false, unique: true, reason: "Nama unik akun (huruf, angka, titik, garis bawah; 3-30 karakter) yang dikirim saat register. 30 karakter cukup untuk handle pendek dan mudah diingat." },
      { name: 'email', type: 'VARCHAR(254)', nullable: false, unique: true, reason: 'Identitas login. Panjang maksimal alamat email menurut RFC 5321 adalah 254 karakter.' },
      { name: 'phone_country_code', type: 'VARCHAR(5)', nullable: false, default: "'+62'", reason: "Kode negara dari dropdown No. HP (mis. '+62'). Disimpan sebagai teks karena memuat tanda '+'; maksimal 4 digit + tanda '+'." },
      { name: 'phone_number', type: 'VARCHAR(15)', nullable: true, reason: 'Nomor HP tanpa kode negara; opsional saat register (payload wajib hanya fullname, username, email, password). Teks (bukan angka) agar angka 0 di depan tidak hilang; standar E.164 membatasi nomor telepon maksimal 15 digit.' },
      { name: 'password_hash', type: 'CHAR(60)', nullable: true, reason: 'Hash bcrypt selalu tepat 60 karakter sehingga CHAR (panjang tetap) lebih efisien. NULL untuk akun yang hanya login dengan Google.' },
      { name: 'google_id', type: 'VARCHAR(64)', nullable: true, unique: true, reason: "ID akun Google untuk fitur 'Masuk dengan Google'. NULL bila pengguna daftar lewat email & password." },
      { name: 'avatar_url', type: 'VARCHAR(500)', nullable: true, reason: "URL foto profil ('Ganti Foto Profil'); file disimpan di object storage, database cukup menyimpan URL-nya. 500 karakter cukup untuk URL CDN bertanda tangan." },
      { name: 'role', type: "ENUM('student','admin')", nullable: false, default: "'student'", reason: 'Hak akses. Nilainya sedikit dan tetap, ENUM hanya butuh 1 byte dan menolak nilai di luar daftar.' },
      { name: 'is_active', type: 'BOOLEAN', nullable: false, default: 'TRUE', reason: 'Akun dinonaktifkan alih-alih dihapus agar riwayat order & review tetap utuh. BOOLEAN = TINYINT(1), 1 byte.' },
      { name: 'email_verified_at', type: 'DATETIME', nullable: true, reason: 'Waktu email diverifikasi; NULL berarti belum terverifikasi. Satu kolom waktu sekaligus berfungsi sebagai penanda boolean.' },
      { name: 'verification_token', type: 'CHAR(36)', nullable: true, unique: true, reason: 'Token UUID v4 (selalu 36 karakter) yang dikirim lewat email setelah register. Dicari saat GET /verify-email lalu dikosongkan (NULL) begitu email terverifikasi.' },
      ...timestamps(),
    ],
    checks: [{ name: 'chk_users_login_method', expr: 'password_hash IS NOT NULL OR google_id IS NOT NULL', reason: 'Setiap akun harus punya minimal satu cara login.' }],
    indexes: [
      { name: 'uq_users_email', columns: ['email'], unique: true, reason: 'Login dan pengecekan email terdaftar selalu mencari berdasarkan email (WHERE email = ?); sekaligus mencegah email ganda.' },
      { name: 'uq_users_username', columns: ['username'], unique: true, reason: 'Mencegah username ganda dan mempercepat pengecekan username saat register.' },
      { name: 'uq_users_verification_token', columns: ['verification_token'], unique: true, reason: 'GET /verify-email mencari user berdasarkan token (WHERE verification_token = ?). UNIQUE mengizinkan banyak NULL untuk akun yang sudah terverifikasi.' },
      { name: 'uq_users_google_id', columns: ['google_id'], unique: true, reason: "Login Google mencari user berdasarkan google_id. Index UNIQUE di MySQL mengizinkan banyak NULL, jadi akun non-Google tidak bentrok." },
    ],
  },
  {
    name: 'categories',
    group: 'catalog',
    description: 'Kategori/bidang studi kelas (Pemasaran, Desain, Pengembangan Diri, Bisnis, Digital & Teknologi).',
    columns: [
      { name: 'id', type: 'SMALLINT UNSIGNED', pk: true, autoIncrement: true, reason: 'Jumlah kategori hanya puluhan. SMALLINT UNSIGNED (2 byte, s.d. 65.535) lebih hemat daripada INT/BIGINT, termasuk di kolom FK courses.category_id.' },
      { name: 'name', type: 'VARCHAR(50)', nullable: false, unique: true, reason: "Nama kategori di tab beranda & filter 'Bidang Studi'; nama terpanjang ('Digital & Teknologi') jauh di bawah 50 karakter." },
      { name: 'slug', type: 'VARCHAR(60)', nullable: false, unique: true, reason: "Versi URL-friendly dari nama (mis. 'pengembangan-diri') untuk breadcrumb dan filter di URL." },
      ...timestamps(),
    ],
    indexes: [
      { name: 'uq_categories_name', columns: ['name'], unique: true, reason: 'Mencegah kategori ganda.' },
      { name: 'uq_categories_slug', columns: ['slug'], unique: true, reason: 'Halaman/filter kategori mencari berdasarkan slug di URL (WHERE slug = ?).' },
    ],
  },
  {
    name: 'tutors',
    group: 'catalog',
    description: "Pengajar kelas yang tampil di kartu kelas dan bagian 'Belajar bersama Tutor Profesional'.",
    columns: [
      { name: 'id', type: 'INT UNSIGNED', pk: true, autoIncrement: true, reason: 'Jumlah tutor ribuan, bukan jutaan. INT UNSIGNED (4 byte, s.d. 4,29 miliar) sudah sangat longgar dan separuh ukuran BIGINT.' },
      { name: 'user_id', type: 'BIGINT UNSIGNED', nullable: true, unique: true, fk: fk('users', { onDelete: 'SET NULL', cardinality: '1 : 0..1', label: 'memiliki profil tutor', explanation: 'Seorang user bisa (opsional) memiliki satu profil tutor jika tutor diberi akun login. NULL bila tutor hanya data tampilan.' }), reason: 'Tipe harus sama dengan users.id. NULL karena tidak semua tutor punya akun; UNIQUE agar satu akun hanya untuk satu profil tutor.' },
      { name: 'full_name', type: 'VARCHAR(100)', nullable: false, reason: "Nama tutor (mis. 'Jenna Ortega'); konsisten dengan users.full_name." },
      { name: 'job_title', type: 'VARCHAR(100)', nullable: false, reason: "Jabatan tutor (mis. 'Senior Accountant')." },
      { name: 'company', type: 'VARCHAR(100)', nullable: true, reason: "Tempat kerja (mis. 'Gojek'); opsional." },
      { name: 'bio', type: 'TEXT', nullable: true, reason: 'Deskripsi pengalaman tutor; panjangnya bebas (paragraf), TEXT menampung s.d. 64 KB tanpa membebani baris utama.' },
      { name: 'avatar_url', type: 'VARCHAR(500)', nullable: true, reason: 'URL foto tutor di object storage.' },
      ...timestamps(),
    ],
    indexes: [
      { name: 'uq_tutors_user_id', columns: ['user_id'], unique: true, reason: 'Menjamin relasi 1:0..1 ke users dan mempercepat pencarian profil tutor dari akun yang login.' },
    ],
  },
  {
    name: 'courses',
    group: 'catalog',
    description: 'Produk/kelas yang dijual: data kartu kelas, halaman detail, harga & diskon.',
    columns: [
      { name: 'id', type: 'INT UNSIGNED', pk: true, autoIncrement: true, reason: 'Katalog kelas paling banyak puluhan ribu. INT UNSIGNED cukup dan lebih kecil di setiap FK (orders, enrollments, reviews).' },
      { name: 'category_id', type: 'SMALLINT UNSIGNED', nullable: false, fk: fk('categories', { label: 'mengelompokkan', explanation: 'Satu kategori memiliki banyak kelas; setiap kelas wajib masuk satu kategori.' }), reason: 'Tipe sama dengan categories.id (SMALLINT UNSIGNED).' },
      { name: 'title', type: 'VARCHAR(150)', nullable: false, reason: "Judul kelas (mis. 'Gapai Karier Impianmu sebagai Seorang UI/UX Designer & Product Manager.'). 150 karakter cukup untuk judul panjang." },
      { name: 'slug', type: 'VARCHAR(180)', nullable: false, unique: true, reason: 'Judul versi URL untuk halaman detail; lebih panjang dari title karena ditambah akhiran unik bila judul sama.' },
      { name: 'short_description', type: 'VARCHAR(255)', nullable: false, reason: 'Ringkasan 2 baris di kartu kelas; dibatasi 255 agar tampilan kartu konsisten.' },
      { name: 'description', type: 'TEXT', nullable: false, reason: "Deskripsi lengkap di bagian 'Deskripsi' halaman detail (beberapa paragraf)." },
      { name: 'thumbnail_url', type: 'VARCHAR(500)', nullable: false, reason: 'URL gambar kartu/hero kelas di object storage.' },
      { name: 'price', type: 'INT UNSIGNED', nullable: false, reason: 'Harga jual dalam Rupiah. Rupiah tidak memakai sen, jadi bilangan bulat cukup dan bebas galat pembulatan float; INT UNSIGNED menampung s.d. Rp4,29 miliar dengan 4 byte (DECIMAL(12,2) butuh 6 byte).' },
      { name: 'original_price', type: 'INT UNSIGNED', nullable: true, reason: "Harga coret sebelum diskon (mis. Rp500K). NULL bila tidak sedang diskon; persen 'Diskon 50%' dihitung dari kolom ini, tidak perlu disimpan." },
      { name: 'discount_ends_at', type: 'DATETIME', nullable: true, reason: "Batas promo untuk teks 'Penawaran spesial tersisa 2 hari lagi!'. NULL jika tidak ada batas." },
      { name: 'language', type: 'VARCHAR(30)', nullable: false, default: "'Bahasa Indonesia'", reason: "Bahasa pengantar di kartu ringkasan kelas." },
      { name: 'total_duration_minutes', type: 'SMALLINT UNSIGNED', nullable: false, default: '0', reason: 'Total durasi materi untuk filter Durasi (<4 jam, 4-8 jam, >8 jam). SMALLINT UNSIGNED menampung s.d. 65.535 menit (±1.092 jam), jauh di atas kelas terpanjang.' },
      { name: 'rating_avg', type: 'DECIMAL(2,1)', nullable: false, default: '0.0', reason: "Rata-rata rating (mis. 3.5) yang di-cache dari tabel reviews agar katalog bisa diurutkan 'Rating Tertinggi' tanpa AVG() setiap query. DECIMAL(2,1) menyimpan 0.0-9.9 secara presisi dalam 2 byte." },
      { name: 'rating_count', type: 'INT UNSIGNED', nullable: false, default: '0', reason: "Jumlah review untuk teks '3.5 (86)'; di-cache bersama rating_avg." },
      { name: 'is_published', type: 'BOOLEAN', nullable: false, default: 'FALSE', reason: 'Kelas baru disimpan sebagai draft dan baru tampil di katalog setelah dipublikasikan.' },
      ...timestamps(),
      { name: 'deleted_at', type: 'DATETIME', nullable: true, reason: 'Soft delete: kelas yang dihapus disembunyikan, tetapi barisnya tetap ada karena masih dirujuk orders & enrollments (riwayat pembelian tidak boleh hilang).' },
    ],
    checks: [
      { name: 'chk_courses_original_price', expr: 'original_price IS NULL OR original_price > price', reason: 'Harga coret harus lebih besar dari harga jual.' },
      { name: 'chk_courses_rating_avg', expr: 'rating_avg BETWEEN 0 AND 5', reason: 'Rating berada pada skala 0-5.' },
    ],
    indexes: [
      { name: 'uq_courses_slug', columns: ['slug'], unique: true, reason: 'Halaman detail kelas dibuka lewat slug (WHERE slug = ?).' },
      { name: 'idx_courses_category_id', columns: ['category_id'], reason: "Index pada FK: mempercepat JOIN ke categories dan filter tab/checkbox kategori (WHERE category_id IN (...))." },
      { name: 'idx_courses_published_created', columns: ['is_published', 'deleted_at', 'created_at'], reason: 'Query utama beranda & katalog: WHERE is_published = TRUE AND deleted_at IS NULL ORDER BY created_at DESC. Kolom filter kesamaan di depan, kolom urutan di belakang sehingga sorting memakai index.' },
      { name: 'idx_courses_price', columns: ['price'], reason: "Filter rentang harga dan urutan 'Harga Rendah/Tinggi' (WHERE price BETWEEN ? AND ? / ORDER BY price)." },
      { name: 'idx_courses_rating_avg', columns: ['rating_avg'], reason: "Urutan 'Rating Tertinggi/Terendah' di katalog." },
    ],
  },
  {
    name: 'course_tutors',
    group: 'catalog',
    junction: true,
    description: "Tabel penghubung (junction) relasi many-to-many kelas dengan tutor; satu kelas bisa diajar beberapa tutor ('Belajar bersama Tutor Profesional').",
    columns: [
      { name: 'course_id', type: 'INT UNSIGNED', pk: true, nullable: false, fk: fk('courses', { onDelete: 'CASCADE', label: 'diajar oleh', explanation: 'Bagian dari relasi M:N courses-tutors. Baris penghubung ikut terhapus bila kelas dihapus permanen.' }), reason: 'Tipe sama dengan courses.id; bagian dari composite primary key.' },
      { name: 'tutor_id', type: 'INT UNSIGNED', pk: true, nullable: false, fk: fk('tutors', { onDelete: 'CASCADE', label: 'mengajar', explanation: 'Bagian dari relasi M:N courses-tutors.' }), reason: 'Tipe sama dengan tutors.id; bagian dari composite primary key.' },
      { name: 'is_primary', type: 'BOOLEAN', nullable: false, default: 'FALSE', reason: 'Menandai tutor utama yang tampil di kartu kelas.' },
      { name: 'sort_order', type: 'TINYINT UNSIGNED', nullable: false, default: '1', reason: 'Urutan tampil tutor di halaman detail; satu kelas tidak mungkin punya lebih dari 255 tutor, jadi 1 byte cukup.' },
    ],
    indexes: [
      { name: 'idx_course_tutors_tutor_id', columns: ['tutor_id'], reason: 'Primary key (course_id, tutor_id) sudah melayani pencarian tutor per kelas, tetapi tidak bisa dipakai untuk arah sebaliknya (daftar kelas milik seorang tutor) karena tutor_id bukan kolom terdepan. Index ini menutup arah tersebut.' },
    ],
  },
  {
    name: 'course_modules',
    group: 'learning',
    description: "Modul/bab di dalam kelas (mis. 'Introduction to HR') yang tampil di 'Daftar Modul' dan 'Kamu akan Mempelajari'.",
    columns: [
      { name: 'id', type: 'INT UNSIGNED', pk: true, autoIncrement: true, reason: 'Puluhan modul per kelas x puluhan ribu kelas masih jauh di bawah batas INT UNSIGNED.' },
      { name: 'course_id', type: 'INT UNSIGNED', nullable: false, fk: fk('courses', { onDelete: 'CASCADE', label: 'terdiri dari', explanation: 'Satu kelas terdiri dari banyak modul; modul tidak berarti tanpa kelasnya sehingga ikut terhapus (CASCADE).' }), reason: 'Tipe sama dengan courses.id.' },
      { name: 'title', type: 'VARCHAR(150)', nullable: false, reason: 'Judul modul/bab.' },
      { name: 'sort_order', type: 'SMALLINT UNSIGNED', nullable: false, reason: 'Urutan modul di dalam kelas; SMALLINT cukup untuk ratusan modul.' },
      ...timestamps(),
    ],
    indexes: [
      { name: 'uq_course_modules_course_order', columns: ['course_id', 'sort_order'], unique: true, reason: 'Query daftar modul: WHERE course_id = ? ORDER BY sort_order dilayani langsung oleh index ini; UNIQUE mencegah dua modul di urutan yang sama. Karena course_id di posisi terdepan, index ini juga berfungsi sebagai index FK.' },
    ],
  },
  {
    name: 'materials',
    group: 'learning',
    description: 'Materi di dalam modul. Satu tabel untuk tiga jenis materi (video, rangkuman, quiz) yang dibedakan kolom type.',
    columns: [
      { name: 'id', type: 'INT UNSIGNED', pk: true, autoIncrement: true, reason: 'Ratusan materi per kelas masih sangat jauh dari batas INT UNSIGNED.' },
      { name: 'module_id', type: 'INT UNSIGNED', nullable: false, fk: fk('course_modules', { onDelete: 'CASCADE', label: 'berisi', explanation: 'Satu modul berisi banyak materi; materi ikut terhapus bersama modulnya.' }), reason: 'Tipe sama dengan course_modules.id.' },
      { name: 'type', type: "ENUM('video','summary','quiz')", nullable: false, reason: 'Jenis materi (Video, Rangkuman, Quiz) menentukan ikon & tampilan. Daftar nilainya tetap, ENUM 1 byte dan tervalidasi otomatis.' },
      { name: 'title', type: 'VARCHAR(150)', nullable: false, reason: "Judul materi (mis. 'Video: Introduction to HR')." },
      { name: 'description', type: 'TEXT', nullable: true, reason: 'Penjelasan di bawah video/rangkuman; opsional dan bisa panjang.' },
      { name: 'video_url', type: 'VARCHAR(500)', nullable: true, reason: 'Diisi hanya untuk type = video.' },
      { name: 'file_url', type: 'VARCHAR(500)', nullable: true, reason: "File rangkuman untuk tombol 'Download Rangkuman'; diisi untuk type = summary." },
      { name: 'duration_minutes', type: 'SMALLINT UNSIGNED', nullable: true, reason: "Durasi materi ('12 Menit'); SMALLINT cukup, NULL untuk quiz." },
      { name: 'passing_score', type: 'TINYINT UNSIGNED', nullable: true, reason: 'Nilai minimal lulus quiz (0-100), cukup 1 byte. NULL untuk materi selain quiz.' },
      { name: 'sort_order', type: 'SMALLINT UNSIGNED', nullable: false, reason: 'Urutan materi di dalam modul (navigasi Sebelumnya/Selanjutnya).' },
      ...timestamps(),
    ],
    checks: [{ name: 'chk_materials_passing_score', expr: 'passing_score IS NULL OR passing_score <= 100', reason: 'Nilai kelulusan berada pada skala 0-100.' }],
    indexes: [
      { name: 'uq_materials_module_order', columns: ['module_id', 'sort_order'], unique: true, reason: 'Daftar materi per modul (WHERE module_id = ? ORDER BY sort_order) dan navigasi Sebelumnya/Selanjutnya; juga berfungsi sebagai index FK module_id.' },
    ],
  },
  {
    name: 'pretests',
    group: 'learning',
    description: 'Pretest di awal kelas (halaman Rules: durasi, syarat nilai, tombol Mulai Pre-Test).',
    columns: [
      { name: 'id', type: 'INT UNSIGNED', pk: true, autoIncrement: true, reason: 'Paling banyak satu pretest per kelas, mengikuti ukuran courses.id.' },
      { name: 'course_id', type: 'INT UNSIGNED', nullable: false, unique: true, fk: fk('courses', { onDelete: 'CASCADE', cardinality: '1 : 0..1', label: 'memiliki', explanation: 'Satu kelas memiliki paling banyak satu pretest (UNIQUE course_id); tidak semua kelas wajib punya pretest.' }), reason: 'Tipe sama dengan courses.id; UNIQUE mewujudkan relasi 1:0..1.' },
      { name: 'title', type: 'VARCHAR(150)', nullable: false, reason: "Judul pretest (mis. 'Pre-Test: Introduction to HR')." },
      { name: 'instructions', type: 'TEXT', nullable: true, reason: 'Teks aturan di halaman Rules.' },
      { name: 'duration_minutes', type: 'TINYINT UNSIGNED', nullable: false, reason: "Durasi ujian ('5 Menit'); ujian tidak mungkin lebih dari 255 menit, jadi 1 byte cukup." },
      { name: 'passing_score', type: 'TINYINT UNSIGNED', nullable: true, reason: "Syarat nilai kelulusan; NULL berarti tanpa syarat ('Syarat Nilai Kelulusan: -')." },
      ...timestamps(),
    ],
    checks: [{ name: 'chk_pretests_passing_score', expr: 'passing_score IS NULL OR passing_score <= 100', reason: 'Nilai kelulusan berada pada skala 0-100.' }],
    indexes: [
      { name: 'uq_pretests_course_id', columns: ['course_id'], unique: true, reason: 'Menjamin satu pretest per kelas dan mempercepat pengambilan pretest dari halaman kelas (WHERE course_id = ?).' },
    ],
  },
  {
    name: 'questions',
    group: 'learning',
    description: 'Soal pilihan ganda. Satu soal milik pretest ATAU materi bertipe quiz (dua FK opsional + CHECK).',
    columns: [
      { name: 'id', type: 'INT UNSIGNED', pk: true, autoIncrement: true, reason: '10-an soal per pretest/quiz; INT UNSIGNED longgar untuk seluruh katalog.' },
      { name: 'pretest_id', type: 'INT UNSIGNED', nullable: true, fk: fk('pretests', { onDelete: 'NO ACTION', label: 'berisi soal', explanation: 'Satu pretest berisi banyak soal. FK tanpa aksi CASCADE karena MySQL melarang referential action pada kolom yang dipakai CHECK constraint; soal dihapus aplikasi sebelum pretest.' }), reason: 'Tipe sama dengan pretests.id; NULL bila soal milik quiz.' },
      { name: 'material_id', type: 'INT UNSIGNED', nullable: true, fk: fk('materials', { onDelete: 'NO ACTION', label: 'berisi soal', explanation: 'Satu materi bertipe quiz berisi banyak soal (aturan FK sama dengan pretest_id).' }), reason: 'Tipe sama dengan materials.id; NULL bila soal milik pretest.' },
      { name: 'question_text', type: 'TEXT', nullable: false, reason: 'Teks pertanyaan bisa berupa paragraf panjang.' },
      { name: 'sort_order', type: 'SMALLINT UNSIGNED', nullable: false, reason: "Nomor soal di 'List Soal' (1-10)." },
      ...timestamps(),
    ],
    checks: [{ name: 'chk_questions_single_parent', expr: '(pretest_id IS NULL) <> (material_id IS NULL)', reason: 'Tepat satu induk: soal milik pretest atau milik quiz, tidak keduanya dan tidak kosong.' }],
    indexes: [
      { name: 'idx_questions_pretest_order', columns: ['pretest_id', 'sort_order'], reason: 'Memuat soal pretest berurutan (WHERE pretest_id = ? ORDER BY sort_order); juga index FK pretest_id.' },
      { name: 'idx_questions_material_order', columns: ['material_id', 'sort_order'], reason: 'Memuat soal quiz berurutan (WHERE material_id = ? ORDER BY sort_order); juga index FK material_id.' },
    ],
  },
  {
    name: 'question_options',
    group: 'learning',
    description: 'Pilihan jawaban untuk setiap soal beserta penanda jawaban benar.',
    columns: [
      { name: 'id', type: 'INT UNSIGNED', pk: true, autoIncrement: true, reason: '4 opsi per soal; INT UNSIGNED masih sangat longgar.' },
      { name: 'question_id', type: 'INT UNSIGNED', nullable: false, fk: fk('questions', { onDelete: 'CASCADE', label: 'memiliki', explanation: 'Satu soal memiliki banyak pilihan jawaban; ikut terhapus bersama soalnya.' }), reason: 'Tipe sama dengan questions.id.' },
      { name: 'option_text', type: 'VARCHAR(500)', nullable: false, reason: 'Teks pilihan jawaban; satu-dua kalimat, 500 karakter cukup.' },
      { name: 'is_correct', type: 'BOOLEAN', nullable: false, default: 'FALSE', reason: 'Penanda kunci jawaban untuk menghitung nilai.' },
      { name: 'sort_order', type: 'TINYINT UNSIGNED', nullable: false, reason: 'Urutan opsi (A-D); 1 byte cukup.' },
    ],
    indexes: [
      { name: 'uq_question_options_question_order', columns: ['question_id', 'sort_order'], unique: true, reason: 'Memuat opsi suatu soal berurutan dan mencegah urutan ganda; berfungsi juga sebagai index FK question_id.' },
    ],
  },
  {
    name: 'enrollments',
    group: 'learning',
    description: "Kelas Saya: kepemilikan kelas oleh user setelah pembayaran berhasil, beserta progres & sertifikat.",
    columns: [
      { name: 'id', type: 'BIGINT UNSIGNED', pk: true, autoIncrement: true, reason: 'Tabel transaksi yang tumbuh sebanyak (user x kelas dibeli); BIGINT agar aman jangka panjang.' },
      { name: 'user_id', type: 'BIGINT UNSIGNED', nullable: false, fk: fk('users', { label: 'mengikuti', explanation: 'Satu user mengikuti banyak kelas.' }), reason: 'Tipe sama dengan users.id.' },
      { name: 'course_id', type: 'INT UNSIGNED', nullable: false, fk: fk('courses', { label: 'diikuti', explanation: 'Satu kelas diikuti banyak user. Kombinasi user_id + course_id unik, sehingga enrollments juga menjadi jembatan M:N users-courses.' }), reason: 'Tipe sama dengan courses.id.' },
      { name: 'order_id', type: 'BIGINT UNSIGNED', nullable: true, unique: true, fk: fk('orders', { onDelete: 'SET NULL', cardinality: '1 : 0..1', label: 'menghasilkan', explanation: 'Order yang lunas menghasilkan tepat satu enrollment. NULL untuk akses tanpa pembelian (mis. diberikan admin).' }), reason: 'Tipe sama dengan orders.id; UNIQUE agar satu order tidak membuka kelas dua kali.' },
      { name: 'last_material_id', type: 'INT UNSIGNED', nullable: true, fk: fk('materials', { onDelete: 'SET NULL', label: 'terakhir dibuka', explanation: "Materi terakhir yang dibuka, untuk tombol 'Lanjutkan Pembelajaran'. Kembali NULL bila materinya dihapus." }), reason: 'Tipe sama dengan materials.id.' },
      { name: 'status', type: "ENUM('in_progress','completed')", nullable: false, default: "'in_progress'", reason: "Status untuk tab 'Sedang Berjalan' / 'Selesai'." },
      { name: 'progress_percent', type: 'TINYINT UNSIGNED', nullable: false, default: '0', reason: "Persentase progres ('Progres Kelas: 28%') di-cache dari material_progress; 0-100 cukup 1 byte." },
      { name: 'certificate_number', type: 'VARCHAR(40)', nullable: true, unique: true, reason: 'Nomor sertifikat unik yang terbit setelah kelas selesai; NULL selama belum selesai.' },
      { name: 'enrolled_at', type: 'DATETIME', nullable: false, default: 'CURRENT_TIMESTAMP', reason: 'Waktu kelas mulai dimiliki.' },
      { name: 'completed_at', type: 'DATETIME', nullable: true, reason: 'Waktu semua modul selesai; NULL selama berjalan.' },
      { name: 'updated_at', type: 'DATETIME', nullable: false, default: 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP', reason: 'Waktu terakhir progres berubah.' },
    ],
    checks: [{ name: 'chk_enrollments_progress', expr: 'progress_percent <= 100', reason: 'Persentase maksimal 100.' }],
    indexes: [
      { name: 'uq_enrollments_user_course', columns: ['user_id', 'course_id'], unique: true, reason: "Mencegah user memiliki kelas yang sama dua kali dan mempercepat cek 'sudah punya kelas ini?' (WHERE user_id = ? AND course_id = ?). Karena user_id terdepan, index ini juga melayani FK user_id." },
      { name: 'idx_enrollments_user_status', columns: ['user_id', 'status', 'enrolled_at'], reason: "Halaman Kelas Saya per tab: WHERE user_id = ? AND status = ? ORDER BY enrolled_at DESC." },
      { name: 'idx_enrollments_course_id', columns: ['course_id'], reason: 'Index FK course_id: menghitung jumlah siswa per kelas dan JOIN dari courses.' },
      { name: 'uq_enrollments_order_id', columns: ['order_id'], unique: true, reason: 'Satu order hanya menghasilkan satu enrollment; juga index FK order_id.' },
      { name: 'uq_enrollments_certificate_number', columns: ['certificate_number'], unique: true, reason: 'Verifikasi keaslian sertifikat berdasarkan nomornya.' },
      { name: 'idx_enrollments_last_material_id', columns: ['last_material_id'], reason: 'Index FK agar penghapusan materi (ON DELETE SET NULL) tidak memindai seluruh tabel.' },
    ],
  },
  {
    name: 'material_progress',
    group: 'learning',
    description: 'Catatan materi yang sudah diselesaikan user di suatu kelas (ikon centang di Daftar Modul).',
    columns: [
      { name: 'id', type: 'BIGINT UNSIGNED', pk: true, autoIncrement: true, reason: 'Volume terbesar (setiap user x setiap materi), sehingga BIGINT wajib.' },
      { name: 'enrollment_id', type: 'BIGINT UNSIGNED', nullable: false, fk: fk('enrollments', { onDelete: 'CASCADE', label: 'mencatat', explanation: 'Satu enrollment mencatat banyak materi selesai; ikut terhapus bila enrollment dihapus.' }), reason: 'Tipe sama dengan enrollments.id.' },
      { name: 'material_id', type: 'INT UNSIGNED', nullable: false, fk: fk('materials', { onDelete: 'CASCADE', label: 'diselesaikan', explanation: 'Satu materi diselesaikan oleh banyak enrollment.' }), reason: 'Tipe sama dengan materials.id.' },
      { name: 'completed_at', type: 'DATETIME', nullable: false, default: 'CURRENT_TIMESTAMP', reason: 'Waktu materi ditandai selesai.' },
    ],
    indexes: [
      { name: 'uq_material_progress_enrollment_material', columns: ['enrollment_id', 'material_id'], unique: true, reason: 'Satu materi hanya dicatat sekali per enrollment; query progres WHERE enrollment_id = ? memakai kolom terdepan (juga index FK).' },
      { name: 'idx_material_progress_material_id', columns: ['material_id'], reason: 'Index FK material_id untuk JOIN dan CASCADE saat materi dihapus.' },
    ],
  },
  {
    name: 'quiz_attempts',
    group: 'learning',
    description: 'Hasil pengerjaan pretest/quiz (Nilai, Soal, Benar, Salah, Tanggal) untuk halaman Congrats/Try Again.',
    columns: [
      { name: 'id', type: 'BIGINT UNSIGNED', pk: true, autoIncrement: true, reason: 'Setiap user bisa mengulang quiz berkali-kali; volume besar sehingga BIGINT.' },
      { name: 'enrollment_id', type: 'BIGINT UNSIGNED', nullable: false, fk: fk('enrollments', { onDelete: 'CASCADE', label: 'mengerjakan', explanation: 'Hanya user yang memiliki kelas (enrollment) yang bisa mengerjakan pretest/quiz kelas tersebut.' }), reason: 'Tipe sama dengan enrollments.id.' },
      { name: 'pretest_id', type: 'INT UNSIGNED', nullable: true, fk: fk('pretests', { onDelete: 'NO ACTION', label: 'dikerjakan', explanation: 'Satu pretest dikerjakan dalam banyak percobaan. FK tanpa aksi karena kolom ini dipakai CHECK constraint.' }), reason: 'Tipe sama dengan pretests.id; NULL bila percobaan untuk quiz.' },
      { name: 'material_id', type: 'INT UNSIGNED', nullable: true, fk: fk('materials', { onDelete: 'NO ACTION', label: 'dikerjakan', explanation: 'Satu quiz (materials.type = quiz) dikerjakan dalam banyak percobaan. FK tanpa aksi karena kolom ini dipakai CHECK constraint.' }), reason: 'Tipe sama dengan materials.id; NULL bila percobaan untuk pretest.' },
      { name: 'score', type: 'TINYINT UNSIGNED', nullable: false, reason: 'Nilai 0-100; 1 byte.' },
      { name: 'total_questions', type: 'TINYINT UNSIGNED', nullable: false, reason: "Jumlah soal ('Soal 10'); disimpan karena jumlah soal bisa berubah setelah percobaan." },
      { name: 'correct_answers', type: 'TINYINT UNSIGNED', nullable: false, reason: "Jumlah jawaban benar ('Benar 10'); jawaban salah = total_questions - correct_answers, tidak perlu disimpan." },
      { name: 'is_passed', type: 'BOOLEAN', nullable: false, reason: 'Hasil lulus/tidak (Congrats atau Try Again), dihitung terhadap passing_score saat itu.' },
      { name: 'started_at', type: 'DATETIME', nullable: false, default: 'CURRENT_TIMESTAMP', reason: 'Waktu mulai, untuk membatasi durasi ujian.' },
      { name: 'submitted_at', type: 'DATETIME', nullable: true, reason: "Waktu submit ('Tanggal Pretest'); NULL bila belum disubmit." },
    ],
    checks: [
      { name: 'chk_quiz_attempts_single_target', expr: '(pretest_id IS NULL) <> (material_id IS NULL)', reason: 'Tepat satu target: pretest atau quiz.' },
      { name: 'chk_quiz_attempts_score', expr: 'score <= 100 AND correct_answers <= total_questions', reason: 'Nilai dan jumlah jawaban benar konsisten.' },
    ],
    indexes: [
      { name: 'idx_quiz_attempts_enrollment_pretest', columns: ['enrollment_id', 'pretest_id', 'submitted_at'], reason: 'Mengambil percobaan terakhir pretest seorang siswa: WHERE enrollment_id = ? AND pretest_id = ? ORDER BY submitted_at DESC LIMIT 1. Juga index FK enrollment_id.' },
      { name: 'idx_quiz_attempts_enrollment_material', columns: ['enrollment_id', 'material_id', 'submitted_at'], reason: 'Sama seperti di atas untuk quiz materi.' },
      { name: 'idx_quiz_attempts_pretest_id', columns: ['pretest_id'], reason: 'Index FK pretest_id (statistik nilai per pretest).' },
      { name: 'idx_quiz_attempts_material_id', columns: ['material_id'], reason: 'Index FK material_id (statistik nilai per quiz).' },
    ],
  },
  {
    name: 'orders',
    group: 'payment',
    description: 'Pesanan pembelian kelas (Pesanan Saya: invoice, status, total).',
    columns: [
      { name: 'id', type: 'BIGINT UNSIGNED', pk: true, autoIncrement: true, reason: 'Tabel transaksi yang terus bertambah; BIGINT agar tidak pernah habis.' },
      { name: 'user_id', type: 'BIGINT UNSIGNED', nullable: false, fk: fk('users', { label: 'membuat', explanation: 'Satu user membuat banyak order. RESTRICT: riwayat transaksi tidak boleh ikut terhapus.' }), reason: 'Tipe sama dengan users.id.' },
      { name: 'course_id', type: 'INT UNSIGNED', nullable: false, fk: fk('courses', { label: 'dibeli lewat', explanation: 'Satu kelas dibeli lewat banyak order (satu order = satu kelas, sesuai alur Beli Sekarang).' }), reason: 'Tipe sama dengan courses.id.' },
      { name: 'invoice_number', type: 'VARCHAR(30)', nullable: false, unique: true, reason: "Nomor invoice yang tampil ke user (mis. 'HEL/VI/10062023'); memuat huruf dan '/', jadi teks." },
      { name: 'course_price', type: 'INT UNSIGNED', nullable: false, reason: 'Snapshot harga kelas saat dibeli. Harga di courses bisa berubah, tetapi nilai transaksi lama tidak boleh ikut berubah.' },
      { name: 'admin_fee', type: 'INT UNSIGNED', nullable: false, default: '0', reason: "'Biaya Admin' (mis. Rp7.000) dalam Rupiah bulat." },
      { name: 'total_amount', type: 'INT UNSIGNED', nullable: false, reason: "'Total Pembayaran' = course_price + admin_fee, disimpan agar laporan tidak perlu menghitung ulang." },
      { name: 'status', type: "ENUM('pending','paid','failed','expired','cancelled')", nullable: false, default: "'pending'", reason: "Status untuk tab Menunggu/Berhasil/Gagal dan badge 'Belum Bayar'. Siklus statusnya tetap, ENUM 1 byte." },
      { name: 'paid_at', type: 'DATETIME', nullable: true, reason: "'Waktu Pembayaran'; NULL selama belum lunas." },
      ...timestamps(),
    ],
    checks: [{ name: 'chk_orders_total', expr: 'total_amount = course_price + admin_fee', reason: 'Total selalu konsisten dengan rinciannya.' }],
    indexes: [
      { name: 'uq_orders_invoice_number', columns: ['invoice_number'], unique: true, reason: 'Invoice harus unik dan dicari langsung saat user membuka detail invoice.' },
      { name: 'idx_orders_user_status_created', columns: ['user_id', 'status', 'created_at'], reason: 'Halaman Pesanan Saya: WHERE user_id = ? [AND status = ?] ORDER BY created_at DESC. Leftmost prefix user_id juga melayani tab Semua Pesanan dan FK user_id.' },
      { name: 'idx_orders_course_id', columns: ['course_id'], reason: 'Index FK course_id: laporan penjualan per kelas & JOIN ke courses.' },
      { name: 'idx_orders_status_created', columns: ['status', 'created_at'], reason: "Job terjadwal yang mengubah order 'pending' yang kedaluwarsa menjadi 'expired' (WHERE status = 'pending' AND created_at < ?)." },
    ],
  },
  {
    name: 'payment_methods',
    group: 'payment',
    description: 'Daftar metode pembayaran (Transfer Bank, E-Wallet, Kartu Kredit/Debit).',
    columns: [
      { name: 'id', type: 'TINYINT UNSIGNED', pk: true, autoIncrement: true, reason: 'Hanya belasan metode pembayaran. TINYINT UNSIGNED (1 byte, s.d. 255) adalah tipe terkecil yang cukup.' },
      { name: 'code', type: 'VARCHAR(20)', nullable: false, unique: true, reason: "Kode internal yang dipakai aplikasi/payment gateway (mis. 'bca', 'ovo')." },
      { name: 'name', type: 'VARCHAR(50)', nullable: false, reason: "Nama tampilan (mis. 'Bank BCA', 'Shopee Pay')." },
      { name: 'type', type: "ENUM('bank_transfer','e_wallet','card')", nullable: false, reason: 'Kelompok accordion di halaman Metode Pembayaran.' },
      { name: 'va_prefix', type: 'VARCHAR(10)', nullable: true, reason: "Prefix nomor Virtual Account (mis. '11739'); NULL untuk metode tanpa VA." },
      { name: 'logo_url', type: 'VARCHAR(500)', nullable: true, reason: 'URL logo bank/e-wallet.' },
      { name: 'is_active', type: 'BOOLEAN', nullable: false, default: 'TRUE', reason: 'Menonaktifkan metode tanpa menghapusnya (masih dirujuk pembayaran lama).' },
      { name: 'sort_order', type: 'TINYINT UNSIGNED', nullable: false, default: '1', reason: 'Urutan tampil di dalam kelompoknya.' },
    ],
    indexes: [
      { name: 'uq_payment_methods_code', columns: ['code'], unique: true, reason: 'Aplikasi dan callback payment gateway mencari metode berdasarkan code.' },
      { name: 'idx_payment_methods_active_type', columns: ['is_active', 'type', 'sort_order'], reason: 'Menampilkan metode aktif per kelompok berurutan (WHERE is_active = TRUE ORDER BY type, sort_order). Tabel kecil, tetapi index ini membuat urutan tampil tidak perlu filesort.' },
    ],
  },
  {
    name: 'payments',
    group: 'payment',
    description: 'Percobaan pembayaran sebuah order. Mengganti metode pembayaran membuat baris payment baru.',
    columns: [
      { name: 'id', type: 'BIGINT UNSIGNED', pk: true, autoIncrement: true, reason: 'Bisa ada beberapa percobaan per order; volume transaksi besar sehingga BIGINT.' },
      { name: 'order_id', type: 'BIGINT UNSIGNED', nullable: false, fk: fk('orders', { onDelete: 'CASCADE', label: 'dibayar melalui', explanation: "Satu order bisa punya banyak percobaan pembayaran ('Ganti Metode Pembayaran'); yang berhasil hanya satu. Percobaan ikut terhapus bila order pending dibatalkan." }), reason: 'Tipe sama dengan orders.id.' },
      { name: 'payment_method_id', type: 'TINYINT UNSIGNED', nullable: false, fk: fk('payment_methods', { label: 'memakai', explanation: 'Satu metode pembayaran dipakai banyak pembayaran.' }), reason: 'Tipe sama dengan payment_methods.id (1 byte).' },
      { name: 'va_number', type: 'VARCHAR(30)', nullable: true, reason: "Nomor Virtual Account yang ditampilkan ('11739 081234567890'); teks karena memuat spasi/angka 0 di depan. NULL untuk kartu." },
      { name: 'reference_code', type: 'VARCHAR(64)', nullable: true, unique: true, reason: 'ID transaksi dari payment gateway untuk mencocokkan callback/notifikasi pembayaran.' },
      { name: 'amount', type: 'INT UNSIGNED', nullable: false, reason: 'Jumlah tagihan dalam Rupiah bulat (sama dengan orders.total_amount saat dibuat).' },
      { name: 'status', type: "ENUM('pending','success','failed','expired')", nullable: false, default: "'pending'", reason: 'Status percobaan pembayaran.' },
      { name: 'expires_at', type: 'DATETIME', nullable: false, reason: "Batas waktu bayar untuk hitung mundur 'Selesaikan pemesanan dalam 00:50:55'." },
      { name: 'paid_at', type: 'DATETIME', nullable: true, reason: 'Waktu konfirmasi lunas dari payment gateway.' },
      ...timestamps(),
    ],
    indexes: [
      { name: 'idx_payments_order_created', columns: ['order_id', 'created_at'], reason: 'Mengambil pembayaran terbaru suatu order (WHERE order_id = ? ORDER BY created_at DESC LIMIT 1); juga index FK order_id.' },
      { name: 'idx_payments_payment_method_id', columns: ['payment_method_id'], reason: 'Index FK untuk JOIN ke payment_methods dan laporan per metode.' },
      { name: 'uq_payments_reference_code', columns: ['reference_code'], unique: true, reason: 'Callback payment gateway mencari pembayaran berdasarkan reference_code; UNIQUE mencegah callback dobel memproses dua baris.' },
      { name: 'idx_payments_status_expires', columns: ['status', 'expires_at'], reason: "Job kedaluwarsa: WHERE status = 'pending' AND expires_at < NOW()." },
    ],
  },
  {
    name: 'reviews',
    group: 'payment',
    description: "Rating & ulasan kelas ('Tulis Review Terbaikmu!' dan bagian 'Rating dan Review').",
    columns: [
      { name: 'id', type: 'BIGINT UNSIGNED', pk: true, autoIncrement: true, reason: 'Bisa satu review per user per kelas, berpotensi jutaan baris.' },
      { name: 'user_id', type: 'BIGINT UNSIGNED', nullable: false, fk: fk('users', { label: 'menulis', explanation: 'Satu user menulis banyak review (satu per kelas).' }), reason: 'Tipe sama dengan users.id.' },
      { name: 'course_id', type: 'INT UNSIGNED', nullable: false, fk: fk('courses', { label: 'menerima', explanation: 'Satu kelas menerima banyak review.' }), reason: 'Tipe sama dengan courses.id.' },
      { name: 'rating', type: 'DECIMAL(2,1)', nullable: false, reason: 'Desain menampilkan rating setengah bintang (3.5). DECIMAL(2,1) menyimpan nilai persis tanpa galat float; dibatasi CHECK 1.0-5.0.' },
      { name: 'comment', type: 'TEXT', nullable: true, reason: "Isi ulasan ('Masukkan Review'); panjangnya bebas." },
      ...timestamps(),
    ],
    checks: [{ name: 'chk_reviews_rating', expr: 'rating BETWEEN 1.0 AND 5.0', reason: 'Rating di skala 1-5 bintang.' }],
    indexes: [
      { name: 'uq_reviews_user_course', columns: ['user_id', 'course_id'], unique: true, reason: 'Satu user hanya boleh satu review per kelas (diedit, bukan ditambah); juga index FK user_id.' },
      { name: 'idx_reviews_course_created', columns: ['course_id', 'created_at'], reason: "Menampilkan review terbaru di halaman detail kelas: WHERE course_id = ? ORDER BY created_at DESC; juga index FK course_id dan dipakai saat menghitung ulang rating_avg." },
    ],
  },
]

// Relations that are not a single foreign key (shown in the relation table and on the ERD notes)
export const manyToMany = [
  { parent: 'courses', child: 'tutors', through: 'course_tutors', explanation: 'Satu kelas bisa diajar beberapa tutor dan satu tutor bisa mengajar banyak kelas.' },
  { parent: 'users', child: 'courses', through: 'enrollments', explanation: 'Satu user memiliki banyak kelas dan satu kelas dimiliki banyak user (Kelas Saya). Tabel penghubungnya punya atribut sendiri (status, progres, sertifikat).' },
]

export const namingRules = [
  { object: 'Nama database', rule: 'snake_case, huruf kecil', example: 'edu_course' },
  { object: 'Nama tabel', rule: 'snake_case, bentuk jamak (plural), huruf kecil, bahasa Inggris', example: 'users, course_modules, payment_methods' },
  { object: 'Tabel penghubung (junction)', rule: '<tabel_induk_tunggal>_<tabel_anak_jamak>', example: 'course_tutors' },
  { object: 'Nama kolom', rule: 'snake_case, huruf kecil, deskriptif (tanpa singkatan ambigu)', example: 'full_name, invoice_number' },
  { object: 'Primary Key', rule: 'selalu bernama id; tipe integer UNSIGNED AUTO_INCREMENT yang ukurannya disesuaikan volume data. Pengecualian: tabel junction murni memakai composite PK dari dua FK', example: 'id, PRIMARY KEY (course_id, tutor_id)' },
  { object: 'Foreign Key', rule: '<nama_tabel_induk_tunggal>_id, tipe sama persis dengan PK induk', example: 'user_id, course_id, payment_method_id' },
  { object: 'Kolom boolean', rule: 'diawali prefix is_ / has_', example: 'is_active, is_published, is_correct' },
  { object: 'Kolom timestamp', rule: 'akhiran _at untuk waktu kejadian', example: 'created_at, paid_at, deleted_at' },
  { object: 'Kolom jumlah/ukuran', rule: 'akhiran satuan atau makna jelas', example: 'duration_minutes, progress_percent, total_amount' },
  { object: 'Kolom urutan', rule: 'sort_order', example: 'sort_order' },
  { object: 'Kolom unik (bukan PK)', rule: 'nama deskriptif, ditandai UNIQUE constraint', example: 'email, slug, invoice_number' },
  { object: 'Index biasa / composite', rule: 'idx_<tabel>_<kolom>', example: 'idx_orders_user_status_created' },
  { object: 'Unique index', rule: 'uq_<tabel>_<kolom>', example: 'uq_users_email' },
  { object: 'Constraint FK', rule: 'fk_<tabel_anak>_<tabel_induk>', example: 'fk_orders_users' },
  { object: 'Constraint CHECK', rule: 'chk_<tabel>_<aturan>', example: 'chk_reviews_rating' },
]

export const namingReasons = [
  'MySQL di Linux membedakan huruf besar/kecil pada nama tabel (lower_case_table_names = 0), sedangkan di Windows tidak. Memakai huruf kecil dan snake_case di semua objek membuat skema berperilaku sama di laptop developer (Windows) maupun server produksi (Linux), dan tidak perlu tanda kutip backtick.',
  "Nama tabel jamak menggambarkan bahwa tabel adalah kumpulan banyak baris (users = kumpulan user), sedangkan FK memakai bentuk tunggal + _id (user_id) yang dibaca sebagai 'id milik satu user'. Pola ini juga konvensi bawaan ORM Node.js seperti Sequelize, Prisma (dengan @@map) dan Knex, sehingga misi backend berikutnya tidak perlu konfigurasi nama tambahan.",
  'Pola <tabel>_id membuat relasi bisa dibaca tanpa membuka ERD: orders.user_id jelas merujuk users.id. Tipe FK yang selalu sama persis dengan PK induk juga wajib di InnoDB agar constraint bisa dibuat dan JOIN tidak memerlukan konversi tipe.',
  'Prefix is_/has_ untuk boolean dan akhiran _at untuk waktu membuat tipe dan makna kolom tertebak dari namanya. Nama created_at/updated_at juga langsung cocok dengan opsi underscored: true di Sequelize dan default Knex timestamps(), sehingga ORM tidak perlu pemetaan nama kolom.',
  'Nama constraint dan index yang eksplisit (fk_, uq_, idx_, chk_) membuat pesan error dan hasil EXPLAIN langsung menunjukkan aturan mana yang terlibat, dan memudahkan migrasi (DROP INDEX idx_...) dibanding nama otomatis dari MySQL.',
  'Bahasa Inggris dipakai untuk semua nama objek agar konsisten dengan kode aplikasi (React/Node.js) dan tidak bercampur bahasa; teks Indonesia hanya ada di data (isi kolom).',
]

export const relationNotes = [
  'Tabel junction course_tutors mewujudkan relasi many-to-many courses-tutors dengan composite primary key (course_id, tutor_id) yang sekaligus mencegah duplikasi pasangan. Ini satu-satunya pengecualian dari aturan PK bernama id, karena baris junction tidak pernah dirujuk tabel lain.',
  'enrollments (Kelas Saya) juga merupakan jembatan many-to-many users-courses, tetapi diberi PK id sendiri karena barisnya punya atribut (status, progres, sertifikat) dan dirujuk oleh material_progress serta quiz_attempts.',
  'Relasi opsional 1:0..1: tutors.user_id (tidak semua tutor punya akun), pretests.course_id (tidak semua kelas punya pretest) dan enrollments.order_id (akses kelas bisa diberikan tanpa order). Ketiganya diwujudkan dengan kolom FK + UNIQUE, bukan tabel terpisah, karena lebih sederhana dan tetap menjamin maksimal satu pasangan.',
  'questions dan quiz_attempts memakai dua FK opsional (pretest_id dan material_id) dengan CHECK "tepat satu terisi". Dipilih dibanding satu kolom polimorfik (owner_type + owner_id) karena FK sungguhan tetap dijaga database. Kolom yang dipakai CHECK tidak boleh punya ON DELETE CASCADE di MySQL, jadi penghapusannya diatur aplikasi.',
  'Material (Rangkuman, Video, Quiz) disimpan dalam satu tabel materials dengan kolom type (single table inheritance) karena ketiganya berbagi atribut utama (modul, judul, urutan, durasi) dan tampil dalam satu daftar berurutan di Daftar Modul. Kolom khusus jenis tertentu (video_url, file_url, passing_score) dibiarkan NULL untuk jenis lain.',
  'orders menyimpan snapshot harga (course_price, admin_fee, total_amount) dan payments dipisah dari orders (1:N) karena satu order bisa dibayar ulang dengan metode lain; hanya satu payment yang success.',
  'Aksi referensial: tabel "milik" induknya (course_modules, materials, question_options, material_progress) memakai ON DELETE CASCADE; data transaksi (orders, enrollments, reviews) memakai RESTRICT karena riwayat tidak boleh hilang. users dan courses tidak dihapus permanen (is_active / deleted_at).',
]

export const dataTypePrinciples = [
  'Right-sizing: ukuran integer disesuaikan perkiraan jumlah data, bukan disamaratakan BIGINT. TINYINT (1 byte) untuk payment_methods, SMALLINT (2 byte) untuk categories, INT (4 byte) untuk katalog (courses, tutors, materials) dan BIGINT (8 byte) untuk tabel transaksi yang tumbuh per user (orders, enrollments, reviews). PK yang lebih kecil juga mengecilkan setiap secondary index di InnoDB, karena setiap index menyimpan salinan PK.',
  'Semua id dan angka yang tidak mungkin negatif memakai UNSIGNED sehingga rentangnya dua kali lipat tanpa tambahan byte.',
  'Tentang contoh "INTEGER(16) vs INTEGER(8)": di MySQL 8 angka di dalam kurung pada tipe integer hanyalah display width (sudah deprecated) dan tidak mengubah kapasitas. Kapasitas ditentukan oleh jenisnya (TINYINT/SMALLINT/INT/BIGINT), sehingga pemilihan ukuran dilakukan lewat jenis tipe tersebut.',
  'Uang dalam Rupiah disimpan sebagai INT UNSIGNED (Rupiah tanpa sen), bukan FLOAT/DOUBLE yang bisa menimbulkan galat pembulatan.',
  'VARCHAR(n) untuk teks pendek dengan batas realistis, TEXT untuk teks panjang (deskripsi, bio, soal), CHAR(n) hanya untuk nilai yang panjangnya selalu tetap (hash bcrypt).',
  'ENUM untuk status/jenis dengan daftar nilai tetap (1 byte, tervalidasi otomatis). Jika daftar nilai sering berubah atau butuh atribut tambahan, dibuat tabel lookup (contoh: payment_methods).',
  'DATETIME untuk semua waktu (aman setelah 2038, tanpa konversi zona waktu otomatis); aplikasi menyimpan UTC.',
  'Charset utf8mb4 agar nama, ulasan, dan emoji tersimpan utuh.',
]

export const indexConsiderations = [
  'Primary key di InnoDB otomatis menjadi clustered index (data tabel diurutkan berdasarkan PK), sehingga tidak perlu index tambahan pada kolom id. PK AUTO_INCREMENT juga membuat penyisipan selalu di akhir dan tidak memecah halaman index.',
  'Setiap foreign key memiliki index. InnoDB mewajibkan index pada kolom FK (dan akan membuatnya otomatis bila tidak ada). Di skema ini index FK dibuat eksplisit dengan nama idx_/uq_, atau ditanggung oleh composite index yang kolom terdepannya adalah FK tersebut.',
  'Urutan kolom composite index mengikuti aturan leftmost prefix: kolom yang difilter dengan kesamaan (=) diletakkan di depan, kolom rentang/urutan (created_at, sort_order) di belakang. Contoh: idx_orders_user_status_created melayani WHERE user_id = ?, WHERE user_id = ? AND status = ?, dan ORDER BY created_at tanpa filesort.',
  'Index tidak dibuat untuk kolom yang jarang dipakai sebagai filter atau kardinalitasnya sangat rendah bila berdiri sendiri (mis. is_active di users), karena setiap index memperlambat INSERT/UPDATE dan memakan ruang.',
  "Pencarian kelas memakai WHERE ... LIKE '%kata%' sesuai arahan misi. Wildcard di depan tidak bisa memakai index B-tree, tetapi katalog hanya puluhan ribu baris dan sudah dipersempit oleh filter kategori/harga, jadi tidak dibuatkan index khusus.",
  'Kolom cache (courses.rating_avg, rating_count, enrollments.progress_percent) dipakai agar halaman daftar tidak menghitung AVG/COUNT setiap kali dibuka; nilainya diperbarui aplikasi saat ada review/progres baru.',
  'Index dievaluasi berkala dengan EXPLAIN / EXPLAIN ANALYZE terhadap query nyata dan sys.schema_unused_indexes; index yang tidak terpakai dihapus.',
]
