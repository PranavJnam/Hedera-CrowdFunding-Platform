const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

describe("CrowdfundingPlatform", function () {
    let crowdfundingPlatform;
    let owner;
    let campaignOwner;
    let contributor1;
    let contributor2;

    const FUNDING_GOAL = ethers.parseEther("10"); // 10 HBAR (in tinybars)
    const DURATION_DAYS = 30;
    const CATEGORY = 0; // Technology

    beforeEach(async function () {
        [owner, campaignOwner, contributor1, contributor2] = await ethers.getSigners();

        const CrowdfundingPlatform = await ethers.getContractFactory("CrowdfundingPlatform");
        crowdfundingPlatform = await CrowdfundingPlatform.deploy();
        await crowdfundingPlatform.waitForDeployment();
    });

    describe("Campaign Creation", function () {
        it("Should create a campaign successfully", async function () {
            const tx = await crowdfundingPlatform.connect(campaignOwner).createCampaign(
                "Test Campaign",
                "This is a test campaign",
                FUNDING_GOAL,
                DURATION_DAYS,
                CATEGORY
            );

            await expect(tx)
                .to.emit(crowdfundingPlatform, "CampaignCreated")
                .withArgs(
                    1,
                    campaignOwner.address,
                    "Test Campaign",
                    FUNDING_GOAL,
                    await time.latest() + DURATION_DAYS * 24 * 60 * 60,
                    CATEGORY
                );

            const campaign = await crowdfundingPlatform.getCampaign(1);
            expect(campaign.title).to.equal("Test Campaign");
            expect(campaign.fundingGoal).to.equal(FUNDING_GOAL);
            expect(campaign.state).to.equal(0); // Active
        });

        it("Should fail to create campaign with empty title", async function () {
            await expect(
                crowdfundingPlatform.createCampaign("", "Description", FUNDING_GOAL, DURATION_DAYS, CATEGORY)
            ).to.be.revertedWith("Title cannot be empty");
        });

        it("Should fail to create campaign with zero funding goal", async function () {
            await expect(
                crowdfundingPlatform.createCampaign("Title", "Description", 0, DURATION_DAYS, CATEGORY)
            ).to.be.revertedWith("Funding goal must be greater than 0");
        });

        it("Should increment campaign counter", async function () {
            await crowdfundingPlatform.createCampaign("Campaign 1", "Desc", FUNDING_GOAL, DURATION_DAYS, CATEGORY);
            await crowdfundingPlatform.createCampaign("Campaign 2", "Desc", FUNDING_GOAL, DURATION_DAYS, CATEGORY);

            const totalCampaigns = await crowdfundingPlatform.getTotalCampaigns();
            expect(totalCampaigns).to.equal(2);
        });
    });

    describe("Contributions", function () {
        beforeEach(async function () {
            await crowdfundingPlatform.connect(campaignOwner).createCampaign(
                "Test Campaign",
                "Description",
                FUNDING_GOAL,
                DURATION_DAYS,
                CATEGORY
            );
        });

        it("Should allow contributions to active campaign", async function () {
            const contributionAmount = ethers.parseEther("2");

            const tx = await crowdfundingPlatform.connect(contributor1).contribute(1, {
                value: contributionAmount
            });

            await expect(tx)
                .to.emit(crowdfundingPlatform, "ContributionReceived")
                .withArgs(1, contributor1.address, contributionAmount, await time.latest());

            const campaign = await crowdfundingPlatform.getCampaign(1);
            expect(campaign.amountRaised).to.equal(contributionAmount);
        });

        it("Should track contributor amounts", async function () {
            const contributionAmount = ethers.parseEther("2");

            await crowdfundingPlatform.connect(contributor1).contribute(1, {
                value: contributionAmount
            });

            const contributorAmount = await crowdfundingPlatform.getContributorAmount(1, contributor1.address);
            expect(contributorAmount).to.equal(contributionAmount);
        });

        it("Should mark campaign as successful when goal is reached", async function () {
            await crowdfundingPlatform.connect(contributor1).contribute(1, {
                value: FUNDING_GOAL
            });

            const campaign = await crowdfundingPlatform.getCampaign(1);
            expect(campaign.state).to.equal(1); // Successful
        });

        it("Should not allow campaign owner to contribute", async function () {
            await expect(
                crowdfundingPlatform.connect(campaignOwner).contribute(1, {
                    value: ethers.parseEther("1")
                })
            ).to.be.revertedWith("Owner cannot contribute to own campaign");
        });

        it("Should not allow zero contributions", async function () {
            await expect(
                crowdfundingPlatform.connect(contributor1).contribute(1, { value: 0 })
            ).to.be.revertedWith("Contribution must be greater than 0");
        });
    });

    describe("Fund Withdrawal", function () {
        beforeEach(async function () {
            await crowdfundingPlatform.connect(campaignOwner).createCampaign(
                "Test Campaign",
                "Description",
                FUNDING_GOAL,
                DURATION_DAYS,
                CATEGORY
            );
        });

        it("Should allow withdrawal when goal is reached", async function () {
            await crowdfundingPlatform.connect(contributor1).contribute(1, {
                value: FUNDING_GOAL
            });

            const initialBalance = await ethers.provider.getBalance(campaignOwner.address);

            const tx = await crowdfundingPlatform.connect(campaignOwner).withdrawFunds(1);
            const receipt = await tx.wait();

            // Calculate platform fee (1%)
            const platformFee = (FUNDING_GOAL * 100n) / 10000n;
            const expectedAmount = FUNDING_GOAL - platformFee;

            await expect(tx)
                .to.emit(crowdfundingPlatform, "FundsWithdrawn")
                .withArgs(1, campaignOwner.address, expectedAmount, platformFee);
        });

        it("Should not allow withdrawal before goal is reached", async function () {
            await crowdfundingPlatform.connect(contributor1).contribute(1, {
                value: ethers.parseEther("5") // Less than goal
            });

            await expect(
                crowdfundingPlatform.connect(campaignOwner).withdrawFunds(1)
            ).to.be.revertedWith("Campaign not successful");
        });

        it("Should not allow double withdrawal", async function () {
            await crowdfundingPlatform.connect(contributor1).contribute(1, {
                value: FUNDING_GOAL
            });

            await crowdfundingPlatform.connect(campaignOwner).withdrawFunds(1);

            await expect(
                crowdfundingPlatform.connect(campaignOwner).withdrawFunds(1)
            ).to.be.revertedWith("Funds already withdrawn");
        });

        it("Should only allow campaign owner to withdraw", async function () {
            await crowdfundingPlatform.connect(contributor1).contribute(1, {
                value: FUNDING_GOAL
            });

            await expect(
                crowdfundingPlatform.connect(contributor1).withdrawFunds(1)
            ).to.be.revertedWith("Only campaign owner can perform this action");
        });
    });

    describe("Refunds", function () {
        beforeEach(async function () {
            await crowdfundingPlatform.connect(campaignOwner).createCampaign(
                "Test Campaign",
                "Description",
                FUNDING_GOAL,
                DURATION_DAYS,
                CATEGORY
            );
        });

        it("Should allow refund when campaign fails", async function () {
            const contributionAmount = ethers.parseEther("5");

            await crowdfundingPlatform.connect(contributor1).contribute(1, {
                value: contributionAmount
            });

            // Fast forward past deadline
            await time.increase(DURATION_DAYS * 24 * 60 * 60 + 1);

            const initialBalance = await ethers.provider.getBalance(contributor1.address);

            const tx = await crowdfundingPlatform.connect(contributor1).requestRefund(1);

            await expect(tx)
                .to.emit(crowdfundingPlatform, "RefundIssued")
                .withArgs(1, contributor1.address, contributionAmount);
        });

        it("Should not allow refund before deadline", async function () {
            await crowdfundingPlatform.connect(contributor1).contribute(1, {
                value: ethers.parseEther("5")
            });

            await expect(
                crowdfundingPlatform.connect(contributor1).requestRefund(1)
            ).to.be.revertedWith("Campaign still active or deadline not reached");
        });

        it("Should not allow refund if campaign was successful", async function () {
            await crowdfundingPlatform.connect(contributor1).contribute(1, {
                value: FUNDING_GOAL
            });

            await time.increase(DURATION_DAYS * 24 * 60 * 60 + 1);

            await expect(
                crowdfundingPlatform.connect(contributor1).requestRefund(1)
            ).to.be.revertedWith("Campaign was successful");
        });
    });

    describe("Campaign Cancellation", function () {
        it("Should allow owner to cancel campaign with no contributions", async function () {
            await crowdfundingPlatform.connect(campaignOwner).createCampaign(
                "Test Campaign",
                "Description",
                FUNDING_GOAL,
                DURATION_DAYS,
                CATEGORY
            );

            const tx = await crowdfundingPlatform.connect(campaignOwner).cancelCampaign(1);

            await expect(tx)
                .to.emit(crowdfundingPlatform, "CampaignCancelled")
                .withArgs(1, campaignOwner.address);

            const campaign = await crowdfundingPlatform.getCampaign(1);
            expect(campaign.state).to.equal(3); // Cancelled
        });

        it("Should not allow cancellation with existing contributions", async function () {
            await crowdfundingPlatform.connect(campaignOwner).createCampaign(
                "Test Campaign",
                "Description",
                FUNDING_GOAL,
                DURATION_DAYS,
                CATEGORY
            );

            await crowdfundingPlatform.connect(contributor1).contribute(1, {
                value: ethers.parseEther("1")
            });

            await expect(
                crowdfundingPlatform.connect(campaignOwner).cancelCampaign(1)
            ).to.be.revertedWith("Cannot cancel campaign with contributions");
        });
    });

    describe("Platform Fees", function () {
        it("Should collect platform fees correctly", async function () {
            await crowdfundingPlatform.connect(campaignOwner).createCampaign(
                "Test Campaign",
                "Description",
                FUNDING_GOAL,
                DURATION_DAYS,
                CATEGORY
            );

            await crowdfundingPlatform.connect(contributor1).contribute(1, {
                value: FUNDING_GOAL
            });

            await crowdfundingPlatform.connect(campaignOwner).withdrawFunds(1);

            const platformFee = (FUNDING_GOAL * 100n) / 10000n;
            const platformBalance = await crowdfundingPlatform.platformBalance();

            expect(platformBalance).to.equal(platformFee);
        });

        it("Should allow platform owner to withdraw fees", async function () {
            await crowdfundingPlatform.connect(campaignOwner).createCampaign(
                "Test Campaign",
                "Description",
                FUNDING_GOAL,
                DURATION_DAYS,
                CATEGORY
            );

            await crowdfundingPlatform.connect(contributor1).contribute(1, {
                value: FUNDING_GOAL
            });

            await crowdfundingPlatform.connect(campaignOwner).withdrawFunds(1);

            const platformBalance = await crowdfundingPlatform.platformBalance();

            await crowdfundingPlatform.connect(owner).withdrawPlatformFees();

            const newPlatformBalance = await crowdfundingPlatform.platformBalance();
            expect(newPlatformBalance).to.equal(0);
        });
    });

    describe("View Functions", function () {
        beforeEach(async function () {
            await crowdfundingPlatform.connect(campaignOwner).createCampaign(
                "Test Campaign",
                "Description",
                FUNDING_GOAL,
                DURATION_DAYS,
                CATEGORY
            );
        });

        it("Should get campaign progress correctly", async function () {
            await crowdfundingPlatform.connect(contributor1).contribute(1, {
                value: ethers.parseEther("5") // 50% of goal
            });

            const progress = await crowdfundingPlatform.getCampaignProgress(1);
            expect(progress).to.equal(50);
        });

        it("Should check if goal is reached", async function () {
            await crowdfundingPlatform.connect(contributor1).contribute(1, {
                value: FUNDING_GOAL
            });

            const isReached = await crowdfundingPlatform.isGoalReached(1);
            expect(isReached).to.be.true;
        });

        it("Should get user campaigns", async function () {
            await crowdfundingPlatform.connect(campaignOwner).createCampaign(
                "Campaign 2",
                "Description",
                FUNDING_GOAL,
                DURATION_DAYS,
                CATEGORY
            );

            const userCampaigns = await crowdfundingPlatform.getUserCampaigns(campaignOwner.address);
            expect(userCampaigns.length).to.equal(2);
        });
    });
});
