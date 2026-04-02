const express = require('express');
const router = express.Router();
const {
    createCampaign,
    getAllCampaigns,
    getCampaign,
    getCampaignFromBlockchain,
    updateCampaignState,
    withdrawFunds,
    getCampaignProgress,
    getUserCampaigns,
    syncCampaign
} = require('../controllers/campaignController');

// Campaign routes
router.post('/', createCampaign);
router.get('/', getAllCampaigns);
router.get('/user/:address', getUserCampaigns);
router.get('/:id', getCampaign);
router.get('/:id/blockchain', getCampaignFromBlockchain);
router.get('/:id/progress', getCampaignProgress);
router.put('/:id/state', updateCampaignState);
router.post('/:id/withdraw', withdrawFunds);
router.post('/:id/sync', syncCampaign);

module.exports = router;
