const Campaign = require('../models/Campaign');
const Contribution = require('../models/Contribution');
const User = require('../models/User');

// @desc    Get platform statistics
// @route   GET /api/admin/stats
// @access  Public (should be protected in production)
exports.getPlatformStats = async (req, res) => {
    try {
        // Get total campaigns
        const totalCampaigns = await Campaign.countDocuments();

        // Get campaigns by state
        const activeCampaigns = await Campaign.countDocuments({ state: 0 });
        const successfulCampaigns = await Campaign.countDocuments({ state: 1 });
        const failedCampaigns = await Campaign.countDocuments({ state: 2 });
        const cancelledCampaigns = await Campaign.countDocuments({ state: 3 });

        // Get total users
        const totalUsers = await User.countDocuments();

        // Get total contributions
        const totalContributions = await Contribution.countDocuments();

        // Calculate total funds raised
        const campaigns = await Campaign.find();
        let totalFundsRaised = BigInt(0);
        campaigns.forEach(campaign => {
            totalFundsRaised += BigInt(campaign.amountRaised || 0);
        });

        // Get recent campaigns
        const recentCampaigns = await Campaign.find()
            .sort({ createdAt: -1 })
            .limit(5)
            .populate('owner', 'walletAddress name');

        // Get recent contributions
        const recentContributions = await Contribution.find()
            .sort({ timestamp: -1 })
            .limit(10)
            .populate('campaign', 'campaignId title')
            .populate('contributor', 'walletAddress name');

        res.status(200).json({
            success: true,
            stats: {
                campaigns: {
                    total: totalCampaigns,
                    active: activeCampaigns,
                    successful: successfulCampaigns,
                    failed: failedCampaigns,
                    cancelled: cancelledCampaigns
                },
                users: {
                    total: totalUsers
                },
                contributions: {
                    total: totalContributions
                },
                funds: {
                    totalRaised: totalFundsRaised.toString()
                }
            },
            recentCampaigns,
            recentContributions
        });
    } catch (error) {
        console.error('Get platform stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch platform statistics'
        });
    }
};

// @desc    Get all campaigns with filters (admin view)
// @route   GET /api/admin/campaigns
// @access  Public (should be protected in production)
exports.getAllCampaignsAdmin = async (req, res) => {
    try {
        const {
            state,
            category,
            sortBy = 'createdAt',
            order = 'desc',
            page = 1,
            limit = 20
        } = req.query;

        const query = {};
        if (state !== undefined) query.state = parseInt(state);
        if (category !== undefined) query.category = parseInt(category);

        const sortOrder = order === 'asc' ? 1 : -1;
        const sortOptions = { [sortBy]: sortOrder };

        const campaigns = await Campaign.find(query)
            .populate('owner', 'walletAddress name email')
            .sort(sortOptions)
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
        console.error('Get all campaigns admin error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch campaigns'
        });
    }
};

// @desc    Get all transactions (contributions)
// @route   GET /api/admin/transactions
// @access  Public (should be protected in production)
exports.getAllTransactions = async (req, res) => {
    try {
        const { page = 1, limit = 50 } = req.query;

        const contributions = await Contribution.find()
            .populate('campaign', 'campaignId title')
            .populate('contributor', 'walletAddress name')
            .sort({ timestamp: -1 })
            .limit(parseInt(limit))
            .skip((parseInt(page) - 1) * parseInt(limit));

        const total = await Contribution.countDocuments();

        res.status(200).json({
            success: true,
            count: contributions.length,
            total,
            page: parseInt(page),
            totalPages: Math.ceil(total / parseInt(limit)),
            data: contributions
        });
    } catch (error) {
        console.error('Get all transactions error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch transactions'
        });
    }
};

// @desc    Get campaign analytics
// @route   GET /api/admin/campaigns/:id/analytics
// @access  Public (should be protected in production)
exports.getCampaignAnalytics = async (req, res) => {
    try {
        const { id } = req.params;

        const campaign = await Campaign.findOne({ campaignId: parseInt(id) })
            .populate('owner', 'walletAddress name email');

        if (!campaign) {
            return res.status(404).json({
                success: false,
                message: 'Campaign not found'
            });
        }

        const contributions = await Contribution.find({ campaignId: parseInt(id) })
            .populate('contributor', 'walletAddress name');

        // Calculate analytics
        const uniqueContributors = new Set(contributions.map(c => c.contributorAddress));
        let totalAmount = BigInt(0);
        let averageContribution = BigInt(0);

        contributions.forEach(contrib => {
            totalAmount += BigInt(contrib.amount);
        });

        if (contributions.length > 0) {
            averageContribution = totalAmount / BigInt(contributions.length);
        }

        // Group contributions by day
        const contributionsByDay = {};
        contributions.forEach(contrib => {
            const date = new Date(contrib.timestamp).toISOString().split('T')[0];
            if (!contributionsByDay[date]) {
                contributionsByDay[date] = {
                    count: 0,
                    amount: BigInt(0)
                };
            }
            contributionsByDay[date].count++;
            contributionsByDay[date].amount += BigInt(contrib.amount);
        });

        // Convert BigInt to string for JSON
        Object.keys(contributionsByDay).forEach(date => {
            contributionsByDay[date].amount = contributionsByDay[date].amount.toString();
        });

        res.status(200).json({
            success: true,
            campaign,
            analytics: {
                totalContributions: contributions.length,
                uniqueContributors: uniqueContributors.size,
                totalAmount: totalAmount.toString(),
                averageContribution: averageContribution.toString(),
                contributionsByDay
            },
            contributions: contributions.slice(0, 10) // Latest 10 contributions
        });
    } catch (error) {
        console.error('Get campaign analytics error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch campaign analytics'
        });
    }
};
