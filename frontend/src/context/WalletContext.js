import React, { createContext, useState, useContext, useEffect } from 'react';

const WalletContext = createContext();

export const useWallet = () => {
    const context = useContext(WalletContext);
    if (!context) {
        throw new Error('useWallet must be used within WalletProvider');
    }
    return context;
};

export const WalletProvider = ({ children }) => {
    const [account, setAccount] = useState(null);
    const [isConnected, setIsConnected] = useState(false);

    useEffect(() => {
        // Check if wallet was previously connected
        const savedAccount = localStorage.getItem('walletAccount');
        if (savedAccount) {
            setAccount(savedAccount);
            setIsConnected(true);
        }
    }, []);

    const connectWallet = async () => {
        try {
            // Simplified wallet connection
            // In production, use HashConnect or Blade Wallet SDK

            // For demo purposes, we'll simulate a wallet connection
            // The user should input their Hedera account ID
            const accountId = prompt('Enter your Hedera Account ID (e.g., 0.0.12345):');

            if (accountId && accountId.match(/^\d+\.\d+\.\d+$/)) {
                setAccount(accountId);
                setIsConnected(true);
                localStorage.setItem('walletAccount', accountId);
                return { success: true, account: accountId };
            } else {
                throw new Error('Invalid account ID format');
            }
        } catch (error) {
            console.error('Wallet connection failed:', error);
            return { success: false, error: error.message };
        }
    };

    const disconnectWallet = () => {
        setAccount(null);
        setIsConnected(false);
        localStorage.removeItem('walletAccount');
    };

    const value = {
        account,
        isConnected,
        connectWallet,
        disconnectWallet
    };

    return (
        <WalletContext.Provider value={value}>
            {children}
        </WalletContext.Provider>
    );
};
