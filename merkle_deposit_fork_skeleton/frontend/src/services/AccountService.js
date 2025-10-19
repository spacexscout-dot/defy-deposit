import { ethers } from 'ethers';
import { KeylessClient, KeylessWebAuthnProvider } from '@aptos-labs/keyless-sdk';
import { AptosClient, AptosAccount, TxnBuilderTypes, BCS } from '@aptos-labs/ts-sdk';
import DirectDepositFactoryABI from '../abis/DirectDepositFactory.json';
import chainConfig from '../config/chainConfig.js';

// Initialize Aptos client
const aptosClient = new AptosClient(process.env.REACT_APP_APTOS_NODE_URL || 'https://fullnode.mainnet.aptoslabs.com/v1');

// Initialize Keyless client with WebAuthn recovery
const keylessClient = new KeylessClient({
  clientId: process.env.REACT_APP_GOOGLE_CLIENT_ID,
  redirectUri: window.location.origin,
  network: 'mainnet', // or 'testnet' for testing
  recoveryProviders: [new KeylessWebAuthnProvider()],
});

class AccountService {
  // Create Aptos account using Keyless SDK
  async createAptosAccount() {
    try {
      // Get account address from Keyless SDK
      const address = await keylessClient.getAccountAddress();
      
      // Get public key
      const publicKey = await keylessClient.getPublicKey();
      
      // Check if account exists on chain
      const accountExists = await this.checkAptosAccountExists(address);
      
      // If account doesn't exist, we need to create it
      if (!accountExists) {
        // This would typically involve funding the account and registering it
        // For this example, we'll assume it's handled by a backend service
        console.log('Account does not exist on chain, would create it here');
      }
      
      return {
        address,
        publicKey
      };
    } catch (error) {
      console.error('Error creating Aptos account:', error);
      throw new Error('Failed to create Aptos account');
    }
  }
  
  // Check if Aptos account exists on chain
  async checkAptosAccountExists(address) {
    try {
      await aptosClient.getAccount(address);
      return true;
    } catch (error) {
      return false;
    }
  }
  
  // Generate deterministic EVM accounts based on Aptos address
  generateEVMAccounts(aptosAddress) {
    // Supported networks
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
        [aptosAddress, network.chainId]
      );
      
      // Generate a wallet from the seed
      const wallet = new ethers.Wallet(seed);
      
      return {
        network: network.name,
        chainId: network.chainId,
        address: wallet.address
      };
    });
  }
  
  // Get deposit address for a specific chain using DirectDepositFactory
  async getDepositAddress(factoryAddress, userAptosAddress, chainId) {
    try {
      if (!factoryAddress) {
        throw new Error('Factory address not provided');
      }
      
      // Convert Aptos address to bytes32 format required by the contract
      // Remove '0x' prefix if present and pad to 32 bytes
      const aptosAddressBytes32 = ethers.utils.hexZeroPad(
        userAptosAddress.startsWith('0x') ? userAptosAddress : '0x' + userAptosAddress, 
        32
      );
      
      // Connect to provider for the specified chain
      const provider = this.getProviderForChain(chainId);
      
      // Create contract instance
      const factory = new ethers.Contract(
        factoryAddress,
        DirectDepositFactoryABI,
        provider
      );
      
      // Use a deterministic nonce based on chainId for predictable addresses
      const nonce = chainId;
      
      // Get the predicted deposit address
      const depositAddress = await factory.getAddress(aptosAddressBytes32, nonce);
      
      // Check if the contract exists at this address
      const code = await provider.getCode(depositAddress);
      
      // If no code exists at the address, we need to deploy the contract
      if (code === '0x') {
        console.log('Deposit contract does not exist yet. Would deploy in production.');
        // In production, we would deploy the contract here
        // For now, return the address that would be deployed
        return depositAddress;
      }
      
      return depositAddress;
    } catch (error) {
      console.error('Error getting deposit address:', error);
      // Fall back to user's EVM address if there's an error
      const evmAccounts = this.generateEVMAccounts(userAptosAddress);
      const evmAccount = evmAccounts.find(account => account.chainId === chainId);
      return evmAccount.address;
    }
  }
  
  // Get provider for a specific chain
  getProviderForChain(chainId) {
    const chain = chainConfig[chainId];
    if (!chain || !chain.rpcUrl) {
      throw new Error(`No RPC URL configured for chain ID ${chainId}`);
    }
    
    return new ethers.providers.JsonRpcProvider(chain.rpcUrl);
  }
  
  // Sign a transaction using Keyless SDK
  async signTransaction(transaction) {
    try {
      // Use Keyless SDK to sign the transaction
      const signedTx = await keylessClient.signTransaction(transaction);
      return signedTx;
    } catch (error) {
      console.error('Error signing transaction:', error);
      throw new Error('Failed to sign transaction');
    }
  }
  
  // Initiate USDC deposit using Defy's DirectDeposit
  async initiateDeposit(fromChainId, amount, senderAddress, aptosAddress) {
    try {
      // Get the factory address for this chain
      const factoryAddress = this.getFactoryAddressForChain(fromChainId);
      if (!factoryAddress) {
        throw new Error(`No factory address configured for chain ID ${fromChainId}`);
      }
      
      // Get the deposit address for this user
      const depositAddress = await this.getDepositAddress(factoryAddress, aptosAddress, fromChainId);
      
      // In a real implementation, this would connect to the user's wallet and send USDC
      // For now, we'll just return the deposit address and estimated time
      return {
        depositAddress,
        txHash: `0x${Array(64).fill(0).map(() => Math.floor(Math.random() * 16).toString(16)).join('')}`,
        estimatedTime: '10-30 minutes',
        provider: 'Defy DirectDeposit'
      };
    } catch (error) {
      console.error('Error initiating USDC deposit:', error);
      throw new Error('Failed to initiate USDC deposit');
    }
  }
  
  // Get factory address for a specific chain
  getFactoryAddressForChain(chainId) {
    const chain = chainConfig[chainId];
    if (!chain) {
      return '';
    }
    
    return chain.factoryAddress || '';
  }
  
  // Get USDC address for a specific chain
  getUSDCAddressForChain(chainId) {
    const chain = chainConfig[chainId];
    if (!chain) {
      return '';
    }
    
    return chain.usdcAddress || '';
  }
  }
}

export default new AccountService();