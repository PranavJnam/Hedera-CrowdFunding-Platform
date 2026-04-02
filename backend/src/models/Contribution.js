const mongoose = require('mongoose');

const contributionSchema = new mongoose.Schema({
    campaign: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Campaign',
        required: true
    },
    campaignId: {
        type: Number,
        required: true
    },
    contributor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    contributorAddress: {
        type: String,
        required: true
    },
    amount: {
        type: String, // Store as string to handle large numbers
        required: true
    },
    transactionHash: {
        type: String,
        required: true
    },
    timestamp: {
        type: Date,
        default: Date.now
    },
    refunded: {
        type: Boolean,
        default: false
    },
    refundTransactionHash: {
        type: String
    }
}, {
    timestamps: true
});

// Indexes
contributionSchema.index({ campaign: 1 });
contributionSchema.index({ campaignId: 1 });
contributionSchema.index({ contributor: 1 });
contributionSchema.index({ contributorAddress: 1 });
contributionSchema.index({ timestamp: -1 });

module.exports = mongoose.model('Contribution', contributionSchema);
