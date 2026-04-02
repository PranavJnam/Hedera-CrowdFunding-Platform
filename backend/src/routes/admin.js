const express = require('express');
const router = express.Router();
const {
    getPlatformStats,
    getAllCampaignsAdmin,
    getAllTransactions,
    getCampaignAnalytics
} = require('../controllers/adminController');

// Admin routes
router.get('/stats', getPlatformStats);
router.get('/campaigns', getAllCampaignsAdmin);
router.get('/transactions', getAllTransactions);
router.get('/campaigns/:id/analytics', getCampaignAnalytics);

module.exports = router;
