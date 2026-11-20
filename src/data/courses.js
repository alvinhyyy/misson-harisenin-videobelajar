export const ALL_CATEGORY = 'Semua Kelas'

export const courseCategories = ['Pemasaran', 'Desain', 'Pengembangan Diri', 'Bisnis']

export const categories = [ALL_CATEGORY, ...courseCategories]

export const thumbnailOptions = [
  { image: '/images/courses/card-1.jpg', imageAlt: 'Belajar menggunakan laptop di luar ruangan' },
  { image: '/images/courses/card-2.jpg', imageAlt: 'Menulis catatan di buku' },
  { image: '/images/courses/card-3.jpg', imageAlt: 'Menulis rumus pada lembar catatan' },
  { image: '/images/courses/card-4.jpg', imageAlt: 'Bekerja dengan laptop di meja' },
  { image: '/images/courses/card-5.jpg', imageAlt: 'Diskusi pekerjaan di dekat laptop' },
  { image: '/images/courses/card-6.jpg', imageAlt: 'Secangkir kopi dan buku catatan' },
  { image: '/images/courses/card-7.jpg', imageAlt: 'Peta dan kompas untuk belajar perjalanan' },
  { image: '/images/courses/card-8.jpg', imageAlt: 'Mencatat ide bersama rekan kerja' },
  { image: '/images/courses/card-9.jpg', imageAlt: 'Menulis di buku catatan dekat laptop' },
]

export const avatarOptions = Array.from({ length: 9 }, (_, index) => `/images/avatars/tutor-${index + 1}.png`)

export const DEFAULT_DESCRIPTION =
  'Mulai transformasi dengan instruktur profesional, harga yang terjangkau, dan kurikulum terbaik.'

const seeds = [
  {
    title: 'Big 4 Auditor Financial Analyst',
    category: 'Bisnis',
    instructor: { name: 'Jenna Ortega', role: 'Senior Accountant', company: 'Gojek' },
    price: 300000,
    originalPrice: null,
    rating: 3.5,
    reviews: 86,
    durationHours: 6,
  },
  {
    title: 'Digital Marketing untuk Pemula',
    category: 'Pemasaran',
    instructor: { name: 'Gregorius Edrik', role: 'Marketing Lead', company: 'Tokopedia' },
    price: 100000,
    originalPrice: 300000,
    rating: 4.5,
    reviews: 120,
    durationHours: 3,
  },
  {
    title: 'Analisis Data Keuangan dengan Excel',
    category: 'Bisnis',
    instructor: { name: 'Nadia Putri', role: 'Financial Analyst', company: 'Bank Mandiri' },
    price: 250000,
    originalPrice: 500000,
    rating: 4,
    reviews: 64,
    durationHours: 8,
  },
  {
    title: 'Gapai Karier Impianmu sebagai UI/UX Designer',
    category: 'Desain',
    instructor: { name: 'Jenna Ortega', role: 'Senior Product Designer', company: 'Gojek' },
    price: 250000,
    originalPrice: 500000,
    rating: 4.5,
    reviews: 210,
    durationHours: 12,
  },
  {
    title: 'Public Speaking yang Percaya Diri',
    category: 'Pengembangan Diri',
    instructor: { name: 'Raka Pratama', role: 'Professional Trainer', company: 'Rise' },
    price: 150000,
    originalPrice: null,
    rating: 3.5,
    reviews: 45,
    durationHours: 2,
  },
  {
    title: 'Content Marketing & Copywriting',
    category: 'Pemasaran',
    instructor: { name: 'Sinta Maharani', role: 'Content Strategist', company: 'Traveloka' },
    price: 300000,
    originalPrice: null,
    rating: 4,
    reviews: 73,
    durationHours: 5,
  },
  {
    title: 'Manajemen Waktu dan Produktivitas',
    category: 'Pengembangan Diri',
    instructor: { name: 'Dimas Arya', role: 'Career Coach', company: 'Glints' },
    price: 50000,
    originalPrice: 150000,
    rating: 5,
    reviews: 32,
    durationHours: 3,
  },
  {
    title: 'Dasar Desain Grafis dengan Figma',
    category: 'Desain',
    instructor: { name: 'Laras Wening', role: 'Visual Designer', company: 'Shopee' },
    price: 350000,
    originalPrice: null,
    rating: 4.5,
    reviews: 98,
    durationHours: 9,
  },
  {
    title: 'Membangun Bisnis Online dari Nol',
    category: 'Bisnis',
    instructor: { name: 'Bima Santoso', role: 'Founder', company: 'Kopi Kenangan' },
    price: 600000,
    originalPrice: 900000,
    rating: 4,
    reviews: 57,
    durationHours: 10,
  },
]

// Initial records for the `courses` API resource (see scripts/seed-api.mjs).
// createdAt decreases so the list keeps this order when sorted newest first.
export const seedCourses = seeds.map((seed, index) => ({
  createdAt: new Date(Date.UTC(2023, 0, 20 - index)).toISOString(),
  description: DEFAULT_DESCRIPTION,
  ...thumbnailOptions[index],
  ...seed,
  instructor: { ...seed.instructor, avatar: avatarOptions[index] },
}))
