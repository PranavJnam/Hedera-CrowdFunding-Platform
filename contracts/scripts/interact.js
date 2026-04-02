const {
    Client,
    AccountId,
    PrivateKey,
    ContractExecuteTransaction,
    ContractCallQuery,
    ContractFunctionParameters,
    Hbar
} = require("@hashgraph/sdk");
const fs = require("fs");
const path = require("path");
require("dotenv").config();

// Load deployment info
function getContractId() {
    const deploymentPath = path.join(__dirname, "../deployment.json");
    if (!fs.existsSync(deploymentPath)) {
        throw new Error("Deployment file not found. Please deploy the contract first.");
    }
    const deployment = JSON.parse(fs.readFileSync(deploymentPath));
    return deployment.contractId;
}

async function setupClient() {
    const accountId = AccountId.fromString(process.env.HEDERA_ACCOUNT_ID);
    const privateKey = PrivateKey.fromString(process.env.HEDERA_PRIVATE_KEY);

    let client;
    if (process.env.HEDERA_NETWORK === "mainnet") {
        client = Client.forMainnet();
    } else {
        client = Client.forTestnet();
    }

    client.setOperator(accountId, privateKey);
    return { client, accountId };
}

// Example: Create a campaign
async function createCampaign(title, description, goalInHbar, durationDays, category) {
    const { client, accountId } = await setupClient();
    const contractId = getContractId();

    console.log(`\n📝 Creating campaign: "${title}"`);

    try {
        // Convert HBAR to tinybars (1 HBAR = 100,000,000 tinybars)
        const goalInTinybars = Math.floor(goalInHbar * 100000000);

        const transaction = new ContractExecuteTransaction()
            .setContractId(contractId)
            .setGas(200000)
            .setFunction(
                "createCampaign",
                new ContractFunctionParameters()
                    .addString(title)
                    .addString(description)
                    .addUint256(goalInTinybars)
                    .addUint256(durationDays)
                    .addUint8(category) // 0=Technology, 1=Art, etc.
            );

        const txResponse = await transaction.execute(client);
        const receipt = await txResponse.getReceipt(client);

        console.log("✅ Campaign created successfully!");
        console.log(`Transaction ID: ${txResponse.transactionId.toString()}`);
        console.log(`Status: ${receipt.status.toString()}\n`);

        client.close();
        return receipt;
    } catch (error) {
        console.error("❌ Campaign creation failed:", error.message);
        client.close();
        throw error;
    }
}

// Example: Get total campaigns
async function getTotalCampaigns() {
    const { client } = await setupClient();
    const contractId = getContractId();

    console.log("\n📊 Querying total campaigns...");

    try {
        const query = new ContractCallQuery()
            .setContractId(contractId)
            .setGas(100000)
            .setFunction("getTotalCampaigns");

        const result = await query.execute(client);
        const totalCampaigns = result.getUint256(0);

        console.log(`✅ Total Campaigns: ${totalCampaigns.toString()}\n`);

        client.close();
        return totalCampaigns;
    } catch (error) {
        console.error("❌ Query failed:", error.message);
        client.close();
        throw error;
    }
}

// Example: Contribute to a campaign
async function contribute(campaignId, amountInHbar) {
    const { client } = await setupClient();
    const contractId = getContractId();

    console.log(`\n💰 Contributing ${amountInHbar} HBAR to campaign ${campaignId}...`);

    try {
        const transaction = new ContractExecuteTransaction()
            .setContractId(contractId)
            .setGas(200000)
            .setPayableAmount(new Hbar(amountInHbar))
            .setFunction(
                "contribute",
                new ContractFunctionParameters().addUint256(campaignId)
            );

        const txResponse = await transaction.execute(client);
        const receipt = await txResponse.getReceipt(client);

        console.log("✅ Contribution successful!");
        console.log(`Transaction ID: ${txResponse.transactionId.toString()}`);
        console.log(`Status: ${receipt.status.toString()}\n`);

        client.close();
        return receipt;
    } catch (error) {
        console.error("❌ Contribution failed:", error.message);
        client.close();
        throw error;
    }
}

// Main execution
async function main() {
    const args = process.argv.slice(2);
    const command = args[0];

    try {
        switch (command) {
            case "create":
                // Example: node scripts/interact.js create "My Campaign" "Description" 100 30 0
                await createCampaign(
                    args[1] || "Test Campaign",
                    args[2] || "Test Description",
                    parseFloat(args[3]) || 100,
                    parseInt(args[4]) || 30,
                    parseInt(args[5]) || 0
                );
                break;

            case "total":
                await getTotalCampaigns();
                break;

            case "contribute":
                // Example: node scripts/interact.js contribute 1 10
                await contribute(parseInt(args[1]), parseFloat(args[2]));
                break;

            default:
                console.log("Usage:");
                console.log("  node scripts/interact.js create <title> <description> <goalHBAR> <days> <category>");
                console.log("  node scripts/interact.js total");
                console.log("  node scripts/interact.js contribute <campaignId> <amountHBAR>");
                break;
        }
    } catch (error) {
        console.error("Script execution failed:", error);
        process.exit(1);
    }
}

if (require.main === module) {
    main();
}

module.exports = {
    createCampaign,
    getTotalCampaigns,
    contribute
};
