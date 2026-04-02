const {
    ContractExecuteTransaction,
    ContractCallQuery,
    ContractFunctionParameters,
    Hbar
} = require('@hashgraph/sdk');
const { getHederaClient } = require('../config/hedera');

class HederaService {
    constructor() {
        this.contractId = process.env.CONTRACT_ID;
        if (!this.contractId) {
            throw new Error('CONTRACT_ID not set in environment variables');
        }
    }

    /**
     * Create a new campaign on the blockchain
     */
    async createCampaign(title, description, fundingGoal, durationDays, category) {
        const client = getHederaClient();

        try {
            const transaction = new ContractExecuteTransaction()
                .setContractId(this.contractId)
                .setGas(300000)
                .setFunction(
                    'createCampaign',
                    new ContractFunctionParameters()
                        .addString(title)
                        .addString(description)
                        .addUint256(fundingGoal)
                        .addUint256(durationDays)
                        .addUint8(category)
                );

            const txResponse = await transaction.execute(client);
            const receipt = await txResponse.getReceipt(client);
            const record = await txResponse.getRecord(client);

            return {
                success: true,
                transactionId: txResponse.transactionId.toString(),
                status: receipt.status.toString(),
                timestamp: record.consensusTimestamp.toString()
            };
        } catch (error) {
            console.error('Create campaign error:', error);
            throw new Error(`Failed to create campaign on blockchain: ${error.message}`);
        }
    }

    /**
     * Contribute to a campaign
     */
    async contributeToCampaign(campaignId, amountInHbar) {
        const client = getHederaClient();

        console.log('\n=== HEDERA SERVICE: contributeToCampaign ===');
        console.log('Campaign ID:', campaignId);
        console.log('Amount:', amountInHbar, 'HBAR');
        console.log('Contract ID:', this.contractId);
        console.log('Client Operator:', client.operatorAccountId?.toString());

        try {
            // First, get campaign details to see who the owner is
            console.log('\n🔍 Checking campaign owner...');
            const campaignQuery = new ContractCallQuery()
                .setContractId(this.contractId)
                .setGas(100000)
                .setFunction('getCampaign', new ContractFunctionParameters().addUint256(campaignId));

            const campaignResult = await campaignQuery.execute(client);
            const campaignOwner = campaignResult.getAddress(1);
            const campaignState = campaignResult.getUint8(7);
            const campaignDeadline = new Date(Number(campaignResult.getUint256(5)) * 1000);

            console.log('Campaign Owner (EVM):', campaignOwner);
            console.log('Campaign State:', campaignState);
            console.log('Campaign Deadline:', campaignDeadline.toLocaleString());
            console.log('Deadline passed:', new Date() > campaignDeadline);

            // Check if operator is the owner (this will cause revert)
            console.log('\n⚠️  WARNING: Backend operator signs ALL transactions!');
            console.log('Transaction will be signed by:', client.operatorAccountId?.toString());
            console.log('But smart contract checks msg.sender, which is the operator account.');
            console.log('If operator created the campaign, this will fail!');

            console.log('\n📤 Executing contribution transaction...');
            const transaction = new ContractExecuteTransaction()
                .setContractId(this.contractId)
                .setGas(300000)
                .setPayableAmount(new Hbar(amountInHbar))
                .setFunction(
                    'contribute',
                    new ContractFunctionParameters().addUint256(campaignId)
                );

            const txResponse = await transaction.execute(client);
            console.log('Transaction submitted:', txResponse.transactionId.toString());

            const receipt = await txResponse.getReceipt(client);
            console.log('✅ Transaction successful!');
            console.log('===========================================\n');

            return {
                success: true,
                transactionId: txResponse.transactionId.toString(),
                status: receipt.status.toString()
            };
        } catch (error) {
            console.error('\n❌ Contribution failed!');
            console.error('Error:', error.message);
            console.error('===========================================\n');
            throw new Error(`Failed to contribute: ${error.message}`);
        }
    }

    /**
     * Get campaign details from blockchain
     */
    async getCampaign(campaignId) {
        const client = getHederaClient();

        try {
            const query = new ContractCallQuery()
                .setContractId(this.contractId)
                .setGas(100000)
                .setFunction('getCampaign', new ContractFunctionParameters().addUint256(campaignId));

            const result = await query.execute(client);

            // Parse the result based on Campaign struct
            return {
                id: result.getUint256(0),
                owner: result.getAddress(1),
                title: result.getString(2),
                description: result.getString(3),
                fundingGoal: result.getUint256(4).toString(),
                deadline: new Date(Number(result.getUint256(5)) * 1000),
                amountRaised: result.getUint256(6).toString(),
                state: result.getUint8(7),
                category: result.getUint8(8),
                createdAt: new Date(Number(result.getUint256(9)) * 1000),
                fundsWithdrawn: result.getBool(10)
            };
        } catch (error) {
            console.error('Get campaign error:', error);
            throw new Error(`Failed to get campaign: ${error.message}`);
        }
    }

