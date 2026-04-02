# Crowdfunding Smart Contracts

This directory contains the Solidity smart contracts for the Hedera Crowdfunding Platform.

## Contract Overview

### CrowdfundingPlatform.sol

The main smart contract that handles all crowdfunding operations:

- **Campaign Creation**: Create campaigns with customizable goals, deadlines, and categories
- **Contributions**: Accept HBAR contributions from backers
- **Fund Management**: Automatic fund release/refund based on campaign success/failure
- **Platform Fees**: Built-in fee collection (1% default)
- **State Management**: Track campaign states (Active, Successful, Failed, Cancelled)

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create a `.env` file based on `.env.example`:
```bash
cp .env.example .env
```

3. Add your Hedera testnet credentials to `.env`:
   - Get a testnet account from [Hedera Portal](https://portal.hedera.com)
   - Fund it with testnet HBAR from the faucet

## Compilation

Compile the smart contracts:

```bash
npm run compile
```

This will create artifacts in the `artifacts/` directory.

## Testing

Run the test suite (uses Hardhat's local blockchain):

```bash
npm test
```

## Deployment

### Testnet Deployment

1. Ensure your `.env` file has testnet credentials
2. Compile the contracts
3. Run the deployment script:

```bash
npm run deploy
```

This will:
- Deploy the contract to Hedera testnet
- Save deployment info to `deployment.json`
- Display the Contract ID for configuration

### Mainnet Deployment

⚠️ **WARNING**: This uses real HBAR!

```bash
npm run deploy:mainnet
```

## Interacting with Deployed Contracts

Use the interaction script to test contract functions:

```bash
# Create a campaign
node scripts/interact.js create "My Campaign" "Description" 100 30 0

# Get total campaigns
node scripts/interact.js total

# Contribute to a campaign
node scripts/interact.js contribute 1 10
```

## Contract Functions

### Public Functions

- `createCampaign()` - Create a new campaign
- `contribute()` - Contribute HBAR to a campaign
- `withdrawFunds()` - Campaign owner withdraws funds (if successful)
- `requestRefund()` - Contributor requests refund (if failed)
- `cancelCampaign()` - Owner cancels campaign (no contributions only)
- `updateCampaignState()` - Update campaign state based on deadline

### View Functions

- `getCampaign()` - Get campaign details
- `getCampaignContributions()` - Get all contributions
- `getContributorAmount()` - Get contributor's total contribution
- `getUserCampaigns()` - Get campaigns created by user
- `getUserContributions()` - Get campaigns user contributed to
- `getTotalCampaigns()` - Get total number of campaigns
- `getCampaignProgress()` - Get funding progress percentage
- `isGoalReached()` - Check if goal is reached
- `isDeadlinePassed()` - Check if deadline passed

### Admin Functions (Platform Owner Only)

- `withdrawPlatformFees()` - Withdraw collected platform fees
- `updatePlatformFee()` - Update platform fee percentage

## Campaign States

- **0 - Active**: Campaign is ongoing and accepting contributions
- **1 - Successful**: Goal reached, funds can be withdrawn
- **2 - Failed**: Deadline passed without reaching goal, refunds available
- **3 - Cancelled**: Campaign cancelled by owner (no contributions)

## Campaign Categories

- 0 - Technology
- 1 - Art
- 2 - Music
- 3 - Film
- 4 - Games
- 5 - Food
- 6 - Fashion
- 7 - Publishing
- 8 - Other

## Important Notes

1. **HBAR Amounts**: All amounts are in tinybars (1 HBAR = 100,000,000 tinybars)
2. **Platform Fee**: Default 1% fee on successful campaigns
3. **Gas Limits**: Adjust gas limits in scripts based on network conditions
4. **Security**: Never commit `.env` file with private keys

## Deployment Artifacts

- `deployment.json` - Testnet deployment info
- `deployment-mainnet.json` - Mainnet deployment info (if deployed)
- `artifacts/` - Compiled contract bytecode and ABI

## Troubleshooting

### "Insufficient HBAR balance"
Get more testnet HBAR from the faucet at portal.hedera.com

### "Contract deployment failed"
- Check your account credentials in `.env`
- Ensure you have sufficient HBAR balance
- Verify network connectivity

### "Transaction failed"
- Increase gas limit in the transaction
- Check function parameters
- Verify contract state allows the operation

## Security Considerations

- Smart contracts handle real value - test thoroughly
- Consider getting a professional audit before mainnet deployment
- Use testnet extensively before mainnet
- Implement proper access controls
- Monitor for unusual activity

## Resources

- [Hedera Documentation](https://docs.hedera.com)
- [Hedera SDK Documentation](https://docs.hedera.com/hedera/sdks-and-apis/sdks)
- [Solidity Documentation](https://docs.soliditylang.org/)
- [HashScan Explorer](https://hashscan.io)

## License

MIT License
