// Keeper implementation for USDC deposits to Aptos
// Requirements: node >=16, ethers, dotenv
import { ethers } from "ethers";
import fs from "fs";
import path from "path";
import dotenv from "dotenv";
import { 
  CHAIN_IDS, 
  USDC_ADDRESSES, 
  FACTORY_ADDRESSES, 
  KEEPER_CONFIG, 
  DIRECT_DEPOSIT_FACTORY_ABI, 
  DIRECT_DEPOSIT_ABI, 
  ERC20_ABI 
} from "./config";

dotenv.config();

// Use a lightweight JSON DB for demo (replace with Redis/Postgres in prod)
const DB_PATH = path.join(__dirname, "processed.json");

function loadDB() {
  try {
    return JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
  } catch {
    return { processedTxs: {}, pendingDeposits: [] };
  }
}

function saveDB(db: any) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

interface DepositEvent {
  txHash: string;
  blockNumber: number;
  depositAddress: string;
  aptosAddress: string;
  chainId: number;
}

async function main() {
  const rpc = process.env.RPC_PROVIDER;
  if (!rpc) throw new Error("RPC_PROVIDER env required");
  
  const privateKey = process.env.PRIVATE_KEY;
  if (!privateKey) throw new Error("PRIVATE_KEY env required");
  
  const provider = new ethers.providers.JsonRpcProvider(rpc);
  const wallet = new ethers.Wallet(privateKey, provider);
  const chainId = (await provider.getNetwork()).chainId;
  
  console.log(`Starting keeper on chain ID: ${chainId}`);
  
  const db = loadDB();
  
  // Get factory address for current chain
  const factoryAddress = FACTORY_ADDRESSES[chainId] || process.env.FACTORY_ADDRESS;
  if (!factoryAddress) throw new Error(`No factory address configured for chain ID ${chainId}`);
  
  // Get USDC address for current chain
  const usdcAddress = USDC_ADDRESSES[chainId];
  if (!usdcAddress) throw new Error(`No USDC address configured for chain ID ${chainId}`);
  
  // Initialize contracts
  const factory = new ethers.Contract(factoryAddress, DIRECT_DEPOSIT_FACTORY_ABI, provider);
  const usdc = new ethers.Contract(usdcAddress, ERC20_ABI, provider);
  
  console.log(`Keeper started on ${chainId}, listening for deposits...`);
  console.log(`Factory: ${factoryAddress}`);
  console.log(`USDC: ${usdcAddress}`);

  // Process any pending deposits from previous runs
  if (db.pendingDeposits && db.pendingDeposits.length > 0) {
    console.log(`Found ${db.pendingDeposits.length} pending deposits to process`);
    for (const deposit of [...db.pendingDeposits]) {
      await processDeposit(deposit, wallet, db);
      // Remove from pending list after processing
      db.pendingDeposits = db.pendingDeposits.filter(
        (d: DepositEvent) => d.txHash !== deposit.txHash
      );
      saveDB(db);
    }
  }

  // Listen for DirectDepositDeployed events
  factory.on("DirectDepositDeployed", async (directDepositAddress, aptosAddress, nonce, event) => {
    console.log(`New deposit contract deployed: ${directDepositAddress} for Aptos address: ${aptosAddress}`);
    
    // Start monitoring this deposit address for USDC transfers
    monitorDepositAddress(directDepositAddress, aptosAddress.toString(), wallet, db);
  });

  // Poll for USDC transfers to known deposit addresses
  setInterval(async () => {
    try {
      const blockNumber = await provider.getBlockNumber();
      console.log(`Checking for deposits at block ${blockNumber}`);
      
      // Process any pending deposits
      if (db.pendingDeposits && db.pendingDeposits.length > 0) {
        console.log(`Processing ${db.pendingDeposits.length} pending deposits`);
        for (const deposit of [...db.pendingDeposits]) {
          await processDeposit(deposit, wallet, db);
          // Remove from pending list after processing
          db.pendingDeposits = db.pendingDeposits.filter(
            (d: DepositEvent) => d.txHash !== deposit.txHash
          );
          saveDB(db);
        }
      }
    } catch (err) {
      console.error("Error in polling interval:", err);
    }
  }, KEEPER_CONFIG.POLLING_INTERVAL);
}

