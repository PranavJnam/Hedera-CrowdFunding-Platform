const {
    Client,
    AccountId,
    PrivateKey,
    ContractCreateFlow,
    ContractFunctionParameters,
    AccountBalanceQuery,
    Hbar
} = require("@hashgraph/sdk");
const fs = require("fs");
const path = require("path");
require("dotenv").config();

async function main() {
    // Validate environment variables
    if (!process.env.HEDERA_ACCOUNT_ID || !process.env.HEDERA_PRIVATE_KEY) {
        throw new Error(
            "Environment variables HEDERA_ACCOUNT_ID and HEDERA_PRIVATE_KEY must be present"
        );
    }

    // Configure Hedera client
    const accountId = AccountId.fromString(process.env.HEDERA_ACCOUNT_ID);
    
    // FIX: Try DER format first (most common from Hedera portal)
    let privateKey;
    try {
        privateKey = PrivateKey.fromStringDer(process.env.HEDERA_PRIVATE_KEY);
        console.log("✅ Using DER-encoded private key");
    } catch (e1) {
        try {
            privateKey = PrivateKey.fromStringECDSA(process.env.HEDERA_PRIVATE_KEY);
            console.log("✅ Using ECDSA private key");
        } catch (e2) {
            try {
                privateKey = PrivateKey.fromStringED25519(process.env.HEDERA_PRIVATE_KEY);
                console.log("✅ Using ED25519 private key");
            } catch (e3) {
                throw new Error("Invalid private key format. Please check your .env file");
            }
        }
    }

    let client;
    if (process.env.HEDERA_NETWORK === "mainnet") {
        client = Client.forMainnet();
    } else {
        client = Client.forTestnet();
    }

    client.setOperator(accountId, privateKey);

    console.log("====================================");
    console.log("Hedera Crowdfunding Platform Deployment");
    console.log("====================================");
    console.log(`Network: ${process.env.HEDERA_NETWORK || "testnet"}`);
    console.log(`Operator Account: ${accountId.toString()}`);
    console.log("====================================\n");

    // Test connection first
    try {
        const balance = await new AccountBalanceQuery()
            .setAccountId(accountId)
            .execute(client);
        console.log(`✅ Account Balance: ${balance.hbars.toString()}`);
        
        if (balance.hbars.toBigNumber().isLessThan(5)) {
            console.log("⚠️  Warning: Low balance! You need at least 5 HBAR for deployment");
            console.log("Get free testnet HBAR from: https://portal.hedera.com\n");
            return;
        }
    } catch (error) {
        console.log("❌ Failed to connect to Hedera!");
        console.log("This means your Account ID or Private Key is wrong.");
        console.log("Error:", error.message);
        return;
    }

    try {
        // Read the compiled contract bytecode
        const contractBytecode = fs.readFileSync(
            path.join(__dirname, "../artifacts/contracts/CrowdfundingPlatform.sol/CrowdfundingPlatform.json")
        );
        const contractJson = JSON.parse(contractBytecode);
        const bytecode = contractJson.bytecode;

        if (!bytecode || bytecode === "0x") {
            throw new Error("Contract bytecode is empty. Please compile the contract first using 'npm run compile'");
        }

        console.log("📝 Deploying CrowdfundingPlatform contract...");
        console.log("⏳ This may take 1-2 minutes...\n");

        // Create the contract on Hedera with maximum gas
        const contractCreate = new ContractCreateFlow()
            .setGas(15000000)  // Maximum gas for large contracts
            .setBytecode(bytecode);

        const contractCreateSubmit = await contractCreate.execute(client);
        const contractCreateRx = await contractCreateSubmit.getReceipt(client);
        const contractId = contractCreateRx.contractId;

        console.log("✅ Contract deployed successfully!");
        console.log("====================================");
        console.log(`Contract ID: ${contractId.toString()}`);
        console.log("====================================\n");

        // Save deployment info
        const deploymentInfo = {
            network: process.env.HEDERA_NETWORK || "testnet",
            contractId: contractId.toString(),
            transactionId: contractCreateSubmit.transactionId.toString(),
            deployedAt: new Date().toISOString(),
            deployedBy: accountId.toString()
        };

        const deploymentPath = path.join(__dirname, "../deployment.json");
        fs.writeFileSync(deploymentPath, JSON.stringify(deploymentInfo, null, 2));

        console.log("💾 Deployment information saved to deployment.json");
        console.log("\n⚠️  IMPORTANT: Save the Contract ID for your backend configuration!");
        console.log(`Contract ID: ${contractId.toString()}\n`);

        console.log("📝 Next steps:");
        console.log("1. Update backend/.env with: CONTRACT_ID=" + contractId.toString());
        console.log("2. Start the backend: cd ../backend && npm run dev");
        console.log("3. Start the frontend: cd ../frontend && npm start\n");

    } catch (error) {
        console.error("❌ Deployment failed!");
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
        console.log("✅ Deployment script completed!");
        process.exit(0);
    })
    .catch((error) => {
        console.error("❌ Script failed:", error);
        process.exit(1);
    });