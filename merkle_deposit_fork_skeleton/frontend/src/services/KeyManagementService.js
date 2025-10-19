import { KeylessClient, KeylessWebAuthnProvider } from '@aptos-labs/keyless-sdk';
import { AptosClient, AptosAccount, TxnBuilderTypes, BCS } from 'aptos';

// Initialize Aptos client
const aptosClient = new AptosClient(process.env.REACT_APP_APTOS_NODE_URL || 'https://fullnode.mainnet.aptoslabs.com/v1');

// Initialize Keyless client with WebAuthn provider for recovery
const keylessClient = new KeylessClient({
  clientId: process.env.REACT_APP_GOOGLE_CLIENT_ID,
  redirectUri: window.location.origin,
  network: 'mainnet', // or 'testnet' for testing
  recoveryProviders: [new KeylessWebAuthnProvider()],
});

/**
 * KeyManagementService handles secure key operations using Aptos Keyless SDK
 * This follows Defy's approach of never exposing private keys to the frontend
 */
class KeyManagementService {
  /**
   * Sign a transaction using the Keyless SDK
   * @param {Object} transaction - The transaction to sign
   * @returns {Promise<Object>} - The signed transaction
   */
  async signTransaction(transaction) {
    try {
      // Create a properly formatted transaction payload
      const txnBuilder = new TxnBuilderTypes.TransactionPayloadEntryFunction(
        TxnBuilderTypes.EntryFunction.natural(
          transaction.module,
          transaction.function,
          transaction.typeArgs.map(typeArg => new TxnBuilderTypes.TypeTagStruct(
            TxnBuilderTypes.StructTag.fromString(typeArg)
          )),
          transaction.args.map(arg => BCS.bcsSerializeStr(arg))
        )
      );
      
      // Sign the transaction using Keyless SDK
      const signedTxn = await keylessClient.signTransaction({
        payload: txnBuilder,
        options: {
          maxGasAmount: transaction.maxGasAmount || 20000,
          gasUnitPrice: transaction.gasUnitPrice || 100,
          expireTimestamp: Math.floor(Date.now() / 1000) + 600, // 10 minutes from now
        }
      });
      
      return signedTxn;
    } catch (error) {
      console.error('Error signing transaction:', error);
      throw new Error('Failed to sign transaction');
    }
  }

  /**
   * Sign a message using the Keyless SDK
   * @param {string} message - The message to sign
   * @returns {Promise<string>} - The signature
   */
  async signMessage(message) {
    try {
      return await keylessClient.signMessage(message);
    } catch (error) {
      console.error('Error signing message:', error);
      throw new Error('Failed to sign message');
    }
  }

  /**
   * Get the public key from the Keyless SDK
   * @returns {Promise<string>} - The public key
   */
  async getPublicKey() {
    try {
      return await keylessClient.getPublicKey();
    } catch (error) {
      console.error('Error getting public key:', error);
      throw new Error('Failed to get public key');
    }
  }

  /**
   * Get the account address from the Keyless SDK
   * @returns {Promise<string>} - The account address
   */
  async getAccountAddress() {
    try {
      return await keylessClient.getAccountAddress();
    } catch (error) {
      console.error('Error getting account address:', error);
      throw new Error('Failed to get account address');
    }
  }

  /**
   * Check if the user is authenticated
   * @returns {Promise<boolean>} - Whether the user is authenticated
   */
  async isAuthenticated() {
    try {
      return await keylessClient.isAuthenticated();
    } catch (error) {
      return false;
    }
  }

  /**
   * Start the authentication flow
   * @param {Object} options - Authentication options
   * @returns {Promise<void>}
   */
  async authenticate(options = { provider: 'google' }) {
    try {
      await keylessClient.authenticate(options);
    } catch (error) {
      console.error('Error starting authentication:', error);
      throw new Error('Failed to start authentication');
    }
  }

  /**
   * Complete the authentication flow
   * @returns {Promise<Object>} - The authentication result
   */
  async completeAuthentication() {
    try {
      return await keylessClient.completeAuthentication();
    } catch (error) {
      console.error('Error completing authentication:', error);
      throw new Error('Failed to complete authentication');
    }
  }

  /**
   * Sign out the user
   * @returns {Promise<void>}
   */
  async signOut() {
    try {
      await keylessClient.signOut();
    } catch (error) {
      console.error('Error signing out:', error);
      throw new Error('Failed to sign out');
    }
  }
}

export default new KeyManagementService();