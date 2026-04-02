import React from 'react';
import { Link } from 'react-router-dom';
import { useWallet } from '../context/WalletContext';
import { shortenAddress } from '../utils/constants';

function Header() {
    const { account, isConnected, connectWallet, disconnectWallet } = useWallet();

    const handleWalletClick = async () => {
        if (isConnected) {
            disconnectWallet();
        } else {
            await connectWallet();
        }
    };

    return (
        <header className="header">
            <div className="container">
                <div className="header-content">
                    <Link to="/" className="logo">
                        Hedera Crowdfunding
                    </Link>

                    <nav className="nav">
                        <Link to="/" className="nav-link">
                            Explore
                        </Link>
                        {isConnected && (
                            <>
                                <Link to="/create" className="nav-link">
                                    Create Campaign
                                </Link>
                                <Link to="/my-campaigns" className="nav-link">
                                    My Campaigns
                                </Link>
                                <Link to="/my-contributions" className="nav-link">
                                    My Contributions
                                </Link>
                                <Link to="/admin" className="nav-link">
                                    Admin
                                </Link>
                            </>
                        )}

                        <button onClick={handleWalletClick} className="btn btn-secondary">
                            {isConnected ? shortenAddress(account) : 'Connect Wallet'}
                        </button>
                    </nav>
                </div>
            </div>
        </header>
    );
}

export default Header;