async function monitorDepositAddress(depositAddress: string, aptosAddress: string, wallet: ethers.Wallet, db: any) {
  const provider = wallet.provider;
  const chainId = (await provider.getNetwork()).chainId;
  const usdcAddress = USDC_ADDRESSES[chainId];
  
  // Create filter for Transfer events to this deposit address
  const usdc = new ethers.Contract(usdcAddress, ERC20_ABI, provider);
  const filter = usdc.filters.Transfer(null, depositAddress);
  
  // Listen for transfers
  usdc.on(filter, async (from, to, amount, event) => {
    console.log(`USDC transfer detected: ${from} -> ${to}, amount: ${ethers.utils.formatUnits(amount, 6)} USDC`);
    
    // Check if we've already processed this transaction
    if (db.processedTxs[event.transactionHash]) {
      console.log(`Already processed tx ${event.transactionHash}, skipping`);
      return;
    }
    
    // Add to pending deposits
    const depositEvent: DepositEvent = {
      txHash: event.transactionHash,
      blockNumber: event.blockNumber,
      depositAddress,
      aptosAddress,
      chainId
    };
    
    db.pendingDeposits.push(depositEvent);
    saveDB(db);
    
    // Wait for confirmations
    console.log(`Waiting for ${KEEPER_CONFIG.CONFIRMATIONS} confirmations for tx ${event.transactionHash}`);
    await provider.waitForTransaction(event.transactionHash, KEEPER_CONFIG.CONFIRMATIONS);
    
    // Process the deposit
    await processDeposit(depositEvent, wallet, db);
    
    // Remove from pending list after processing
    db.pendingDeposits = db.pendingDeposits.filter(d => d.txHash !== event.transactionHash);
    saveDB(db);
  });
  
  console.log(`Monitoring deposit address ${depositAddress} for USDC transfers`);
}

async function processDeposit(deposit: DepositEvent, wallet: ethers.Wallet, db: any) {
  try {
    console.log(`Processing deposit: ${JSON.stringify(deposit)}`);
    
    // Check if already processed
    if (db.processedTxs[deposit.txHash]) {
      console.log(`Already processed tx ${deposit.txHash}, skipping`);
      return;
    }
    
    const provider = wallet.provider;
    const chainId = (await provider.getNetwork()).chainId;
    const usdcAddress = USDC_ADDRESSES[chainId];
    
    // Get current USDC balance of the deposit contract
    const usdc = new ethers.Contract(usdcAddress, ERC20_ABI, provider);
    const balance = await usdc.balanceOf(deposit.depositAddress);
    
    console.log(`Deposit contract ${deposit.depositAddress} USDC balance: ${ethers.utils.formatUnits(balance, 6)}`);
    
    // Check if balance meets minimum requirement
    if (balance.lt(KEEPER_CONFIG.MIN_DEPOSIT)) {
      console.log(`Balance ${ethers.utils.formatUnits(balance, 6)} USDC is below minimum ${ethers.utils.formatUnits(KEEPER_CONFIG.MIN_DEPOSIT, 6)}, skipping`);
      return;
    }
    
    // Initialize deposit contract
    const depositContract = new ethers.Contract(deposit.depositAddress, DIRECT_DEPOSIT_ABI, wallet);
    
    // Get fee quote for bridging
    const [nativeFee, zroFee] = await depositContract.quoteForSend();
    console.log(`Bridge fee quote: ${ethers.utils.formatEther(nativeFee)} ETH, ZRO fee: ${ethers.utils.formatEther(zroFee)}`);
    
    // Calculate keeper fee (0.5% of deposit amount)
    const keeperFee = balance.mul(5).div(1000);
    console.log(`Keeper fee: ${ethers.utils.formatUnits(keeperFee, 6)} USDC (0.5%)`);
    
    // Send to Aptos
    console.log(`Sending ${ethers.utils.formatUnits(balance, 6)} USDC to Aptos address ${deposit.aptosAddress}`);
    
    // Call sendToAptos with the required fee
    const tx = await depositContract.sendToAptos(
      balance,
      keeperFee,
      { value: nativeFee, gasLimit: 500000 }
    );
    
    console.log(`Transaction sent: ${tx.hash}`);
    const receipt = await tx.wait();
    console.log(`Transaction confirmed: ${receipt.transactionHash}`);
    
    // Mark as processed
    db.processedTxs[deposit.txHash] = {
      processedAt: new Date().toISOString(),
      bridgeTx: receipt.transactionHash,
      amount: balance.toString(),
      fee: keeperFee.toString()
    };
    saveDB(db);
    
    console.log(`Successfully processed deposit ${deposit.txHash}`);
  } catch (error) {
    console.error(`Error processing deposit ${deposit.txHash}:`, error);
    // Keep in pending list for retry
  }
}

main().catch((e) => {
  console.error("Fatal error:", e);
  process.exit(1);
});
