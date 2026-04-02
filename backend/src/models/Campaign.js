const mongoose = require('mongoose');

const campaignSchema = new mongoose.Schema({
    campaignId: {
        type: Number,
        required: true,
        unique: true
    },
    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    ownerAddress: {
        type: String,
        required: true
    },
    title: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        required: true
    },
    fundingGoal: {
        type: String, // Store as string to handle large numbers
        required: true
    },
    deadline: {
        type: Date,
        required: true
    },
    amountRaised: {
        type: String,
        default: '0'
    },
    state: {
        type: Number,
        enum: [0, 1, 2, 3], // 0=Active, 1=Successful, 2=Failed, 3=Cancelled
        default: 0
    },
    category: {
        type: Number,
        enum: [0, 1, 2, 3, 4, 5, 6, 7, 8], // Technology, Art, Music, etc.
        required: true
    },
    transactionHash: {
        type: String
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

// Indexes
campaignSchema.index({ campaignId: 1 });
campaignSchema.index({ owner: 1 });
campaignSchema.index({ state: 1 });
campaignSchema.index({ category: 1 });
campaignSchema.index({ deadline: 1 });

// Virtual for checking if campaign is active
campaignSchema.virtual('isActive').get(function() {
    return this.state === 0 && new Date() < this.deadline;
});

// Virtual for progress percentage
campaignSchema.virtual('progressPercentage').get(function() {
    const raised = BigInt(this.amountRaised || 0);
    const goal = BigInt(this.fundingGoal);
    if (goal === BigInt(0)) return 0;
    return Number((raised * BigInt(100)) / goal);
});

module.exports = mongoose.model('Campaign', campaignSchema);
