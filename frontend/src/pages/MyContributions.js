import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWallet } from '../context/WalletContext';
import { contributionAPI } from '../services/api';
import { tinybarsToHbar, formatDate, CAMPAIGN_STATES } from '../utils/constants';

function MyContributions() {
    const { account, isConnected } = useWallet();
    const navigate = useNavigate();
    const [contributions, setContributions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (isConnected && account) {
            fetchMyContributions();
        }
    }, [account, isConnected]);

    const fetchMyContributions = async () => {
        try {
            setLoading(true);
            const response = await contributionAPI.getUserContributions(account);
            setContributions(response.data.data);
            setError(null);
        } catch (err) {
            console.error('Error fetching contributions:', err);
            setError('Failed to load your contributions');
        } finally {
            setLoading(false);
        }
    };

    if (!isConnected) {
        return (
            <div className="container">
                <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
                    <h2>Connect Your Wallet</h2>
                    <p style={{ marginTop: '15px', color: '#666' }}>
                        Please connect your wallet to view your contributions
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="container">
            <h1 style={{ marginBottom: '30px' }}>My Contributions</h1>

            {loading && <div className="loading">Loading your contributions...</div>}

            {error && <div className="error">{error}</div>}

            {!loading && contributions.length === 0 && (
                <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
                    <p style={{ color: '#666', fontSize: '18px' }}>
                        You haven't contributed to any campaigns yet.
                    </p>
                </div>
            )}

            {!loading && contributions.length > 0 && (
                <div className="card">
                    <div style={{ overflowX: 'auto' }}>
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Campaign</th>
                                    <th>Amount</th>
                                    <th>Date</th>
                                    <th>Status</th>
                                    <th>Refunded</th>
                                    <th>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {contributions.map((contribution) => (
                                    <tr key={contribution._id}>
                                        <td>{contribution.campaign?.title || 'Unknown'}</td>
                                        <td>{tinybarsToHbar(contribution.amount)} HBAR</td>
                                        <td>{formatDate(contribution.timestamp)}</td>
                                        <td>
                                            <span className={`badge ${CAMPAIGN_STATES[contribution.campaign?.state]?.class}`}>
                                                {CAMPAIGN_STATES[contribution.campaign?.state]?.label}
                                            </span>
                                        </td>
                                        <td>{contribution.refunded ? 'Yes' : 'No'}</td>
                                        <td>
                                            <button
                                                onClick={() => navigate(`/campaign/${contribution.campaignId}`)}
                                                className="btn btn-secondary"
                                                style={{ padding: '5px 10px', fontSize: '14px' }}
                                            >
                                                View
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}

export default MyContributions;
