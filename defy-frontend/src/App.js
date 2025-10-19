import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import './App.css';
import DirectDepositFactoryABI from './abis/DirectDepositFactory.json';
import IERC20ABI from './abis/IERC20.json';

function App() {
  const [account, setAccount] = useState('');
  const [chainId, setChainId] = useState('');
  const [depositAddress, setDepositAddress] = useState('');
  const [aptosAddress, setAptosAddress] = useState('');
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [txHash, setTxHash] = useState('');

  // Chain configuration
  const chainConfig = {
    1: {
      name: 'Ethereum',
      factoryAddress: process.env.REACT_APP_ETHEREUM_FACTORY_ADDRESS,
      usdcAddress: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
      rpcUrl: 'https://mainnet.infura.io/v3/your-infura-key'
    },
    137: {
      name: 'Polygon',
      factoryAddress: process.env.REACT_APP_POLYGON_FACTORY_ADDRESS,
      usdcAddress: '0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174',
      rpcUrl: 'https://polygon-rpc.com'
    }
  };

  useEffect(() => {
    const checkIfWalletIsConnected = async () => {
      try {
        const { ethereum } = window;
        if (!ethereum) {
          console.log("Please install MetaMask!");
          return;
        }

        const accounts = await ethereum.request({ method: 'eth_accounts' });
        if (accounts.length !== 0) {
          setAccount(accounts[0]);
          const chainId = await ethereum.request({ method: 'eth_chainId' });
          setChainId(parseInt(chainId, 16).toString());
        }

        ethereum.on('accountsChanged', (accounts) => {
          setAccount(accounts[0] || '');
        });

        ethereum.on('chainChanged', (chainId) => {
          setChainId(parseInt(chainId, 16).toString());
        });
      } catch (error) {
        console.error(error);
      }
    };

    checkIfWalletIsConnected();
  }, []);

  const connectWallet = async () => {
    try {
      const { ethereum } = window;
      if (!ethereum) {
        alert("Please install MetaMask!");
        return;
      }

      const accounts = await ethereum.request({ method: 'eth_requestAccounts' });
      setAccount(accounts[0]);
      const chainId = await ethereum.request({ method: 'eth_chainId' });
      setChainId(parseInt(chainId, 16).toString());
    } catch (error) {
      console.error(error);
    }
  };

  const getDepositAddress = async () => {
    if (!account || !aptosAddress || !chainId) return;

    try {
      setLoading(true);
      const provider = new ethers.providers.Web3Provider(window.ethereum);
      const signer = provider.getSigner();
      
      const config = chainConfig[chainId];
      if (!config || !config.factoryAddress) {
        alert("Unsupported chain or missing factory address");
        setLoading(false);
        return;
      }

      // Convert Aptos address to bytes32
      const aptosAddressBytes32 = ethers.utils.hexZeroPad(
        aptosAddress.startsWith('0x') ? aptosAddress : '0x' + aptosAddress, 
        32
      );

      // Create contract instance
      const factory = new ethers.Contract(
        config.factoryAddress,
        DirectDepositFactoryABI,
        signer
      );
      
      // Use chainId as nonce for predictable addresses
      const nonce = parseInt(chainId);
      
      // Get the predicted deposit address
      const address = await factory.getAddress(aptosAddressBytes32, nonce);
      setDepositAddress(address);
      setLoading(false);
    } catch (error) {
      console.error("Error getting deposit address:", error);
      setLoading(false);
    }
  };

  const sendDeposit = async () => {
    if (!account || !depositAddress || !amount || !chainId) return;

    try {
      setLoading(true);
      const provider = new ethers.providers.Web3Provider(window.ethereum);
      const signer = provider.getSigner();
      
      const config = chainConfig[chainId];
      if (!config || !config.usdcAddress) {
        alert("Unsupported chain or missing USDC address");
        setLoading(false);
        return;
      }

      // Create USDC contract instance
      const usdc = new ethers.Contract(
        config.usdcAddress,
        IERC20ABI,
        signer
      );
      
      // Convert amount to USDC units (6 decimals)
      const amountInWei = ethers.utils.parseUnits(amount, 6);
      
      // Send USDC to deposit address
      const tx = await usdc.transfer(depositAddress, amountInWei);
      setTxHash(tx.hash);
      
      // Wait for transaction to be mined
      await tx.wait();
      
      alert(`Successfully sent ${amount} USDC to deposit address. It will be bridged to your Aptos account.`);
      setLoading(false);
    } catch (error) {
      console.error("Error sending deposit:", error);
      setLoading(false);
    }
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>Defy Deposit Testing</h1>
        {!account ? (
          <button onClick={connectWallet} className="connect-button">
            Connect Wallet
          </button>
        ) : (
          <div className="account-info">
            <p>Connected: {account.substring(0, 6)}...{account.substring(account.length - 4)}</p>
            <p>Chain: {chainConfig[chainId]?.name || chainId}</p>
          </div>
        )}
      </header>
      
      <main className="App-main">
        <div className="deposit-form">
          <h2>Generate Deposit Address</h2>
          <div className="form-group">
            <label>Aptos Address:</label>
            <input 
              type="text" 
              value={aptosAddress}
              onChange={(e) => setAptosAddress(e.target.value)}
              placeholder="Enter Aptos address"
            />
          </div>
          
          <button 
            onClick={getDepositAddress} 
            disabled={!account || !aptosAddress || loading}
            className="action-button"
          >
            {loading ? 'Loading...' : 'Get Deposit Address'}
          </button>
          
          {depositAddress && (
            <div className="deposit-address">
              <h3>Your Deposit Address:</h3>
              <p>{depositAddress}</p>
              
              <div className="form-group">
                <label>Amount (USDC):</label>
                <input 
                  type="number" 
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Enter amount in USDC"
                />
              </div>
              
              <button 
                onClick={sendDeposit} 
                disabled={!account || !depositAddress || !amount || loading}
                className="action-button"
              >
                {loading ? 'Processing...' : 'Send Deposit'}
              </button>
              
              {txHash && (
                <div className="transaction">
                  <h3>Transaction Submitted:</h3>
                  <a 
                    href={`https://etherscan.io/tx/${txHash}`} 
                    target="_blank" 
                    rel="noopener noreferrer"
                  >
                    View on Etherscan
                  </a>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;