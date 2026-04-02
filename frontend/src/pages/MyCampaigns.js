import React, { useState, useEffect } from 'react';
import { useWallet } from '../context/WalletContext';
import CampaignCard from '../components/CampaignCard';
import { campaignAPI } from '../services/api';

function MyCampaigns() {
    const { account, isConnected } = useWallet();
    const [campaigns, setCampaigns] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (isConnected && account) {
            fetchMyCampaigns();
        }
    }, [account, isConnected]);

    const fetchMyCampaigns = async () => {
        try {
            setLoading(true);
            const response = await campaignAPI.getUserCampaigns(account);
            setCampaigns(response.data.data);
            setError(null);
        } catch (err) {
            console.error('Error fetching campaigns:', err);
            setError('Failed to load your campaigns');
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
                        Please connect your wallet to view your campaigns
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="container">
            <h1 style={{ marginBottom: '30px' }}>My Campaigns</h1>

            {loading && <div className="loading">Loading your campaigns...</div>}

            {error && <div className="error">{error}</div>}

            {!loading && campaigns.length === 0 && (
                <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
                    <p style={{ color: '#666', fontSize: '18px' }}>
                        You haven't created any campaigns yet.
                    </p>
                </div>
            )}

            {!loading && campaigns.length > 0 && (
                <div className="grid">
                    {campaigns.map((campaign) => (
                        <CampaignCard key={campaign._id} campaign={campaign} />
                    ))}
                </div>
            )}
        </div>
    );
}

export default MyCampaigns;
