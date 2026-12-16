import { axiosClient } from '@/services/axiosClient';

export const unitApi = {
  async list(unitType) {
    const params = unitType ? { unitType } : undefined;
    const res = await axiosClient.get('/v1/units', { params });
    return res.data;
  },
};
