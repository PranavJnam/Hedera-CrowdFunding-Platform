require("dotenv").config();
const { Client, AccountId, PrivateKey } = require("@hashgraph/sdk");

async function main() {
    console.log("--- Checking Credentials ---");

    const accountId = process.env.HEDERA_ACCOUNT_ID;
    const privateKey = process.env.HEDERA_PRIVATE_KEY;

    console.log("Account ID:", accountId);

    if (!privateKey) {
        throw new Error("Private Key is missing in .env file");
    }

    try {
        // Try to load the key. The SDK handles both ED25519 and ECDSA automatically usually,
        // but let's see if it parses correctly.
        const key = PrivateKey.fromString(privateKey);
        console.log("✅ Key Format is Valid!");
        console.log("Type:", key.toString().startsWith("302e") ? "ED25519 (Standard Hedera)" : "ECDSA (Ethereum Style)");
        
        // Setup client to test connection
        const client = Client.forTestnet().setOperator(accountId, key);
        
        // Simple query to verify the signature works
        // We will ask for the account balance. If the signature is wrong, this will fail.
        console.log("Testing connection to Hedera Network...");
        const balance = await new AccountBalanceQuery()
            .setAccountId(accountId)
            .execute(client);
            
        console.log("✅ SUCCESS! Current Balance: " + balance.hbars.toString());

    } catch (err) {
        console.error("\n❌ ERROR DETAILS:");
        if (err.message.includes("INVALID_SIGNATURE")) {
            console.error("The Key is correctly formatted, but it DOES NOT belong to Account " + accountId);
            console.error("Solution: Go to Hedera Portal and copy the 'Private Key' (DER encoded) again.");
        } else {
            console.error(err.message);
        }
    }
}

// Need to import Query for the test
const { AccountBalanceQuery } = require("@hashgraph/sdk");

main();