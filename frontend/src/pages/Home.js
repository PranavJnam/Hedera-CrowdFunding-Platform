import React, { useState, useEffect } from 'react';
import CampaignCard from '../components/CampaignCard';
import { campaignAPI } from '../services/api';
import { CATEGORY_OPTIONS, CAMPAIGN_STATES } from '../utils/constants';

function Home() {
    const [campaigns, setCampaigns] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [filters, setFilters] = useState({
        state: '',
        category: ''
    });

    useEffect(() => {
        fetchCampaigns();
    }, [filters]);

    const fetchCampaigns = async () => {
        try {
            setLoading(true);
            const params = {};
            if (filters.state !== '') params.state = filters.state;
            if (filters.category !== '') params.category = filters.category;

            const response = await campaignAPI.getAll(params);
            setCampaigns(response.data.data);
            setError(null);
        } catch (err) {
            console.error('Error fetching campaigns:', err);
            setError('Failed to load campaigns');
        } finally {
            setLoading(false);
        }
    };

    const handleFilterChange = (e) => {
        setFilters({
            ...filters,
            [e.target.name]: e.target.value
        });
    };

    return (
        <div className="container">
            <div style={{ marginBottom: '30px' }}>
                <h1 style={{ marginBottom: '20px' }}>Explore Campaigns</h1>

                <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap' }}>
                    <div style={{ flex: '1', minWidth: '200px' }}>
                        <select
                            name="state"
                            value={filters.state}
                            onChange={handleFilterChange}
                            className="select"
                        >
                            <option value="">All States</option>
                            {Object.entries(CAMPAIGN_STATES).map(([value, { label }]) => (
                                <option key={value} value={value}>
                                    {label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div style={{ flex: '1', minWidth: '200px' }}>
                        <select
                            name="category"
                            value={filters.category}
                            onChange={handleFilterChange}
                            className="select"
                        >
                            <option value="">All Categories</option>
                            {CATEGORY_OPTIONS.map(({ value, label }) => (
                                <option key={value} value={value}>
                                    {label}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>

            {loading && <div className="loading">Loading campaigns...</div>}

            {error && <div className="error">{error}</div>}

            {!loading && campaigns.length === 0 && (
                <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
                    <p style={{ color: '#666', fontSize: '18px' }}>
                        No campaigns found. Be the first to create one!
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

export default Home;
