const express = require('express');
const router = express.Router();
const {
    createContribution,
    getCampaignContributions,
    getUserContributions,
    requestRefund,
    getCampaignStats
} = require('../controllers/contributionController');

// Contribution routes
router.post('/', createContribution);
router.get('/campaign/:campaignId', getCampaignContributions);
router.get('/campaign/:campaignId/stats', getCampaignStats);
router.get('/user/:address', getUserContributions);
router.post('/refund', requestRefund);

module.exports = router;
