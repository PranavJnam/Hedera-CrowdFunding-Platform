import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const api = axios.create({
    baseURL: `${API_URL}/api`,
    headers: {
        'Content-Type': 'application/json'
    }
});

// Campaign API calls
export const campaignAPI = {
    create: (data) => api.post('/campaigns', data),
    getAll: (params) => api.get('/campaigns', { params }),
    getOne: (id) => api.get(`/campaigns/${id}`),
    getFromBlockchain: (id) => api.get(`/campaigns/${id}/blockchain`),
    getUserCampaigns: (address) => api.get(`/campaigns/user/${address}`),
    getProgress: (id) => api.get(`/campaigns/${id}/progress`),
    withdraw: (id, data) => api.post(`/campaigns/${id}/withdraw`, data),
    updateState: (id) => api.put(`/campaigns/${id}/state`),
    sync: (id) => api.post(`/campaigns/${id}/sync`)
};

// Contribution API calls
export const contributionAPI = {
    create: (data) => api.post('/contributions', data),
    getCampaignContributions: (campaignId, params) =>
        api.get(`/contributions/campaign/${campaignId}`, { params }),
    getUserContributions: (address) => api.get(`/contributions/user/${address}`),
    getCampaignStats: (campaignId) => api.get(`/contributions/campaign/${campaignId}/stats`),
    requestRefund: (data) => api.post('/contributions/refund', data)
};

// Admin API calls
export const adminAPI = {
    getStats: () => api.get('/admin/stats'),
    getAllCampaigns: (params) => api.get('/admin/campaigns', { params }),
    getAllTransactions: (params) => api.get('/admin/transactions', { params }),
    getCampaignAnalytics: (id) => api.get(`/admin/campaigns/${id}/analytics`)
};

export default api;
