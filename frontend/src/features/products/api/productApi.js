import { axiosClient } from '@/services/axiosClient';

export const productApi = {
  async list(params = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
    );
    const res = await axiosClient.get('/v1/products', { params: cleanParams });
    return res.data;
  },

  async getById(id) {
    const res = await axiosClient.get(`/v1/products/${id}`);
    return res.data;
  },

  async findByPrice(amount, excludeProductId) {
    const params = { amount };
    if (excludeProductId) {
      params.excludeProductId = excludeProductId;
    }
    const res = await axiosClient.get('/v1/products/by-price', { params });
    return res.data;
  },

  async create(payload) {
    const res = await axiosClient.post('/v1/products', payload);
    return res.data;
  },

  async update(id, payload) {
    const res = await axiosClient.put(`/v1/products/${id}`, payload);
    return res.data;
  },

  async updatePrice(id, sellingPrice) {
    const res = await axiosClient.patch(`/v1/products/${id}/price`, { sellingPrice });
    return res.data;
  },

  async updateStatus(id, status) {
    const res = await axiosClient.patch(`/v1/products/${id}/status`, { status });
    return res.data;
  },

  async remove(id) {
    const res = await axiosClient.delete(`/v1/products/${id}`);
    return res.data;
  },
};