    /**
     * Get total number of campaigns
     */
    async getTotalCampaigns() {
        const client = getHederaClient();

        try {
            const query = new ContractCallQuery()
                .setContractId(this.contractId)
                .setGas(50000)
                .setFunction('getTotalCampaigns');

            const result = await query.execute(client);
            return result.getUint256(0);
        } catch (error) {
            console.error('Get total campaigns error:', error);
            throw new Error(`Failed to get total campaigns: ${error.message}`);
        }
    }

    /**
     * Withdraw funds from successful campaign
     */
    async withdrawFunds(campaignId) {
        const client = getHederaClient();

        try {
            const transaction = new ContractExecuteTransaction()
                .setContractId(this.contractId)
                .setGas(300000)
                .setFunction(
                    'withdrawFunds',
                    new ContractFunctionParameters().addUint256(campaignId)
                );

            const txResponse = await transaction.execute(client);
            const receipt = await txResponse.getReceipt(client);

            return {
                success: true,
                transactionId: txResponse.transactionId.toString(),
                status: receipt.status.toString()
            };
        } catch (error) {
            console.error('Withdraw funds error:', error);
            throw new Error(`Failed to withdraw funds: ${error.message}`);
        }
    }

    /**
     * Request refund from failed campaign
     */
    async requestRefund(campaignId) {
        const client = getHederaClient();

        try {
            const transaction = new ContractExecuteTransaction()
                .setContractId(this.contractId)
                .setGas(300000)
                .setFunction(
                    'requestRefund',
                    new ContractFunctionParameters().addUint256(campaignId)
                );

            const txResponse = await transaction.execute(client);
            const receipt = await txResponse.getReceipt(client);

            return {
                success: true,
                transactionId: txResponse.transactionId.toString(),
                status: receipt.status.toString()
            };
        } catch (error) {
            console.error('Request refund error:', error);
            throw new Error(`Failed to request refund: ${error.message}`);
        }
    }

    /**
     * Get campaign progress percentage
     */
    async getCampaignProgress(campaignId) {
        const client = getHederaClient();

        try {
            const query = new ContractCallQuery()
                .setContractId(this.contractId)
                .setGas(50000)
                .setFunction(
                    'getCampaignProgress',
                    new ContractFunctionParameters().addUint256(campaignId)
                );

            const result = await query.execute(client);
            return result.getUint256(0);
        } catch (error) {
            console.error('Get campaign progress error:', error);
            throw new Error(`Failed to get campaign progress: ${error.message}`);
        }
    }

    /**
     * Check if campaign goal is reached
     */
    async isGoalReached(campaignId) {
        const client = getHederaClient();

        try {
            const query = new ContractCallQuery()
                .setContractId(this.contractId)
                .setGas(50000)
                .setFunction(
                    'isGoalReached',
                    new ContractFunctionParameters().addUint256(campaignId)
                );

            const result = await query.execute(client);
            return result.getBool(0);
        } catch (error) {
            console.error('Is goal reached error:', error);
            throw new Error(`Failed to check if goal reached: ${error.message}`);
        }
    }

    /**
     * Update campaign state
     */
    async updateCampaignState(campaignId) {
        const client = getHederaClient();

        try {
            const transaction = new ContractExecuteTransaction()
                .setContractId(this.contractId)
                .setGas(150000)
                .setFunction(
                    'updateCampaignState',
                    new ContractFunctionParameters().addUint256(campaignId)
                );

            const txResponse = await transaction.execute(client);
            const receipt = await txResponse.getReceipt(client);

            return {
                success: true,
                transactionId: txResponse.transactionId.toString(),
                status: receipt.status.toString()
            };
        } catch (error) {
            console.error('Update campaign state error:', error);
            throw new Error(`Failed to update campaign state: ${error.message}`);
        }
    }

    /**
     * Get user's campaigns
     */
    async getUserCampaigns(walletAddress) {
        const client = getHederaClient();

        try {
            const query = new ContractCallQuery()
                .setContractId(this.contractId)
                .setGas(100000)
                .setFunction(
                    'getUserCampaigns',
                    new ContractFunctionParameters().addAddress(walletAddress)
                );

            const result = await query.execute(client);
            // Returns array of campaign IDs
            return result.getUint256Array(0);
        } catch (error) {
            console.error('Get user campaigns error:', error);
            throw new Error(`Failed to get user campaigns: ${error.message}`);
        }
    }

    /**
     * Get user's contributions
     */
    async getUserContributions(walletAddress) {
        const client = getHederaClient();

        try {
            const query = new ContractCallQuery()
                .setContractId(this.contractId)
                .setGas(100000)
                .setFunction(
                    'getUserContributions',
                    new ContractFunctionParameters().addAddress(walletAddress)
                );

            const result = await query.execute(client);
            // Returns array of campaign IDs user contributed to
            return result.getUint256Array(0);
        } catch (error) {
            console.error('Get user contributions error:', error);
            throw new Error(`Failed to get user contributions: ${error.message}`);
        }
    }
}

module.exports = new HederaService();
