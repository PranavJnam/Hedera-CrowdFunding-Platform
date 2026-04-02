import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminAPI } from '../services/api';
import { tinybarsToHbar, formatDate, CAMPAIGN_STATES, CAMPAIGN_CATEGORIES } from '../utils/constants';

function AdminDashboard() {
    const navigate = useNavigate();
    const [stats, setStats] = useState(null);
    const [campaigns, setCampaigns] = useState([]);
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [activeTab, setActiveTab] = useState('overview');

    useEffect(() => {
        fetchAdminData();
    }, []);

    const fetchAdminData = async () => {
        try {
            setLoading(true);
            const [statsRes, campaignsRes, transactionsRes] = await Promise.all([
                adminAPI.getStats(),
                adminAPI.getAllCampaigns({ page: 1, limit: 10 }),
                adminAPI.getAllTransactions({ page: 1, limit: 10 })
            ]);

            setStats(statsRes.data.stats);
            setCampaigns(campaignsRes.data.data);
            setTransactions(transactionsRes.data.data);
            setError(null);
        } catch (err) {
            console.error('Error fetching admin data:', err);
            setError('Failed to load admin data');
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="container">
                <div className="loading">Loading dashboard...</div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="container">
                <div className="error">{error}</div>
            </div>
        );
    }

    return (
        <div className="container">
            <h1 style={{ marginBottom: '30px' }}>Admin Dashboard</h1>

            {/* Tabs */}
            <div style={{ marginBottom: '20px', borderBottom: '2px solid #eee' }}>
                <button
                    onClick={() => setActiveTab('overview')}
                    style={{
                        padding: '10px 20px',
                        border: 'none',
                        background: 'none',
                        borderBottom: activeTab === 'overview' ? '3px solid #6200ea' : 'none',
                        fontWeight: activeTab === 'overview' ? 'bold' : 'normal',
                        cursor: 'pointer'
                    }}
                >
                    Overview
                </button>
                <button
                    onClick={() => setActiveTab('campaigns')}
                    style={{
                        padding: '10px 20px',
                        border: 'none',
                        background: 'none',
                        borderBottom: activeTab === 'campaigns' ? '3px solid #6200ea' : 'none',
                        fontWeight: activeTab === 'campaigns' ? 'bold' : 'normal',
                        cursor: 'pointer',
                        marginLeft: '10px'
                    }}
                >
                    Campaigns
                </button>
                <button
                    onClick={() => setActiveTab('transactions')}
                    style={{
                        padding: '10px 20px',
                        border: 'none',
                        background: 'none',
                        borderBottom: activeTab === 'transactions' ? '3px solid #6200ea' : 'none',
                        fontWeight: activeTab === 'transactions' ? 'bold' : 'normal',
                        cursor: 'pointer',
                        marginLeft: '10px'
                    }}
                >
                    Transactions
                </button>
            </div>

            {/* Overview Tab */}
            {activeTab === 'overview' && stats && (
                <div>
                    <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))' }}>
                        <div className="card">
                            <div className="stat">
                                <span className="stat-label">Total Campaigns</span>
                                <span className="stat-value">{stats.campaigns.total}</span>
                            </div>
                        </div>
                        <div className="card">
                            <div className="stat">
                                <span className="stat-label">Active Campaigns</span>
                                <span className="stat-value">{stats.campaigns.active}</span>
                            </div>
                        </div>
                        <div className="card">
                            <div className="stat">
                                <span className="stat-label">Successful Campaigns</span>
                                <span className="stat-value">{stats.campaigns.successful}</span>
                            </div>
                        </div>
                        <div className="card">
                            <div className="stat">
                                <span className="stat-label">Total Users</span>
                                <span className="stat-value">{stats.users.total}</span>
                            </div>
                        </div>
                        <div className="card">
                            <div className="stat">
                                <span className="stat-label">Total Contributions</span>
                                <span className="stat-value">{stats.contributions.total}</span>
                            </div>
                        </div>
                        <div className="card">
                            <div className="stat">
                                <span className="stat-label">Total Funds Raised</span>
                                <span className="stat-value">{tinybarsToHbar(stats.funds.totalRaised)} HBAR</span>
                            </div>
                        </div>
                    </div>

                    <div className="card" style={{ marginTop: '20px' }}>
                        <h2 style={{ marginBottom: '15px' }}>Campaign Distribution</h2>
                        <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
                            <div style={{ flex: 1, minWidth: '200px' }}>
                                <p><strong>Active:</strong> {stats.campaigns.active}</p>
                                <p><strong>Successful:</strong> {stats.campaigns.successful}</p>
                                <p><strong>Failed:</strong> {stats.campaigns.failed}</p>
                                <p><strong>Cancelled:</strong> {stats.campaigns.cancelled}</p>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Campaigns Tab */}
            {activeTab === 'campaigns' && (
                <div className="card">
                    <h2 style={{ marginBottom: '20px' }}>Recent Campaigns</h2>
                    <div style={{ overflowX: 'auto' }}>
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Title</th>
                                    <th>Category</th>
                                    <th>Goal</th>
                                    <th>Raised</th>
                                    <th>State</th>
                                    <th>Created</th>
                                    <th>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {campaigns.map((campaign) => (
                                    <tr key={campaign._id}>
                                        <td>{campaign.campaignId}</td>
                                        <td>{campaign.title}</td>
                                        <td>{CAMPAIGN_CATEGORIES[campaign.category]}</td>
                                        <td>{tinybarsToHbar(campaign.fundingGoal)} HBAR</td>
                                        <td>{tinybarsToHbar(campaign.amountRaised)} HBAR</td>
                                        <td>
                                            <span className={`badge ${CAMPAIGN_STATES[campaign.state]?.class}`}>
                                                {CAMPAIGN_STATES[campaign.state]?.label}
                                            </span>
                                        </td>
                                        <td>{formatDate(campaign.createdAt)}</td>
                                        <td>
                                            <button
                                                onClick={() => navigate(`/campaign/${campaign.campaignId}`)}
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

            {/* Transactions Tab */}
            {activeTab === 'transactions' && (
                <div className="card">
                    <h2 style={{ marginBottom: '20px' }}>Recent Transactions</h2>
                    <div style={{ overflowX: 'auto' }}>
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Campaign</th>
                                    <th>Contributor</th>
                                    <th>Amount</th>
                                    <th>Date</th>
                                    <th>Refunded</th>
                                </tr>
                            </thead>
                            <tbody>
                                {transactions.map((tx) => (
                                    <tr key={tx._id}>
                                        <td>{tx.campaign?.title || 'Unknown'}</td>
                                        <td>{tx.contributorAddress}</td>
                                        <td>{tinybarsToHbar(tx.amount)} HBAR</td>
                                        <td>{formatDate(tx.timestamp)}</td>
                                        <td>{tx.refunded ? 'Yes' : 'No'}</td>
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

export default AdminDashboard;
