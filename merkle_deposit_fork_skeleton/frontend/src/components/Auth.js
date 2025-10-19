import React, { useState, useEffect } from 'react';
import { KeylessClient } from '@aptos-labs/keyless-sdk';
import { ethers } from 'ethers';

// Initialize Aptos Keyless SDK client
const keylessClient = new KeylessClient({
  clientId: process.env.REACT_APP_GOOGLE_CLIENT_ID,
  redirectUri: window.location.origin,
  network: 'mainnet', // or 'testnet' for testing
});

const Auth = ({ onAuthenticated }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [user, setUser] = useState(null);

  useEffect(() => {
    // Check if user is returning from OAuth redirect
    const checkAuth = async () => {
      try {
        if (window.location.search.includes('code=')) {
          setLoading(true);
          // Complete the authentication flow
          const authResult = await keylessClient.completeAuthentication();
          if (authResult) {
            const aptosAccount = await createAptosAccount(authResult);
            const evmAccounts = generateEVMAccounts(aptosAccount);
            
            setUser({
              aptosAccount,
              evmAccounts,
              googleProfile: authResult.userInfo
            });
            
            if (onAuthenticated) {
              onAuthenticated({
                aptosAccount,
                evmAccounts,
                googleProfile: authResult.userInfo
              });
            }
          }
          setLoading(false);
        }
      } catch (err) {
        console.error('Authentication error:', err);
        setError('Failed to authenticate. Please try again.');
        setLoading(false);
      }
    };

    checkAuth();
  }, [onAuthenticated]);

  const handleGoogleSignIn = async () => {
    try {
      setLoading(true);
      setError(null);
      // Start the Google authentication flow
      await keylessClient.authenticate({
        provider: 'google',
        scope: 'email profile',
      });
      // The page will redirect to Google for authentication
    } catch (err) {
      console.error('Sign-in error:', err);
      setError('Failed to start authentication. Please try again.');
      setLoading(false);
    }
  };

  // Create Aptos account from authentication result
  const createAptosAccount = async (authResult) => {
    try {
      // The Keyless SDK creates and manages the Aptos account
      const account = await keylessClient.getAccountAddress();
      return {
        address: account,
        publicKey: await keylessClient.getPublicKey()
      };
    } catch (err) {
      console.error('Failed to create Aptos account:', err);
      throw new Error('Failed to create Aptos account');
    }
  };

  // Generate deterministic EVM accounts based on Aptos account
  const generateEVMAccounts = (aptosAccount) => {
    // Use the Aptos account as a seed to generate deterministic EVM accounts
    // This ensures the same EVM accounts are generated for the same user
    const networks = [
      { name: 'Ethereum', chainId: 1 },
      { name: 'Arbitrum', chainId: 42161 },
      { name: 'Optimism', chainId: 10 },
      { name: 'Polygon', chainId: 137 },
      { name: 'Avalanche', chainId: 43114 }
    ];

    return networks.map(network => {
      // Create a deterministic seed from the Aptos address and network chainId
      const seed = ethers.utils.solidityKeccak256(
        ['string', 'uint256'],
        [aptosAccount.address, network.chainId]
      );
      
      // Generate a wallet from the seed
      const wallet = new ethers.Wallet(seed);
      
      return {
        network: network.name,
        chainId: network.chainId,
        address: wallet.address
      };
    });
  };

  if (user) {
    return (
      <div className="auth-container">
        <div className="auth-success">
          <h2>Successfully Authenticated</h2>
          <p>Welcome, {user.googleProfile.name}</p>
          <div className="account-info">
            <h3>Your Aptos Account</h3>
            <p className="address">{user.aptosAccount.address}</p>
            
            <h3>Your EVM Accounts</h3>
            <ul className="evm-accounts">
              {user.evmAccounts.map((account, index) => (
                <li key={index}>
                  <strong>{account.network}:</strong> {account.address}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-container">
      <h2>Sign in to continue</h2>
      <p>Create your Aptos and EVM accounts with a single click</p>
      
      <button 
        className="google-signin-button" 
        onClick={handleGoogleSignIn}
        disabled={loading}
      >
        {loading ? 'Signing in...' : 'Sign in with Google'}
      </button>
      
      {error && <p className="error-message">{error}</p>}
    </div>
  );
};

export default Auth;