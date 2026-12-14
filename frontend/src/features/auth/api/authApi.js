import { axiosClient } from '@/services/axiosClient';

export const authApi = {
  async register(payload) {
    const response = await axiosClient.post('/v1/auth/register', payload);
    return response.data;
  },

  async login(payload) {
    const response = await axiosClient.post('/v1/auth/login', payload);
    return response.data;
  },

  async refresh() {
    const response = await axiosClient.post('/v1/auth/refresh', {});
    return response.data;
  },

  async logout() {
    const response = await axiosClient.post('/v1/auth/logout', {});
    return response.data;
  },

  async me() {
    const response = await axiosClient.get('/v1/auth/me');
    return response.data;
  },
};
