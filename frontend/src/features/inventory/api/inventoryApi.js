import { axiosClient } from '@/services/axiosClient';

function stripEmpty(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
  );
}

export const inventoryApi = {
  async listInventory(params = {}) {
    const res = await axiosClient.get('/v1/inventory', { params: stripEmpty(params) });
    return res.data;
  },

  async getInventoryById(id) {
    const res = await axiosClient.get(`/v1/inventory/${id}`);
    return res.data;
  },

  async getSummary() {
    const res = await axiosClient.get('/v1/inventory/summary');
    return res.data;
  },

  async getLowStock(limit = 20) {
    const res = await axiosClient.get('/v1/inventory/low-stock', { params: { limit } });
    return res.data;
  },

  async listReceipts(params = {}) {
    const res = await axiosClient.get('/v1/stock-receipts', { params: stripEmpty(params) });
    return res.data;
  },

  async getReceiptById(id) {
    const res = await axiosClient.get(`/v1/stock-receipts/${id}`);
    return res.data;
  },

  async createReceipt(payload) {
    const res = await axiosClient.post('/v1/stock-receipts', payload);
    return res.data;
  },

  async updateReceipt(id, payload) {
    const res = await axiosClient.put(`/v1/stock-receipts/${id}`, payload);
    return res.data;
  },

  async confirmReceipt(id) {
    const res = await axiosClient.post(`/v1/stock-receipts/${id}/confirm`, {});
    return res.data;
  },

  async cancelReceipt(id) {
    const res = await axiosClient.post(`/v1/stock-receipts/${id}/cancel`, {});
    return res.data;
  },

  async listMovements(params = {}) {
    const res = await axiosClient.get('/v1/inventory-movements', { params: stripEmpty(params) });
    return res.data;
  },

  async getInventoryMovements(inventoryId, params = {}) {
    const res = await axiosClient.get(`/v1/inventory/${inventoryId}/movements`, {
      params: stripEmpty(params),
    });
    return res.data;
  },

  async listUnitConversions() {
    const res = await axiosClient.get('/v1/inventory/unit-conversions');
    return res.data;
  },

  async upsertUnitConversion(payload) {
    const res = await axiosClient.post('/v1/inventory/unit-conversions', payload);
    return res.data;
  },

  async deleteUnitConversion(conversionId) {
    const res = await axiosClient.delete(`/v1/inventory/unit-conversions/${conversionId}`);
    return res.data;
  },

  async listStockIssues(params = {}) {
    const res = await axiosClient.get('/v1/stock-issues', { params: stripEmpty(params) });
    return res.data;
  },

  async getStockIssueById(id) {
    const res = await axiosClient.get(`/v1/stock-issues/${id}`);
    return res.data;
  },

  async createStockIssue(payload) {
    const res = await axiosClient.post('/v1/stock-issues', payload);
    return res.data;
  },

  async confirmStockIssue(id) {
    const res = await axiosClient.post(`/v1/stock-issues/${id}/confirm`, {});
    return res.data;
  },

  async cancelStockIssue(id) {
    const res = await axiosClient.post(`/v1/stock-issues/${id}/cancel`, {});
    return res.data;
  },
};
