import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
    CAMPAIGN_STATES,
    CAMPAIGN_CATEGORIES,
    tinybarsToHbar,
    formatDate,
    getTimeRemaining
} from '../utils/constants';

function CampaignCard({ campaign }) {
    const navigate = useNavigate();

    const progress = campaign.fundingGoal
        ? ((parseFloat(campaign.amountRaised) / parseFloat(campaign.fundingGoal)) * 100).toFixed(0)
        : 0;

    return (
        <div className="campaign-card" onClick={() => navigate(`/campaign/${campaign.campaignId}`)}>
            <div className="campaign-card-header">
                <div style={{ marginBottom: '10px' }}>
                    <span className={`badge ${CAMPAIGN_STATES[campaign.state]?.class}`}>
                        {CAMPAIGN_STATES[campaign.state]?.label}
                    </span>
                    <span className="badge" style={{ marginLeft: '10px', backgroundColor: '#e0e0e0', color: '#000' }}>
                        {CAMPAIGN_CATEGORIES[campaign.category]}
                    </span>
                </div>
                <h3 className="campaign-card-title">{campaign.title}</h3>
                <p className="campaign-card-description">{campaign.description}</p>
            </div>

            <div className="campaign-card-body">
                <div className="progress-bar" style={{ marginBottom: '15px' }}>
                    <div className="progress-fill" style={{ width: `${Math.min(progress, 100)}%` }}></div>
                </div>

                <div className="campaign-stats">
                    <div className="stat">
                        <span className="stat-label">Raised</span>
                        <span className="stat-value">{tinybarsToHbar(campaign.amountRaised)} HBAR</span>
                    </div>
                    <div className="stat">
                        <span className="stat-label">Goal</span>
                        <span className="stat-value">{tinybarsToHbar(campaign.fundingGoal)} HBAR</span>
                    </div>
                </div>
            </div>

            <div className="campaign-card-footer">
                <span style={{ fontSize: '14px', color: '#666' }}>
                    {getTimeRemaining(campaign.deadline)}
                </span>
                <span style={{ fontSize: '14px', fontWeight: 'bold' }}>
                    {progress}% funded
                </span>
            </div>
        </div>
    );
}

export default CampaignCard;
