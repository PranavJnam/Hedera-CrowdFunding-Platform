/**
 * Debug script to test contribution and identify issues
 *
 * Usage: node debug-contribution.js <campaignId> <contributorAccountId> <amountInHbar>
 * Example: node debug-contribution.js 1 0.0.12345 10
 */

require('dotenv').config();
const {
    Client,
    AccountId,
    PrivateKey,
    ContractExecuteTransaction,
    ContractCallQuery,
    ContractFunctionParameters,
    Hbar
} = require('@hashgraph/sdk');

async function debugContribution() {
    // Parse command line arguments
    const args = process.argv.slice(2);

    if (args.length < 3) {
        console.log('Usage: node debug-contribution.js <campaignId> <contributorAccountId> <amountInHbar>');
        console.log('Example: node debug-contribution.js 1 0.0.12345 10');
        process.exit(1);
    }

    const campaignId = parseInt(args[0]);
    const contributorAccountId = args[1];
    const amount = parseFloat(args[2]);

    console.log('=== Debug Contribution ===');
    console.log('Campaign ID:', campaignId);
    console.log('Contributor:', contributorAccountId);
    console.log('Amount:', amount, 'HBAR');
    console.log('Contract ID:', process.env.CONTRACT_ID);
    console.log('Network:', process.env.HEDERA_NETWORK);
    console.log('========================\n');

    // Setup client with contributor account
    let client;
    try {
        const accountId = AccountId.fromString(contributorAccountId);
        // For testing, we'll use the operator account's private key
        // In production, the user would sign with their own wallet
        const privateKey = PrivateKey.fromStringECDSA(process.env.HEDERA_PRIVATE_KEY);

        if (process.env.HEDERA_NETWORK === 'mainnet') {
            client = Client.forMainnet();
        } else {
            client = Client.forTestnet();
        }

        client.setOperator(accountId, privateKey);
    } catch (error) {
        console.error('❌ Failed to setup client:', error.message);
        process.exit(1);
    }

    try {
        // Step 1: Get campaign details from blockchain
        console.log('📋 Step 1: Fetching campaign details from blockchain...');
        const query = new ContractCallQuery()
            .setContractId(process.env.CONTRACT_ID)
            .setGas(100000)
            .setFunction('getCampaign', new ContractFunctionParameters().addUint256(campaignId));

        const result = await query.execute(client);

        const campaign = {
            id: result.getUint256(0).toString(),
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

        console.log('✅ Campaign found!');
        console.log('   Title:', campaign.title);
        console.log('   Owner:', campaign.owner);
        console.log('   State:', campaign.state, '(0=Active, 1=Successful, 2=Failed, 3=Cancelled)');
        console.log('   Goal:', (BigInt(campaign.fundingGoal) / BigInt(100000000)).toString(), 'HBAR');
        console.log('   Raised:', (BigInt(campaign.amountRaised) / BigInt(100000000)).toString(), 'HBAR');
        console.log('   Deadline:', campaign.deadline.toLocaleString());
        console.log('   Deadline passed:', new Date() > campaign.deadline);
        console.log();

        // Step 2: Validate contribution
        console.log('🔍 Step 2: Validating contribution...');

        let canContribute = true;
        const issues = [];

        // Check if campaign is active
        if (campaign.state !== 0) {
            canContribute = false;
            const states = ['Active', 'Successful', 'Failed', 'Cancelled'];
            issues.push(`Campaign is not active (state: ${states[campaign.state]})`);
        }

        // Check deadline
        if (new Date() > campaign.deadline) {
            canContribute = false;
            issues.push('Campaign deadline has passed');
        }

        // Check if contributor is owner
        // Note: This is tricky - we need to compare the EVM address
        // Hedera account IDs are converted to EVM addresses
        console.log('   Contributor Account ID:', contributorAccountId);
        console.log('   Campaign Owner (EVM):', campaign.owner);

        // Check amount
        if (amount <= 0) {
            canContribute = false;
            issues.push('Amount must be greater than 0');
        }

        if (issues.length > 0) {
            console.log('❌ Cannot contribute due to the following issues:');
            issues.forEach(issue => console.log('   -', issue));
            console.log();

            if (campaign.state !== 0) {
                console.log('💡 Solution: The campaign is not in Active state.');
                console.log('   This campaign cannot accept contributions.');
            }

            if (new Date() > campaign.deadline) {
                console.log('💡 Solution: The campaign deadline has passed.');
                console.log('   Create a new campaign with a future deadline.');
            }

            client.close();
            process.exit(1);
        }

        console.log('✅ All validation checks passed!');
        console.log();

        // Step 3: Attempt contribution
        console.log('💰 Step 3: Attempting blockchain contribution...');
        console.log('   Amount:', amount, 'HBAR');
        console.log('   Gas limit: 300000');
        console.log();

        const transaction = new ContractExecuteTransaction()
            .setContractId(process.env.CONTRACT_ID)
            .setGas(300000)
            .setPayableAmount(new Hbar(amount))
            .setFunction(
                'contribute',
                new ContractFunctionParameters().addUint256(campaignId)
            );

        console.log('📤 Submitting transaction...');
        const txResponse = await transaction.execute(client);

        console.log('⏳ Waiting for receipt...');
        const receipt = await txResponse.getReceipt(client);

        console.log('✅ Contribution successful!');
        console.log('   Transaction ID:', txResponse.transactionId.toString());
        console.log('   Status:', receipt.status.toString());
        console.log();

        // Step 4: Verify contribution
        console.log('✔️  Step 4: Verifying contribution...');
        const updatedQuery = new ContractCallQuery()
            .setContractId(process.env.CONTRACT_ID)
            .setGas(100000)
            .setFunction('getCampaign', new ContractFunctionParameters().addUint256(campaignId));

        const updatedResult = await updatedQuery.execute(client);
        const newAmountRaised = updatedResult.getUint256(6).toString();

        console.log('   Previous amount:', (BigInt(campaign.amountRaised) / BigInt(100000000)).toString(), 'HBAR');
        console.log('   New amount:', (BigInt(newAmountRaised) / BigInt(100000000)).toString(), 'HBAR');
        console.log('   Difference:', ((BigInt(newAmountRaised) - BigInt(campaign.amountRaised)) / BigInt(100000000)).toString(), 'HBAR');
        console.log();

        console.log('🎉 Contribution completed successfully!');

    } catch (error) {
        console.error('❌ Error:', error.message);

        if (error.message.includes('CONTRACT_REVERT_EXECUTED')) {
            console.log();
            console.log('=== Contract Reverted ===');
            console.log('The smart contract rejected the transaction. Possible reasons:');
            console.log('1. You are the campaign owner trying to contribute to your own campaign');
            console.log('2. The campaign is not in Active state (check state above)');
            console.log('3. The campaign deadline has passed');
            console.log('4. The contribution amount is 0 or invalid');
            console.log();
            console.log('💡 To fix:');
            console.log('   - Use a different account (not the campaign owner)');
            console.log('   - Ensure the campaign is Active (state = 0)');
            console.log('   - Check the deadline is in the future');
            console.log('   - Use a valid amount greater than 0');
        } else if (error.message.includes('INSUFFICIENT_PAYER_BALANCE')) {
            console.log();
            console.log('💡 Solution: Your account does not have enough HBAR.');
            console.log('   Get more test HBAR from: https://portal.hedera.com/');
        }

        process.exit(1);
    } finally {
        client.close();
    }
}

debugContribution().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
});
