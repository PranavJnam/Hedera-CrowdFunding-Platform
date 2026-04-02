const Contribution = require('../models/Contribution');
const Campaign = require('../models/Campaign');
const User = require('../models/User');
const hederaService = require('../services/hederaService');

// @desc    Create a contribution
// @route   POST /api/contributions
// @access  Public
exports.createContribution = async (req, res) => {
    try {
        const { campaignId, contributorAddress, amount, email, name } = req.body;

        console.log('=== Contribution Request ===');
        console.log('Campaign ID:', campaignId);
        console.log('Contributor:', contributorAddress);
        console.log('Amount:', amount, 'HBAR');

        // Validate input
        if (!campaignId || !contributorAddress || !amount) {
            return res.status(400).json({
                success: false,
                message: 'Please provide all required fields'
            });
        }

        // Validate amount
        const amountNum = parseFloat(amount);
        if (isNaN(amountNum) || amountNum <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Amount must be a positive number'
            });
        }

        // Find campaign
        const campaign = await Campaign.findOne({ campaignId });
        if (!campaign) {
            return res.status(404).json({
                success: false,
                message: 'Campaign not found in database'
            });
        }

        console.log('Campaign found:', campaign.title);
        console.log('Campaign state:', campaign.state);
        console.log('Campaign owner:', campaign.ownerAddress);
        console.log('Campaign deadline:', campaign.deadline);

        // Check if campaign is active
        if (campaign.state !== 0) {
            return res.status(400).json({
                success: false,
                message: `Campaign is not active (current state: ${campaign.state})`
            });
        }

        // Check if deadline has passed
        if (new Date() >= new Date(campaign.deadline)) {
            return res.status(400).json({
                success: false,
                message: 'Campaign deadline has passed'
            });
        }

        // Check if contributor is the campaign owner
        if (contributorAddress.toLowerCase() === campaign.ownerAddress.toLowerCase()) {
            return res.status(400).json({
                success: false,
                message: 'Campaign owner cannot contribute to their own campaign'
            });
        }

        // Find or create user
        let user = await User.findOne({ walletAddress: contributorAddress });
        if (!user) {
            user = await User.create({
                walletAddress: contributorAddress,
                email,
                name
            });
        }

        console.log('Attempting blockchain contribution...');

        // Make contribution on blockchain
        const blockchainResult = await hederaService.contributeToCampaign(
            campaignId,
            amountNum
        );

        console.log('Blockchain contribution successful:', blockchainResult.transactionId);

        // Convert HBAR to tinybars for storage consistency
        const contributionAmountInTinybars = BigInt(Math.floor(amountNum * 100000000)); // Convert to tinybars

        // Save contribution in database (store in tinybars for consistency)
        const contribution = await Contribution.create({
            campaign: campaign._id,
            campaignId,
            contributor: user._id,
            contributorAddress,
            amount: contributionAmountInTinybars.toString(), // Store in tinybars
            transactionHash: blockchainResult.transactionId
        });

        // Update campaign amount raised
        const currentRaised = BigInt(campaign.amountRaised || 0);
        campaign.amountRaised = (currentRaised + contributionAmountInTinybars).toString();

        // Check if goal is reached
        if (BigInt(campaign.amountRaised) >= BigInt(campaign.fundingGoal)) {
            campaign.state = 1; // Successful
            console.log('Campaign goal reached!');
        }

        await campaign.save();

        // Add contribution to user
        if (!user.contributions.includes(contribution._id)) {
            user.contributions.push(contribution._id);
            await user.save();
        }

        console.log('=== Contribution Complete ===\n');

        res.status(201).json({
            success: true,
            data: contribution,
            blockchain: blockchainResult
        });
    } catch (error) {
        console.error('Create contribution error:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to create contribution'
        });
    }
};

// @desc    Get all contributions for a campaign
// @route   GET /api/contributions/campaign/:campaignId
// @access  Public
exports.getCampaignContributions = async (req, res) => {
    try {
        const { campaignId } = req.params;
        const { page = 1, limit = 20 } = req.query;

        const contributions = await Contribution.find({ campaignId: parseInt(campaignId) })
            .populate('contributor', 'walletAddress name email')
            .sort({ timestamp: -1 })
            .limit(parseInt(limit))
            .skip((parseInt(page) - 1) * parseInt(limit));

        const total = await Contribution.countDocuments({ campaignId: parseInt(campaignId) });

        res.status(200).json({
            success: true,
            count: contributions.length,
            total,
            page: parseInt(page),
            totalPages: Math.ceil(total / parseInt(limit)),
            data: contributions
        });
    } catch (error) {
        console.error('Get campaign contributions error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch contributions'
        });
    }
};

// @desc    Get user's contributions
// @route   GET /api/contributions/user/:address
// @access  Public
exports.getUserContributions = async (req, res) => {
    try {
        const { address } = req.params;

        const contributions = await Contribution.find({ contributorAddress: address })
            .populate('campaign', 'campaignId title category state')
            .sort({ timestamp: -1 });

        // Calculate total contributed
        let totalContributed = BigInt(0);
        contributions.forEach(contrib => {
            totalContributed += BigInt(contrib.amount);
        });

        res.status(200).json({
            success: true,
            count: contributions.length,
            totalContributed: totalContributed.toString(),
            data: contributions
        });
    } catch (error) {
        console.error('Get user contributions error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch user contributions'
        });
    }
};

// @desc    Request refund for a contribution
// @route   POST /api/contributions/refund
// @access  Public
exports.requestRefund = async (req, res) => {
    try {
        const { campaignId, contributorAddress } = req.body;

        if (!campaignId || !contributorAddress) {
            return res.status(400).json({
                success: false,
                message: 'Please provide campaign ID and contributor address'
            });
        }

        // Find campaign
        const campaign = await Campaign.findOne({ campaignId });
        if (!campaign) {
            return res.status(404).json({
                success: false,
                message: 'Campaign not found'
            });
        }

        // Check if refund is valid
        if (campaign.state !== 2 && campaign.state !== 3) {
            return res.status(400).json({
                success: false,
                message: 'Campaign is not in a failed or cancelled state'
            });
        }

        // Request refund on blockchain
        const blockchainResult = await hederaService.requestRefund(campaignId);

        // Mark contributions as refunded
        await Contribution.updateMany(
            { campaignId, contributorAddress, refunded: false },
            {
                refunded: true,
                refundTransactionHash: blockchainResult.transactionId
            }
        );

        res.status(200).json({
            success: true,
            message: 'Refund processed successfully',
            blockchain: blockchainResult
        });
    } catch (error) {
        console.error('Request refund error:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to process refund'
        });
    }
};

// @desc    Get contribution statistics for a campaign
// @route   GET /api/contributions/campaign/:campaignId/stats
// @access  Public
exports.getCampaignStats = async (req, res) => {
    try {
        const { campaignId } = req.params;

        const contributions = await Contribution.find({ campaignId: parseInt(campaignId) });

        let totalAmount = BigInt(0);
        const uniqueContributors = new Set();

        contributions.forEach(contrib => {
            totalAmount += BigInt(contrib.amount);
            uniqueContributors.add(contrib.contributorAddress);
        });

        res.status(200).json({
            success: true,
            stats: {
                totalContributions: contributions.length,
                uniqueContributors: uniqueContributors.size,
                totalAmount: totalAmount.toString()
            }
        });
    } catch (error) {
        console.error('Get campaign stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch campaign statistics'
        });
    }
};
