import { axiosClient } from '@/services/axiosClient';

export const recipeApi = {
  async list(q = '') {
    const res = await axiosClient.get('/v1/recipes', { params: q ? { q } : undefined });
    return res.data;
  },

  async getByProduct(productId) {
    const res = await axiosClient.get(`/v1/recipes/product/${productId}`);
    return res.data;
  },

  async upsert(productId, payload) {
    const res = await axiosClient.put(`/v1/recipes/product/${productId}`, payload);
    return res.data;
  },

  async remove(productId) {
    const res = await axiosClient.delete(`/v1/recipes/product/${productId}`);
    return res.data;
  },
};
