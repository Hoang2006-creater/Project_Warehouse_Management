import { axiosClient } from '@/services/axiosClient';

export const categoryApi = {
  async list(params = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
    );
    const res = await axiosClient.get('/v1/categories', { params: cleanParams });
    return res.data;
  },

  async getById(id) {
    const res = await axiosClient.get(`/v1/categories/${id}`);
    return res.data;
  },

  async create(payload) {
    const res = await axiosClient.post('/v1/categories', payload);
    return res.data;
  },

  async update(id, payload) {
    const res = await axiosClient.put(`/v1/categories/${id}`, payload);
    return res.data;
  },

  async updateStatus(id, status) {
    const res = await axiosClient.patch(`/v1/categories/${id}/status`, { status });
    return res.data;
  },

  async remove(id) {
    const res = await axiosClient.delete(`/v1/categories/${id}`);
    return res.data;
  },
};
