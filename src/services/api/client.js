import axios from 'axios'

const baseURL = import.meta.env.VITE_API_BASE_URL

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

const apiClient = axios.create({
  baseURL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})

apiClient.interceptors.request.use((config) => {
  if (!baseURL) {
    throw new ApiError('VITE_API_BASE_URL belum diatur. Salin .env.example menjadi .env lalu isi URL API.')
  }
  if (import.meta.env.DEV) {
    console.info(`[api] ${config.method.toUpperCase()} ${config.url}`)
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error instanceof ApiError) return Promise.reject(error)

    const status = error.response?.status
    let message = 'Terjadi kesalahan saat menghubungi server.'
    if (error.code === 'ECONNABORTED') message = 'Server terlalu lama merespons. Coba lagi.'
    else if (!error.response) message = 'Tidak dapat terhubung ke server. Periksa koneksi internetmu.'
    else if (status === 404) message = 'Data tidak ditemukan.'
    else if (status === 429) message = 'Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.'
    else if (status >= 500) message = 'Server sedang bermasalah. Coba lagi nanti.'

    return Promise.reject(new ApiError(message, status))
  },
)

export default apiClient
