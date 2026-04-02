// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title CrowdfundingPlatform
 * @dev A decentralized crowdfunding platform on Hedera Hashgraph
 * @notice This contract allows users to create campaigns, contribute funds, and manage refunds/withdrawals
 */
contract CrowdfundingPlatform {

    // Campaign states
    enum CampaignState {
        Active,
        Successful,
        Failed,
        Cancelled
    }

    // Campaign category enum
    enum Category {
        Technology,
        Art,
        Music,
        Film,
        Games,
        Food,
        Fashion,
        Publishing,
        Other
    }

    // Campaign structure
    struct Campaign {
        uint256 id;
        address payable owner;
        string title;
        string description;
        uint256 fundingGoal;
        uint256 deadline;
        uint256 amountRaised;
        CampaignState state;
        Category category;
        uint256 createdAt;
        bool fundsWithdrawn;
    }

    // Contribution structure
    struct Contribution {
        address contributor;
        uint256 amount;
        uint256 timestamp;
        bool refunded;
    }

    // State variables
    uint256 private campaignCounter;
    mapping(uint256 => Campaign) public campaigns;
    mapping(uint256 => Contribution[]) public campaignContributions;
    mapping(uint256 => mapping(address => uint256)) public contributorAmount;
    mapping(address => uint256[]) public userCampaigns;
    mapping(address => uint256[]) public userContributions;

    // Platform fee (1% = 100 basis points)
    uint256 public platformFeePercent = 100; // 1%
    uint256 public constant BASIS_POINTS = 10000;
    address payable public platformOwner;
    uint256 public platformBalance;

    // Events
    event CampaignCreated(
        uint256 indexed campaignId,
        address indexed owner,
        string title,
        uint256 fundingGoal,
        uint256 deadline,
        Category category
    );

    event ContributionReceived(
        uint256 indexed campaignId,
        address indexed contributor,
        uint256 amount,
        uint256 timestamp
    );

    event FundsWithdrawn(
        uint256 indexed campaignId,
        address indexed owner,
        uint256 amount,
        uint256 platformFee
    );

    event RefundIssued(
        uint256 indexed campaignId,
        address indexed contributor,
        uint256 amount
    );

    event CampaignStateChanged(
        uint256 indexed campaignId,
        CampaignState newState
    );

    event CampaignCancelled(
        uint256 indexed campaignId,
        address indexed owner
    );

    // Modifiers
    modifier onlyCampaignOwner(uint256 _campaignId) {
        require(
            campaigns[_campaignId].owner == msg.sender,
            "Only campaign owner can perform this action"
        );
        _;
    }

    modifier onlyPlatformOwner() {
        require(
            msg.sender == platformOwner,
            "Only platform owner can perform this action"
        );
        _;
    }

    modifier campaignExists(uint256 _campaignId) {
        require(
            _campaignId > 0 && _campaignId <= campaignCounter,
            "Campaign does not exist"
        );
        _;
    }

    modifier campaignActive(uint256 _campaignId) {
        require(
            campaigns[_campaignId].state == CampaignState.Active,
            "Campaign is not active"
        );
        _;
    }

    // Constructor
    constructor() {
        platformOwner = payable(msg.sender);
        campaignCounter = 0;
    }

    /**
     * @dev Create a new crowdfunding campaign
     * @param _title Campaign title
     * @param _description Campaign description
     * @param _fundingGoal Target funding amount in tinybars
     * @param _durationInDays Campaign duration in days
     * @param _category Campaign category
     */
    function createCampaign(
        string memory _title,
        string memory _description,
        uint256 _fundingGoal,
        uint256 _durationInDays,
        Category _category
    ) external returns (uint256) {
        require(bytes(_title).length > 0, "Title cannot be empty");
        require(bytes(_description).length > 0, "Description cannot be empty");
        require(_fundingGoal > 0, "Funding goal must be greater than 0");
        require(_durationInDays > 0 && _durationInDays <= 365, "Duration must be between 1 and 365 days");

        campaignCounter++;
        uint256 deadline = block.timestamp + (_durationInDays * 1 days);

        campaigns[campaignCounter] = Campaign({
            id: campaignCounter,
            owner: payable(msg.sender),
            title: _title,
            description: _description,
            fundingGoal: _fundingGoal,
            deadline: deadline,
            amountRaised: 0,
            state: CampaignState.Active,
            category: _category,
            createdAt: block.timestamp,
            fundsWithdrawn: false
        });

        userCampaigns[msg.sender].push(campaignCounter);

        emit CampaignCreated(
            campaignCounter,
            msg.sender,
            _title,
            _fundingGoal,
            deadline,
            _category
        );

        return campaignCounter;
    }

    /**
     * @dev Contribute to a campaign
     * @param _campaignId ID of the campaign
     */
    function contribute(uint256 _campaignId)
        external
        payable
        campaignExists(_campaignId)
        campaignActive(_campaignId)
    {
        Campaign storage campaign = campaigns[_campaignId];
        require(block.timestamp < campaign.deadline, "Campaign has ended");
        require(msg.value > 0, "Contribution must be greater than 0");
        require(msg.sender != campaign.owner, "Owner cannot contribute to own campaign");

        // Update campaign
        campaign.amountRaised += msg.value;

        // Record contribution
        campaignContributions[_campaignId].push(
            Contribution({
                contributor: msg.sender,
                amount: msg.value,
                timestamp: block.timestamp,
                refunded: false
            })
        );

        contributorAmount[_campaignId][msg.sender] += msg.value;

        // Track user contributions
        if (contributorAmount[_campaignId][msg.sender] == msg.value) {
            // First contribution to this campaign
            userContributions[msg.sender].push(_campaignId);
        }

        // Check if goal is reached
        if (campaign.amountRaised >= campaign.fundingGoal) {
            campaign.state = CampaignState.Successful;
            emit CampaignStateChanged(_campaignId, CampaignState.Successful);
        }

        emit ContributionReceived(
            _campaignId,
            msg.sender,
            msg.value,
            block.timestamp
        );
    }

    /**
     * @dev Withdraw funds from a successful campaign
     * @param _campaignId ID of the campaign
     */
    function withdrawFunds(uint256 _campaignId)
        external
        campaignExists(_campaignId)
        onlyCampaignOwner(_campaignId)
    {
        Campaign storage campaign = campaigns[_campaignId];

        // Check conditions
        require(!campaign.fundsWithdrawn, "Funds already withdrawn");
        require(
            campaign.state == CampaignState.Successful ||
            (block.timestamp >= campaign.deadline && campaign.amountRaised >= campaign.fundingGoal),
            "Campaign not successful"
        );

        // Update state if needed
        if (campaign.state == CampaignState.Active && campaign.amountRaised >= campaign.fundingGoal) {
            campaign.state = CampaignState.Successful;
            emit CampaignStateChanged(_campaignId, CampaignState.Successful);
        }

        campaign.fundsWithdrawn = true;

        // Calculate platform fee
        uint256 platformFee = (campaign.amountRaised * platformFeePercent) / BASIS_POINTS;
        uint256 amountToOwner = campaign.amountRaised - platformFee;

        // Update platform balance
        platformBalance += platformFee;

        // Transfer funds
        (bool success, ) = campaign.owner.call{value: amountToOwner}("");
        require(success, "Transfer to campaign owner failed");

        emit FundsWithdrawn(_campaignId, campaign.owner, amountToOwner, platformFee);
    }

    /**
     * @dev Request refund from a failed campaign
     * @param _campaignId ID of the campaign
     */
    function requestRefund(uint256 _campaignId)
        external
        campaignExists(_campaignId)
    {
        Campaign storage campaign = campaigns[_campaignId];

        require(
            block.timestamp >= campaign.deadline || campaign.state == CampaignState.Failed || campaign.state == CampaignState.Cancelled,
            "Campaign still active or deadline not reached"
        );
        require(
            campaign.amountRaised < campaign.fundingGoal || campaign.state == CampaignState.Cancelled,
            "Campaign was successful"
        );
        require(!campaign.fundsWithdrawn, "Funds already withdrawn");

        uint256 contributedAmount = contributorAmount[_campaignId][msg.sender];
        require(contributedAmount > 0, "No contribution found");

        // Update state if needed
        if (campaign.state == CampaignState.Active) {
            campaign.state = CampaignState.Failed;
            emit CampaignStateChanged(_campaignId, CampaignState.Failed);
        }

        // Reset contributor amount
        contributorAmount[_campaignId][msg.sender] = 0;

        // Mark contributions as refunded
        Contribution[] storage contributions = campaignContributions[_campaignId];
        for (uint256 i = 0; i < contributions.length; i++) {
            if (contributions[i].contributor == msg.sender && !contributions[i].refunded) {
                contributions[i].refunded = true;
            }
        }

        // Transfer refund
        (bool success, ) = payable(msg.sender).call{value: contributedAmount}("");
        require(success, "Refund transfer failed");

        emit RefundIssued(_campaignId, msg.sender, contributedAmount);
    }

    /**
     * @dev Cancel a campaign (only owner, only if no contributions yet)
     * @param _campaignId ID of the campaign
     */
    function cancelCampaign(uint256 _campaignId)
        external
        campaignExists(_campaignId)
        onlyCampaignOwner(_campaignId)
        campaignActive(_campaignId)
    {
        Campaign storage campaign = campaigns[_campaignId];
        require(campaign.amountRaised == 0, "Cannot cancel campaign with contributions");

        campaign.state = CampaignState.Cancelled;

        emit CampaignCancelled(_campaignId, msg.sender);
        emit CampaignStateChanged(_campaignId, CampaignState.Cancelled);
    }

    /**
     * @dev Update campaign state based on deadline
     * @param _campaignId ID of the campaign
     */
    function updateCampaignState(uint256 _campaignId)
        external
        campaignExists(_campaignId)
    {
        Campaign storage campaign = campaigns[_campaignId];

        if (campaign.state == CampaignState.Active && block.timestamp >= campaign.deadline) {
            if (campaign.amountRaised >= campaign.fundingGoal) {
                campaign.state = CampaignState.Successful;
            } else {
                campaign.state = CampaignState.Failed;
            }
            emit CampaignStateChanged(_campaignId, campaign.state);
        }
    }

    /**
     * @dev Platform owner withdraws collected fees
     */
    function withdrawPlatformFees() external onlyPlatformOwner {
        require(platformBalance > 0, "No fees to withdraw");

        uint256 amount = platformBalance;
        platformBalance = 0;

        (bool success, ) = platformOwner.call{value: amount}("");
        require(success, "Platform fee withdrawal failed");
    }

    /**
     * @dev Update platform fee percentage
     * @param _newFeePercent New fee percentage in basis points
     */
    function updatePlatformFee(uint256 _newFeePercent) external onlyPlatformOwner {
        require(_newFeePercent <= 1000, "Fee cannot exceed 10%"); // Max 10%
        platformFeePercent = _newFeePercent;
    }

    /**
     * @dev Get campaign details
     * @param _campaignId ID of the campaign
     */
    function getCampaign(uint256 _campaignId)
        external
        view
        campaignExists(_campaignId)
        returns (Campaign memory)
    {
        return campaigns[_campaignId];
    }

    /**
     * @dev Get all contributions for a campaign
     * @param _campaignId ID of the campaign
     */
    function getCampaignContributions(uint256 _campaignId)
        external
        view
        campaignExists(_campaignId)
        returns (Contribution[] memory)
    {
        return campaignContributions[_campaignId];
    }

    /**
     * @dev Get contributor's contribution amount
     * @param _campaignId ID of the campaign
     * @param _contributor Address of the contributor
     */
    function getContributorAmount(uint256 _campaignId, address _contributor)
        external
        view
        campaignExists(_campaignId)
        returns (uint256)
    {
        return contributorAmount[_campaignId][_contributor];
    }

    /**
     * @dev Get all campaigns created by a user
     * @param _user Address of the user
     */
    function getUserCampaigns(address _user)
        external
        view
        returns (uint256[] memory)
    {
        return userCampaigns[_user];
    }

    /**
     * @dev Get all campaigns a user has contributed to
     * @param _user Address of the user
     */
    function getUserContributions(address _user)
        external
        view
        returns (uint256[] memory)
    {
        return userContributions[_user];
    }

    /**
     * @dev Get total number of campaigns
     */
    function getTotalCampaigns() external view returns (uint256) {
        return campaignCounter;
    }

    /**
     * @dev Get contract balance
     */
    function getContractBalance() external view returns (uint256) {
        return address(this).balance;
    }

    /**
     * @dev Check if campaign deadline has passed
     * @param _campaignId ID of the campaign
     */
    function isDeadlinePassed(uint256 _campaignId)
        external
        view
        campaignExists(_campaignId)
        returns (bool)
    {
        return block.timestamp >= campaigns[_campaignId].deadline;
    }

    /**
     * @dev Check if campaign reached its goal
     * @param _campaignId ID of the campaign
     */
    function isGoalReached(uint256 _campaignId)
        external
        view
        campaignExists(_campaignId)
        returns (bool)
    {
        return campaigns[_campaignId].amountRaised >= campaigns[_campaignId].fundingGoal;
    }

    /**
     * @dev Get campaign progress percentage
     * @param _campaignId ID of the campaign
     */
    function getCampaignProgress(uint256 _campaignId)
        external
        view
        campaignExists(_campaignId)
        returns (uint256)
    {
        Campaign memory campaign = campaigns[_campaignId];
        if (campaign.fundingGoal == 0) return 0;
        return (campaign.amountRaised * 100) / campaign.fundingGoal;
    }
}
