const Campaign = require('../models/Campaign');
const User = require('../models/User');
const hederaService = require('../services/hederaService');

// @desc    Create a new campaign
// @route   POST /api/campaigns
// @access  Public
exports.createCampaign = async (req, res) => {
    try {
        const { title, description, fundingGoal, durationDays, category, ownerAddress, email, name } = req.body;

        // Validate input
        if (!title || !description || !fundingGoal || !durationDays || category === undefined || !ownerAddress) {
            return res.status(400).json({
                success: false,
                message: 'Please provide all required fields'
            });
        }

        // Find or create user
        let user = await User.findOne({ walletAddress: ownerAddress });
        if (!user) {
            user = await User.create({
                walletAddress: ownerAddress,
                email,
                name
            });
        }

        // Create campaign on blockchain
        const blockchainResult = await hederaService.createCampaign(
            title,
            description,
            fundingGoal,
            durationDays,
            category
        );

        // Get total campaigns to determine the new campaign ID
        const totalCampaigns = await hederaService.getTotalCampaigns();

        // Calculate deadline
        const deadline = new Date();
        deadline.setDate(deadline.getDate() + parseInt(durationDays));

        // Save campaign in database
        const campaign = await Campaign.create({
            campaignId: Number(totalCampaigns),
            owner: user._id,
            ownerAddress,
            title,
            description,
            fundingGoal: fundingGoal.toString(),
            deadline,
            category,
            transactionHash: blockchainResult.transactionId
        });

        // Add campaign to user's campaigns
        user.campaigns.push(campaign._id);
        await user.save();

        res.status(201).json({
            success: true,
            data: campaign,
            blockchain: blockchainResult
        });
    } catch (error) {
        console.error('Create campaign error:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to create campaign'
        });
    }
};

// @desc    Get all campaigns
// @route   GET /api/campaigns
// @access  Public
exports.getAllCampaigns = async (req, res) => {
    try {
        const { state, category, page = 1, limit = 20 } = req.query;

        const query = {};
        if (state !== undefined) query.state = parseInt(state);
        if (category !== undefined) query.category = parseInt(category);

        const campaigns = await Campaign.find(query)
            .populate('owner', 'walletAddress name email')
            .sort({ createdAt: -1 })
            .limit(parseInt(limit))
            .skip((parseInt(page) - 1) * parseInt(limit));

        const total = await Campaign.countDocuments(query);

        res.status(200).json({
            success: true,
            count: campaigns.length,
            total,
            page: parseInt(page),
            totalPages: Math.ceil(total / parseInt(limit)),
            data: campaigns
        });
    } catch (error) {
        console.error('Get all campaigns error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch campaigns'
        });
    }
};

// @desc    Get single campaign
// @route   GET /api/campaigns/:id
// @access  Public
exports.getCampaign = async (req, res) => {
    try {
        const campaign = await Campaign.findOne({ campaignId: req.params.id })
            .populate('owner', 'walletAddress name email');

        if (!campaign) {
            return res.status(404).json({
                success: false,
                message: 'Campaign not found'
            });
        }

        res.status(200).json({
            success: true,
            data: campaign
        });
    } catch (error) {
        console.error('Get campaign error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch campaign'
        });
    }
};

// @desc    Get campaign from blockchain
// @route   GET /api/campaigns/:id/blockchain
// @access  Public
exports.getCampaignFromBlockchain = async (req, res) => {
    try {
        const campaignData = await hederaService.getCampaign(parseInt(req.params.id));

        res.status(200).json({
            success: true,
            data: campaignData
        });
    } catch (error) {
        console.error('Get campaign from blockchain error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch campaign from blockchain'
        });
    }
};

// @desc    Update campaign state
// @route   PUT /api/campaigns/:id/state
// @access  Public
exports.updateCampaignState = async (req, res) => {
    try {
        const campaignId = parseInt(req.params.id);

        // Update state on blockchain
        const blockchainResult = await hederaService.updateCampaignState(campaignId);

        // Get updated campaign from blockchain
        const updatedCampaign = await hederaService.getCampaign(campaignId);

        // Update database
        await Campaign.findOneAndUpdate(
            { campaignId },
            {
                state: updatedCampaign.state,
                amountRaised: updatedCampaign.amountRaised
            }
        );

        res.status(200).json({
            success: true,
            data: updatedCampaign,
            blockchain: blockchainResult
        });
    } catch (error) {
        console.error('Update campaign state error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update campaign state'
        });
    }
};

// @desc    Withdraw funds from campaign
// @route   POST /api/campaigns/:id/withdraw
// @access  Public
exports.withdrawFunds = async (req, res) => {
    try {
        const campaignId = parseInt(req.params.id);
        const { ownerAddress } = req.body;

        // Verify ownership
        const campaign = await Campaign.findOne({ campaignId });
        if (!campaign) {
            return res.status(404).json({
                success: false,
                message: 'Campaign not found'
            });
        }

        if (campaign.ownerAddress.toLowerCase() !== ownerAddress.toLowerCase()) {
            return res.status(403).json({
                success: false,
                message: 'Only campaign owner can withdraw funds'
            });
        }

        // Withdraw on blockchain
        const blockchainResult = await hederaService.withdrawFunds(campaignId);

        res.status(200).json({
            success: true,
            message: 'Funds withdrawn successfully',
            blockchain: blockchainResult
        });
    } catch (error) {
        console.error('Withdraw funds error:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to withdraw funds'
        });
    }
};

// @desc    Get campaign progress
// @route   GET /api/campaigns/:id/progress
// @access  Public
exports.getCampaignProgress = async (req, res) => {
    try {
        const progress = await hederaService.getCampaignProgress(parseInt(req.params.id));

        res.status(200).json({
            success: true,
            progress: Number(progress)
        });
    } catch (error) {
        console.error('Get campaign progress error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get campaign progress'
        });
    }
};

// @desc    Get user's campaigns
// @route   GET /api/campaigns/user/:address
// @access  Public
exports.getUserCampaigns = async (req, res) => {
    try {
        const campaigns = await Campaign.find({ ownerAddress: req.params.address })
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: campaigns.length,
            data: campaigns
        });
    } catch (error) {
        console.error('Get user campaigns error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch user campaigns'
        });
    }
};

// @desc    Sync campaign data from blockchain
// @route   POST /api/campaigns/:id/sync
// @access  Public
exports.syncCampaign = async (req, res) => {
    try {
        const campaignId = parseInt(req.params.id);

        // Get campaign from blockchain
        const blockchainCampaign = await hederaService.getCampaign(campaignId);

        // Update database
        const campaign = await Campaign.findOneAndUpdate(
            { campaignId },
            {
                amountRaised: blockchainCampaign.amountRaised,
                state: blockchainCampaign.state
            },
            { new: true }
        );

        res.status(200).json({
            success: true,
            data: campaign
        });
    } catch (error) {
        console.error('Sync campaign error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to sync campaign'
        });
    }
};
