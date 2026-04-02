import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useWallet } from '../context/WalletContext';
import { campaignAPI, contributionAPI } from '../services/api';
import {
    CAMPAIGN_STATES,
    CAMPAIGN_CATEGORIES,
    tinybarsToHbar,
    formatDate,
    getTimeRemaining,
    hbarToTinybars
} from '../utils/constants';

function CampaignDetails() {
    const { id } = useParams();
    const { account, isConnected } = useWallet();

    const [campaign, setCampaign] = useState(null);
    const [contributions, setContributions] = useState([]);
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [showContributeModal, setShowContributeModal] = useState(false);
    const [contributeAmount, setContributeAmount] = useState('');
    const [contributing, setContributing] = useState(false);
    const [contributeError, setContributeError] = useState(null);

    useEffect(() => {
        fetchCampaignDetails();
    }, [id]);

    const fetchCampaignDetails = async () => {
        try {
            setLoading(true);
            const [campaignRes, contributionsRes, statsRes] = await Promise.all([
                campaignAPI.getOne(id),
                contributionAPI.getCampaignContributions(id),
                contributionAPI.getCampaignStats(id)
            ]);

            setCampaign(campaignRes.data.data);
            setContributions(contributionsRes.data.data);
            setStats(statsRes.data.stats);
            setError(null);
        } catch (err) {
            console.error('Error fetching campaign details:', err);
            setError('Failed to load campaign details');
        } finally {
            setLoading(false);
        }
    };

    const handleContribute = async (e) => {
        e.preventDefault();

        if (!isConnected) {
            setContributeError('Please connect your wallet first');
            return;
        }

        try {
            setContributing(true);
            setContributeError(null);

            await contributionAPI.create({
                campaignId: parseInt(id),
                contributorAddress: account,
                amount: contributeAmount
            });

            setShowContributeModal(false);
            setContributeAmount('');
            fetchCampaignDetails();
        } catch (err) {
            console.error('Error contributing:', err);
            setContributeError(err.response?.data?.message || 'Failed to contribute');
        } finally {
            setContributing(false);
        }
    };

    const handleWithdraw = async () => {
        try {
            await campaignAPI.withdraw(id, { ownerAddress: account });
            alert('Funds withdrawn successfully!');
            fetchCampaignDetails();
        } catch (err) {
            alert(err.response?.data?.message || 'Failed to withdraw funds');
        }
    };

    const handleRefund = async () => {
        try {
            await contributionAPI.requestRefund({
                campaignId: parseInt(id),
                contributorAddress: account
            });
            alert('Refund processed successfully!');
            fetchCampaignDetails();
        } catch (err) {
            alert(err.response?.data?.message || 'Failed to request refund');
        }
    };

    if (loading) {
        return (
            <div className="container">
                <div className="loading">Loading campaign details...</div>
            </div>
        );
    }

    if (error || !campaign) {
        return (
            <div className="container">
                <div className="error">{error || 'Campaign not found'}</div>
            </div>
        );
    }

    const progress = ((parseFloat(campaign.amountRaised) / parseFloat(campaign.fundingGoal)) * 100).toFixed(0);
    const isOwner = account?.toLowerCase() === campaign.ownerAddress?.toLowerCase();

    return (
        <div className="container">
            <div className="card">
                <div style={{ marginBottom: '20px' }}>
                    <span className={`badge ${CAMPAIGN_STATES[campaign.state]?.class}`}>
                        {CAMPAIGN_STATES[campaign.state]?.label}
                    </span>
                    <span className="badge" style={{ marginLeft: '10px', backgroundColor: '#e0e0e0', color: '#000' }}>
                        {CAMPAIGN_CATEGORIES[campaign.category]}
                    </span>
                </div>

                <h1 style={{ marginBottom: '20px' }}>{campaign.title}</h1>
                <p style={{ color: '#666', lineHeight: '1.6', marginBottom: '30px' }}>
                    {campaign.description}
                </p>

                <div className="progress-bar" style={{ marginBottom: '20px' }}>
                    <div className="progress-fill" style={{ width: `${Math.min(progress, 100)}%` }}></div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '30px' }}>
                    <div className="stat">
                        <span className="stat-label">Raised</span>
                        <span className="stat-value">{tinybarsToHbar(campaign.amountRaised)} HBAR</span>
                    </div>
                    <div className="stat">
                        <span className="stat-label">Goal</span>
                        <span className="stat-value">{tinybarsToHbar(campaign.fundingGoal)} HBAR</span>
                    </div>
                    <div className="stat">
                        <span className="stat-label">Progress</span>
                        <span className="stat-value">{progress}%</span>
                    </div>
                    <div className="stat">
                        <span className="stat-label">Time Remaining</span>
                        <span className="stat-value">{getTimeRemaining(campaign.deadline)}</span>
                    </div>
                    {stats && (
                        <>
                            <div className="stat">
                                <span className="stat-label">Contributors</span>
                                <span className="stat-value">{stats.uniqueContributors}</span>
                            </div>
                            <div className="stat">
                                <span className="stat-label">Contributions</span>
                                <span className="stat-value">{stats.totalContributions}</span>
                            </div>
                        </>
                    )}
                </div>

                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    {campaign.state === 0 && isConnected && !isOwner && (
                        <button
                            onClick={() => setShowContributeModal(true)}
                            className="btn btn-primary"
                        >
                            Contribute
                        </button>
                    )}

                    {campaign.state === 1 && isOwner && (
                        <button
                            onClick={handleWithdraw}
                            className="btn btn-success"
                        >
                            Withdraw Funds
                        </button>
                    )}

                    {(campaign.state === 2 || campaign.state === 3) && isConnected && (
                        <button
                            onClick={handleRefund}
                            className="btn btn-danger"
                        >
                            Request Refund
                        </button>
                    )}
                </div>
            </div>

            {/* Contributions List */}
            <div className="card">
                <h2 style={{ marginBottom: '20px' }}>Recent Contributions</h2>

                {contributions.length === 0 ? (
                    <p style={{ color: '#666', textAlign: 'center', padding: '20px' }}>
                        No contributions yet. Be the first to contribute!
                    </p>
                ) : (
                    <div style={{ overflowX: 'auto' }}>
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Contributor</th>
                                    <th>Amount</th>
                                    <th>Date</th>
                                </tr>
                            </thead>
                            <tbody>
                                {contributions.map((contribution) => (
                                    <tr key={contribution._id}>
                                        <td>{contribution.contributorAddress}</td>
                                        <td>{tinybarsToHbar(contribution.amount)} HBAR</td>
                                        <td>{formatDate(contribution.timestamp)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Contribute Modal */}
            {showContributeModal && (
                <div className="modal-overlay" onClick={() => setShowContributeModal(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <h2 className="modal-header">Contribute to Campaign</h2>

                        {contributeError && <div className="error">{contributeError}</div>}

                        <form onSubmit={handleContribute}>
                            <div className="form-group">
                                <label className="form-label">Amount (HBAR)</label>
                                <input
                                    type="number"
                                    value={contributeAmount}
                                    onChange={(e) => setContributeAmount(e.target.value)}
                                    className="form-control"
                                    required
                                    min="0.01"
                                    step="0.01"
                                    placeholder="Enter amount"
                                />
                            </div>

                            <div className="modal-footer">
                                <button
                                    type="button"
                                    onClick={() => setShowContributeModal(false)}
                                    className="btn btn-secondary"
                                    disabled={contributing}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="btn btn-primary"
                                    disabled={contributing}
                                >
                                    {contributing ? 'Contributing...' : 'Contribute'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

export default CampaignDetails;
