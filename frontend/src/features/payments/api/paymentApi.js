import { axiosClient } from '@/services/axiosClient';

function stripEmpty(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
  );
}

export const paymentApi = {
  async getQrConfig() {
    const res = await axiosClient.get('/v1/payments/qr-config');
    return res.data;
  },

  async upsertQrConfig(payload) {
    const res = await axiosClient.put('/v1/payments/qr-config', payload);
    return res.data;
  },

  async listTransactions(params = {}) {
    const res = await axiosClient.get('/v1/payments/transactions', { params: stripEmpty(params) });
    return res.data;
  },

  async simulateTransaction(payload) {
    const res = await axiosClient.post('/v1/payments/transactions/simulate', payload);
    return res.data;
  },

  async getSuggestions(transactionId) {
    const res = await axiosClient.get(`/v1/payments/transactions/${transactionId}/suggestions`);
    return res.data;
  },

  async matchAmount(amount) {
    const res = await axiosClient.get('/v1/payments/match-amount', { params: { amount } });
    return res.data;
  },

  async confirmTransaction(transactionId, payload) {
    const res = await axiosClient.post(`/v1/payments/transactions/${transactionId}/confirm`, payload);
    return res.data;
  },

  async ignoreTransaction(transactionId) {
    const res = await axiosClient.post(`/v1/payments/transactions/${transactionId}/ignore`, {});
    return res.data;
  },
};
