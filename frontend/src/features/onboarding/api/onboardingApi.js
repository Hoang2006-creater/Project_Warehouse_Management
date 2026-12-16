import { axiosClient } from '@/services/axiosClient';

export const onboardingApi = {
  async getStatus() {
    const res = await axiosClient.get('/v1/onboarding/status');
    return res.data;
  },

  async saveStore(payload) {
    const res = await axiosClient.put('/v1/onboarding/store', payload);
    return res.data;
  },

  async saveBusinessType(payload) {
    const res = await axiosClient.put('/v1/onboarding/business-type', payload);
    return res.data;
  },

  async saveCategories(payload) {
    const res = await axiosClient.put('/v1/onboarding/categories', payload);
    return res.data;
  },

  async complete() {
    const res = await axiosClient.post('/v1/onboarding/complete', {});
    return res.data;
  },

  async getBusinessTypes() {
    const res = await axiosClient.get('/v1/business-types');
    return res.data;
  },

  async getSuggestedCategories(businessTypeId) {
    const res = await axiosClient.get(`/v1/business-types/${businessTypeId}/suggested-categories`);
    return res.data;
  },

  async updateStore(storeId, payload) {
    const res = await axiosClient.put(`/v1/stores/${storeId}`, payload);
    return res.data;
  },
};
