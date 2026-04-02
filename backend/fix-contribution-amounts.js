/**
 * Fix contribution amounts that were stored as HBAR instead of tinybars
 *
 * This script:
 * 1. Finds all contributions with amounts less than 1000 (likely stored as HBAR)
 * 2. Converts them to tinybars (multiply by 100,000,000)
 * 3. Updates the database
 */

require('dotenv').config();
const mongoose = require('mongoose');
const Contribution = require('./src/models/Contribution');
const Campaign = require('./src/models/Campaign');

async function fixContributionAmounts() {
    try {
        // Connect to MongoDB
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('✅ Connected to MongoDB\n');

        // Get all contributions
        const contributions = await Contribution.find();
        console.log(`Found ${contributions.length} total contributions\n`);

        let fixedCount = 0;
        let alreadyCorrect = 0;

        for (const contribution of contributions) {
            const currentAmount = BigInt(contribution.amount);

            // If amount is less than 100,000,000 (1 HBAR in tinybars),
            // it's likely stored as HBAR and needs conversion
            if (currentAmount < BigInt(100000000)) {
                console.log(`📝 Fixing Contribution ${contribution._id}:`);
                console.log(`   Current (HBAR): ${currentAmount.toString()}`);

                // Convert to tinybars
                const correctAmount = currentAmount * BigInt(100000000);
                console.log(`   Fixed (tinybars): ${correctAmount.toString()}`);
                console.log(`   Display: ${(Number(correctAmount) / 100000000).toFixed(2)} HBAR\n`);

                // Update the contribution
                await Contribution.findByIdAndUpdate(contribution._id, {
                    amount: correctAmount.toString()
                });

                fixedCount++;
            } else {
                alreadyCorrect++;
            }
        }

        console.log('=================================');
        console.log('✅ Migration Complete!');
        console.log('=================================');
        console.log(`Fixed: ${fixedCount} contributions`);
        console.log(`Already correct: ${alreadyCorrect} contributions`);
        console.log(`Total: ${contributions.length} contributions\n`);

        // Now recalculate campaign amounts
        console.log('📊 Recalculating campaign amounts...\n');

        const campaigns = await Campaign.find();

        for (const campaign of campaigns) {
            const campaignContributions = await Contribution.find({
                campaignId: campaign.campaignId
            });

            let totalAmount = BigInt(0);
            campaignContributions.forEach(contrib => {
                totalAmount += BigInt(contrib.amount);
            });

            console.log(`Campaign ${campaign.campaignId}: ${campaign.title}`);
            console.log(`   Old amount: ${campaign.amountRaised} tinybars (${(Number(campaign.amountRaised) / 100000000).toFixed(2)} HBAR)`);
            console.log(`   New amount: ${totalAmount.toString()} tinybars (${(Number(totalAmount) / 100000000).toFixed(2)} HBAR)`);

            await Campaign.findByIdAndUpdate(campaign._id, {
                amountRaised: totalAmount.toString()
            });

            console.log(`   ✅ Updated\n`);
        }

        console.log('✅ All done! Your contributions should now display correctly.\n');

    } catch (error) {
        console.error('❌ Error:', error);
    } finally {
        await mongoose.connection.close();
        console.log('Disconnected from MongoDB');
    }
}

// Run the fix
fixContributionAmounts()
    .then(() => {
        console.log('\n🎉 Success! Restart your backend and refresh the frontend.');
        process.exit(0);
    })
    .catch((error) => {
        console.error('Fatal error:', error);
        process.exit(1);
    });
