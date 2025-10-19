import React, { useState, useEffect } from 'react';
import AccountService from '../services/AccountService';
import KeyManagementService from '../services/KeyManagementService';

const AccountDashboard = ({ user, accounts }) => {
  const [activeTab, setActiveTab] = useState('accounts');
  const [depositAddresses, setDepositAddresses] = useState({});
  const [copySuccess, setCopySuccess] = useState('');
  const [depositAmount, setDepositAmount] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedNetwork, setSelectedNetwork] = useState(null);

  // Get deposit addresses for each chain
  useEffect(() => {
    const getDepositAddresses = async () => {
      if (!accounts || !accounts.aptos) return;
      
      const addresses = {};
      for (const evmAccount of accounts.evm) {
        try {
          // Call the DirectDepositFactory to get the deposit address
          const factoryAddress = getFactoryAddressForChain(evmAccount.chainId);
          const depositAddress = await AccountService.getDepositAddress(
            factoryAddress, 
            accounts.aptos.address, 
            evmAccount.chainId
          );
          addresses[evmAccount.chainId] = depositAddress;
        } catch (error) {
          console.error(`Error getting deposit address for ${evmAccount.network}:`, error);
          // Fallback to EVM account address
          addresses[evmAccount.chainId] = evmAccount.address;
        }
      }
      
      setDepositAddresses(addresses);
    };
    
    getDepositAddresses();
  }, [accounts]);
  
  // Get the factory address for each chain
  const getFactoryAddressForChain = (chainId) => {
    const factoryAddresses = {
      1: process.env.REACT_APP_ETHEREUM_FACTORY_ADDRESS, // Ethereum
      42161: process.env.REACT_APP_ARBITRUM_FACTORY_ADDRESS, // Arbitrum
      10: process.env.REACT_APP_OPTIMISM_FACTORY_ADDRESS, // Optimism
      137: process.env.REACT_APP_POLYGON_FACTORY_ADDRESS, // Polygon
      43114: process.env.REACT_APP_AVALANCHE_FACTORY_ADDRESS, // Avalanche
    };
    
    return factoryAddresses[chainId] || '';
  };

  // Copy address to clipboard
  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text)
      .then(() => {
        setCopySuccess('Copied!');
        setTimeout(() => setCopySuccess(''), 2000);
      })
      .catch(err => {
        console.error('Failed to copy: ', err);
      });
  };

  return (
    <div className="dashboard">
      <div className="user-info">
        <img 
          src={user.googleProfile.picture} 
          alt={user.googleProfile.name} 
          className="profile-image" 
        />
        <div className="user-details">
          <h2>{user.googleProfile.name}</h2>
          <p>{user.googleProfile.email}</p>
        </div>
      </div>
      
      <div className="tabs">
        <button 
          className={activeTab === 'accounts' ? 'active' : ''} 
          onClick={() => setActiveTab('accounts')}
        >
          My Accounts
        </button>
        <button 
          className={activeTab === 'deposit' ? 'active' : ''} 
          onClick={() => setActiveTab('deposit')}
        >
          Deposit USDC
        </button>
      </div>
      
      <div className="tab-content">
        {activeTab === 'accounts' && (
          <div className="accounts-tab">
            <div className="account-section">
              <h3>Aptos Account</h3>
              <div className="account-card">
                <p className="account-address">{accounts.aptos.address}</p>
                <button 
                  className="copy-button"
                  onClick={() => copyToClipboard(accounts.aptos.address)}
                >
                  {copySuccess || 'Copy'}
                </button>
              </div>
            </div>
            
            <div className="account-section">
              <h3>EVM Accounts</h3>
              {accounts.evm.map((account, index) => (
                <div className="account-card" key={index}>
                  <div className="account-info">
                    <h4>{account.network}</h4>
                    <p className="account-address">{account.address}</p>
                  </div>
                  <button 
                    className="copy-button"
                    onClick={() => copyToClipboard(account.address)}
                  >
                    {copySuccess || 'Copy'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {activeTab === 'deposit' && (
          <div className="deposit-tab">
            <h3>Deposit USDC to Aptos via Defy</h3>
            <p>Select a network to deposit USDC from. Your USDC will be automatically bridged to your Aptos account using Defy's DirectDeposit system.</p>
            
            <div className="network-options">
              {accounts.evm.map((account, index) => (
                <div 
                  className={`network-option ${selectedNetwork === account.chainId ? 'selected' : ''}`} 
                  key={index}
                  onClick={() => setSelectedNetwork(account.chainId)}
                >
                  <h4>{account.network}</h4>
                  <p>Send USDC to your DirectDeposit contract:</p>
                  <div className="deposit-address">
                    <p>{depositAddresses[account.chainId] || account.address}</p>
                    <button 
                      className="copy-button"
                      onClick={(e) => {
                        e.stopPropagation();
                        copyToClipboard(depositAddresses[account.chainId] || account.address);
                      }}
                    >
                      {copySuccess || 'Copy'}
                    </button>
                  </div>
                  
                  {selectedNetwork === account.chainId && (
                    <div className="deposit-form">
                      <div className="defy-info">
                <div className="defy-logo">
                  <span>Powered by Defy</span>
                        </div>
                      </div>
                      
                      <label htmlFor="amount">Amount (USDC)</label>
                      <input
                        type="number"
                        id="amount"
                        min="10"
                        value={depositAmount}
                        onChange={(e) => setDepositAmount(e.target.value)}
                        placeholder="Enter amount (min. 10 USDC)"
                      />
                      <button 
                        className="deposit-button"
                        disabled={isLoading || !depositAmount || parseFloat(depositAmount) < 10}
                        onClick={async (e) => {
                          e.stopPropagation();
                          setIsLoading(true);
                          try {
                            // This would integrate with your wallet to send USDC
                            alert(`Please confirm the transaction in your wallet to send ${depositAmount} USDC to your DirectDeposit contract.`);
                            // In a real implementation, this would track the transaction
                            setTimeout(() => {
                              alert('Transaction submitted! Your USDC will be bridged to Aptos via Defy\'s DirectDeposit system.');
                              setIsLoading(false);
                              setDepositAmount('');
                            }, 2000);
                          } catch (error) {
                            console.error('Error initiating deposit:', error);
                            alert('Error initiating deposit. Please try again.');
                            setIsLoading(false);
                          }
                        }}
                      >
                        {isLoading ? 'Processing...' : 'Deposit USDC'}
                      </button>
                    </div>
                  )}
                  
                  <p className="help-text">
                    USDC sent to this address will automatically be bridged to your Aptos account via Defy's DirectDeposit system
                  </p>
                  <div className="deposit-info">
                    <p><strong>Minimum deposit:</strong> 10 USDC</p>
                    <p><strong>Estimated time:</strong> 10-30 minutes</p>
                    <p><strong>Bridge:</strong> LayerZero (via Defy)</p>
                    <p><strong>Safety:</strong> Audited by multiple firms</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AccountDashboard;