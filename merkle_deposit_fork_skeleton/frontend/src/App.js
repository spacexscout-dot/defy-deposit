import React, { useState, useEffect } from 'react';
import Auth from './components/Auth';
import AccountDashboard from './components/AccountDashboard';
import AccountService from './services/AccountService';
import KeyManagementService from './services/KeyManagementService';
import './App.css';

function App() {
  const [user, setUser] = useState(null);
  const [accounts, setAccounts] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Check if user is already authenticated
    const checkAuth = async () => {
      try {
        // Check if authenticated with Keyless SDK
        const isAuthenticated = await KeyManagementService.isAuthenticated();
        
        // Check local storage for user data
        const savedUser = localStorage.getItem('user');
        
        if (isAuthenticated && savedUser) {
          const parsedUser = JSON.parse(savedUser);
          setUser(parsedUser);
          
          // Generate accounts
          const evmAccounts = AccountService.generateEVMAccounts(parsedUser.aptosAccount.address);
          setAccounts({
            aptos: parsedUser.aptosAccount,
            evm: evmAccounts
          });
        }
      } catch (error) {
        console.error('Error checking authentication:', error);
        localStorage.removeItem('user');
      }
    };
    
    checkAuth();
  }, []);

  const handleAuthenticated = async (userData) => {
    try {
      setLoading(true);
      
      // Save user data
      setUser(userData);
      localStorage.setItem('user', JSON.stringify(userData));
      
      // Set accounts
      setAccounts({
        aptos: userData.aptosAccount,
        evm: userData.evmAccounts
      });
      
      setLoading(false);
    } catch (error) {
      console.error('Error handling authentication:', error);
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      // Sign out from Keyless SDK
      await KeyManagementService.signOut();
      
      // Clear local state
      setUser(null);
      setAccounts(null);
      localStorage.removeItem('user');
    } catch (error) {
      console.error('Error during logout:', error);
    }
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>USDC Cross-Chain Bridge</h1>
        {user && (
          <button className="logout-button" onClick={handleLogout}>
            Logout
          </button>
        )}
      </header>
      
      <main className="app-main">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : !user ? (
          <Auth onAuthenticated={handleAuthenticated} />
        ) : (
          <AccountDashboard user={user} accounts={accounts} />
        )}
      </main>
    </div>
  );
}

export default App;