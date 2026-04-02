import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWallet } from '../context/WalletContext';
import { campaignAPI } from '../services/api';
import { CATEGORY_OPTIONS, hbarToTinybars } from '../utils/constants';

function CreateCampaign() {
    const navigate = useNavigate();
    const { account, isConnected } = useWallet();

    const [formData, setFormData] = useState({
        title: '',
        description: '',
        fundingGoal: '',
        durationDays: 30,
        category: 0,
        name: '',
        email: ''
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(false);

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!isConnected) {
            setError('Please connect your wallet first');
            return;
        }

        try {
            setLoading(true);
            setError(null);

            const data = {
                ...formData,
                fundingGoal: hbarToTinybars(formData.fundingGoal),
                category: parseInt(formData.category),
                durationDays: parseInt(formData.durationDays),
                ownerAddress: account
            };

            await campaignAPI.create(data);

            setSuccess(true);
            setTimeout(() => {
                navigate('/my-campaigns');
            }, 2000);
        } catch (err) {
            console.error('Error creating campaign:', err);
            setError(err.response?.data?.message || 'Failed to create campaign');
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
                        Please connect your wallet to create a campaign
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="container">
            <div className="card" style={{ maxWidth: '800px', margin: '0 auto' }}>
                <h1 style={{ marginBottom: '30px' }}>Create New Campaign</h1>

                {error && <div className="error">{error}</div>}
                {success && <div className="success">Campaign created successfully! Redirecting...</div>}

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label className="form-label">Campaign Title *</label>
                        <input
                            type="text"
                            name="title"
                            value={formData.title}
                            onChange={handleChange}
                            className="form-control"
                            required
                            placeholder="Enter campaign title"
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Description *</label>
                        <textarea
                            name="description"
                            value={formData.description}
                            onChange={handleChange}
                            className="textarea"
                            required
                            placeholder="Describe your campaign..."
                        />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                        <div className="form-group">
                            <label className="form-label">Funding Goal (HBAR) *</label>
                            <input
                                type="number"
                                name="fundingGoal"
                                value={formData.fundingGoal}
                                onChange={handleChange}
                                className="form-control"
                                required
                                min="1"
                                step="0.01"
                                placeholder="e.g., 100"
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label">Duration (Days) *</label>
                            <input
                                type="number"
                                name="durationDays"
                                value={formData.durationDays}
                                onChange={handleChange}
                                className="form-control"
                                required
                                min="1"
                                max="365"
                            />
                        </div>
                    </div>

                    <div className="form-group">
                        <label className="form-label">Category *</label>
                        <select
                            name="category"
                            value={formData.category}
                            onChange={handleChange}
                            className="select"
                            required
                        >
                            {CATEGORY_OPTIONS.map(({ value, label }) => (
                                <option key={value} value={value}>
                                    {label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                        <div className="form-group">
                            <label className="form-label">Your Name (Optional)</label>
                            <input
                                type="text"
                                name="name"
                                value={formData.name}
                                onChange={handleChange}
                                className="form-control"
                                placeholder="Your name"
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label">Email (Optional)</label>
                            <input
                                type="email"
                                name="email"
                                value={formData.email}
                                onChange={handleChange}
                                className="form-control"
                                placeholder="your@email.com"
                            />
                        </div>
                    </div>

                    <div style={{ marginTop: '30px' }}>
                        <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%' }}>
                            {loading ? 'Creating Campaign...' : 'Create Campaign'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default CreateCampaign;
