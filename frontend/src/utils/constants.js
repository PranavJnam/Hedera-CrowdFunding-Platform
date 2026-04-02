// Campaign States
export const CAMPAIGN_STATES = {
    0: { label: 'Active', class: 'badge-active' },
    1: { label: 'Successful', class: 'badge-success' },
    2: { label: 'Failed', class: 'badge-failed' },
    3: { label: 'Cancelled', class: 'badge-cancelled' }
};

// Campaign Categories
export const CAMPAIGN_CATEGORIES = {
    0: 'Technology',
    1: 'Art',
    2: 'Music',
    3: 'Film',
    4: 'Games',
    5: 'Food',
    6: 'Fashion',
    7: 'Publishing',
    8: 'Other'
};

export const CATEGORY_OPTIONS = [
    { value: 0, label: 'Technology' },
    { value: 1, label: 'Art' },
    { value: 2, label: 'Music' },
    { value: 3, label: 'Film' },
    { value: 4, label: 'Games' },
    { value: 5, label: 'Food' },
    { value: 6, label: 'Fashion' },
    { value: 7, label: 'Publishing' },
    { value: 8, label: 'Other' }
];

// Hedera Configuration
export const HEDERA_CONFIG = {
    network: process.env.REACT_APP_HEDERA_NETWORK || 'testnet',
    contractId: process.env.REACT_APP_CONTRACT_ID
};

// Conversion constants
export const HBAR_TO_TINYBARS = 100000000;
export const TINYBARS_TO_HBAR = 0.00000001;

// Convert HBAR to tinybars
export const hbarToTinybars = (hbar) => {
    return Math.floor(parseFloat(hbar) * HBAR_TO_TINYBARS).toString();
};

// Convert tinybars to HBAR
export const tinybarsToHbar = (tinybars) => {
    return (parseFloat(tinybars) * TINYBARS_TO_HBAR).toFixed(2);
};

// Format date
export const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
};

// Format time remaining
export const getTimeRemaining = (deadline) => {
    const now = new Date();
    const end = new Date(deadline);
    const diff = end - now;

    if (diff <= 0) return 'Ended';

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

    if (days > 0) return `${days} days left`;
    if (hours > 0) return `${hours} hours left`;
    return 'Less than an hour';
};

// Shorten wallet address
export const shortenAddress = (address) => {
    if (!address) return '';
    return `${address.substring(0, 6)}...${address.substring(address.length - 4)}`;
};
