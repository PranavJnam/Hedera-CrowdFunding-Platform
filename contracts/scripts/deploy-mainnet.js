const {
    Client,
    AccountId,
    PrivateKey,
    ContractCreateFlow,
    ContractFunctionParameters
} = require("@hashgraph/sdk");
const fs = require("fs");
const path = require("path");
const readline = require("readline");
require("dotenv").config();

async function askConfirmation(question) {
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });

    return new Promise((resolve) => {
        rl.question(question, (answer) => {
            rl.close();
            resolve(answer.toLowerCase() === 'yes' || answer.toLowerCase() === 'y');
        });
    });
}

async function main() {
    console.log("⚠️  MAINNET DEPLOYMENT WARNING ⚠️");
    console.log("====================================");
    console.log("You are about to deploy to Hedera MAINNET!");
    console.log("This will use REAL HBAR from your account.");
    console.log("====================================\n");

    const confirmed = await askConfirmation("Are you sure you want to continue? (yes/no): ");

    if (!confirmed) {
        console.log("Deployment cancelled.");
        process.exit(0);
    }

    // Validate environment variables
    if (!process.env.HEDERA_MAINNET_ACCOUNT_ID || !process.env.HEDERA_MAINNET_PRIVATE_KEY) {
        throw new Error(
            "Environment variables HEDERA_MAINNET_ACCOUNT_ID and HEDERA_MAINNET_PRIVATE_KEY must be present"
        );
    }

    // Configure Hedera client for mainnet
    const accountId = AccountId.fromString(process.env.HEDERA_MAINNET_ACCOUNT_ID);
    const privateKey = PrivateKey.fromString(process.env.HEDERA_MAINNET_PRIVATE_KEY);
    const client = Client.forMainnet();
    client.setOperator(accountId, privateKey);

    console.log("\n====================================");
    console.log("Hedera Crowdfunding Platform - MAINNET Deployment");
    console.log("====================================");
    console.log(`Operator Account: ${accountId.toString()}`);
    console.log("====================================\n");

    try {
        // Read the compiled contract bytecode
        const contractBytecode = fs.readFileSync(
            path.join(__dirname, "../artifacts/contracts/CrowdfundingPlatform.sol/CrowdfundingPlatform.json")
        );
        const contractJson = JSON.parse(contractBytecode);
        const bytecode = contractJson.bytecode;

        if (!bytecode || bytecode === "0x") {
            throw new Error("Contract bytecode is empty. Please compile the contract first.");
        }

        console.log("📝 Deploying CrowdfundingPlatform contract to MAINNET...");
        console.log("⏳ This may take a moment...\n");

        // Create the contract on Hedera mainnet
        const contractCreate = new ContractCreateFlow()
            .setGas(150000)
            .setBytecode(bytecode)
            .setConstructorParameters(new ContractFunctionParameters());

        const contractCreateSubmit = await contractCreate.execute(client);
        const contractCreateRx = await contractCreateSubmit.getReceipt(client);
        const contractId = contractCreateRx.contractId;

        console.log("✅ Contract deployed successfully to MAINNET!");
        console.log("====================================");
        console.log(`Contract ID: ${contractId.toString()}`);
        console.log("====================================\n");

        // Get contract info
        const contractInfo = await contractCreateSubmit.getRecord(client);

        console.log("💰 Deployment Information:");
        console.log(`Transaction ID: ${contractCreateSubmit.transactionId.toString()}`);
        console.log(`Consensus Timestamp: ${contractInfo.consensusTimestamp.toString()}`);
        console.log("====================================\n");

        // Save deployment info
        const deploymentInfo = {
            network: "mainnet",
            contractId: contractId.toString(),
            transactionId: contractCreateSubmit.transactionId.toString(),
            deployedAt: new Date().toISOString(),
            deployedBy: accountId.toString()
        };

        const deploymentPath = path.join(__dirname, "../deployment-mainnet.json");
        fs.writeFileSync(deploymentPath, JSON.stringify(deploymentInfo, null, 2));

        console.log("💾 Mainnet deployment information saved to deployment-mainnet.json");
        console.log("\n⚠️  CRITICAL: Save this Contract ID securely!");
        console.log(`Contract ID: ${contractId.toString()}\n`);

        console.log("📝 Next steps:");
        console.log("1. Update production backend/.env with CONTRACT_ID");
        console.log("2. Update production frontend configuration");
        console.log("3. Ensure security audit is complete");
        console.log("4. Monitor contract on HashScan: https://hashscan.io/mainnet/contract/" + contractId.toString());

    } catch (error) {
        console.error("❌ MAINNET Deployment failed!");
        console.error("Error:", error.message);
        if (error.status) {
            console.error("Status:", error.status.toString());
        }
        process.exit(1);
    } finally {
        client.close();
    }
}

// Execute deployment
main()
    .then(() => {
        console.log("\n✅ MAINNET Deployment script completed!");
        process.exit(0);
    })
    .catch((error) => {
        console.error("\n❌ MAINNET Deployment failed:", error);
        process.exit(1);
    });
