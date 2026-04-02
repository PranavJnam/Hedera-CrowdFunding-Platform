const { Client, AccountId, PrivateKey } = require('@hashgraph/sdk');

let client;

const initHederaClient = () => {
    try {
        const accountId = AccountId.fromString(process.env.HEDERA_ACCOUNT_ID);

        // Parse private key - use ECDSA for your account type
        const privateKey = PrivateKey.fromStringECDSA(process.env.HEDERA_PRIVATE_KEY);

        if (process.env.HEDERA_NETWORK === 'mainnet') {
            client = Client.forMainnet();
        } else {
            client = Client.forTestnet();
        }

        client.setOperator(accountId, privateKey);

        console.log(`Hedera Client initialized for ${process.env.HEDERA_NETWORK}`);
        console.log(`Operator Account: ${accountId.toString()}`);
        console.log(`Operator Public Key: ${privateKey.publicKey.toString()}`);

        return client;
    } catch (error) {
        console.error('Error initializing Hedera client:', error.message);
        console.error('Check HEDERA_ACCOUNT_ID and HEDERA_PRIVATE_KEY in .env');
        throw error;
    }
};

const getHederaClient = () => {
    if (!client) {
        return initHederaClient();
    }
    return client;
};

module.exports = {
    initHederaClient,
    getHederaClient
};
