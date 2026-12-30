import { axiosClient } from '@/services/axiosClient';

function stripEmpty(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
  );
}

export const orderApi = {
  async list(params = {}) {
    const res = await axiosClient.get('/v1/orders', { params: stripEmpty(params) });
    return res.data;
  },

  async getById(id) {
    const res = await axiosClient.get(`/v1/orders/${id}`);
    return res.data;
  },

  async getSummary() {
    const res = await axiosClient.get('/v1/orders/summary');
    return res.data;
  },

  async create(payload) {
    const res = await axiosClient.post('/v1/orders', payload);
    return res.data;
  },
};
