import apiClient from './client.js'

const RESOURCE = '/orders'

export const orderService = {
  getAll: () => apiClient.get(RESOURCE),
  getById: (id) => apiClient.get(`${RESOURCE}/${id}`),
  create: (data) => apiClient.post(RESOURCE, data),
  update: (id, data) => apiClient.put(`${RESOURCE}/${id}`, data),
  remove: (id) => apiClient.delete(`${RESOURCE}/${id}`),
}
