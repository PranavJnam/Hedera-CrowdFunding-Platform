import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { WalletProvider } from './context/WalletContext';
import Header from './components/Header';
import Home from './pages/Home';
import CampaignDetails from './pages/CampaignDetails';
import CreateCampaign from './pages/CreateCampaign';
import MyCampaigns from './pages/MyCampaigns';
import MyContributions from './pages/MyContributions';
import AdminDashboard from './pages/AdminDashboard';
import './App.css';

function App() {
    return (
        <WalletProvider>
            <Router>
                <div className="App">
                    <Header />
                    <main>
                        <Routes>
                            <Route path="/" element={<Home />} />
                            <Route path="/campaign/:id" element={<CampaignDetails />} />
                            <Route path="/create" element={<CreateCampaign />} />
                            <Route path="/my-campaigns" element={<MyCampaigns />} />
                            <Route path="/my-contributions" element={<MyContributions />} />
                            <Route path="/admin" element={<AdminDashboard />} />
                            <Route path="*" element={<Navigate to="/" replace />} />
                        </Routes>
                    </main>
                </div>
            </Router>
        </WalletProvider>
    );
}

export default App;
