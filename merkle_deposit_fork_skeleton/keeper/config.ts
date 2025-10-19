// Configuration for multi-chain USDC deposits
import { ethers } from "ethers";

// Chain IDs
export const CHAIN_IDS = {
  ETHEREUM: 1,
  ARBITRUM: 42161,
  OPTIMISM: 10,
  POLYGON: 137,
  AVALANCHE: 43114,
  BASE: 8453,
};

// LayerZero Chain IDs (for bridging to Aptos)
export const LZ_CHAIN_IDS = {
  ETHEREUM: 101,
  ARBITRUM: 110,
  OPTIMISM: 111,
  POLYGON: 109,
  AVALANCHE: 106,
  BASE: 184,
  APTOS: 108,
};

// USDC Contract Addresses
export const USDC_ADDRESSES = {
  [CHAIN_IDS.ETHEREUM]: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
  [CHAIN_IDS.ARBITRUM]: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831",
  [CHAIN_IDS.OPTIMISM]: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85",
  [CHAIN_IDS.POLYGON]: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359",
  [CHAIN_IDS.AVALANCHE]: "0xB97EF9Ef8734C71904D8002F8b6Bc66Dd9c48a6E",
  [CHAIN_IDS.BASE]: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
};

// LayerZero Token Bridge Addresses
export const LZ_TOKEN_BRIDGE_ADDRESSES = {
  [CHAIN_IDS.ETHEREUM]: "0x4D73AdB72bC3DD368966edD0f0b2148401A178E2",
  [CHAIN_IDS.ARBITRUM]: "0x1BAcC2205312534375c8d1801C27D28370656cFf",
  [CHAIN_IDS.OPTIMISM]: "0x4D73AdB72bC3DD368966edD0f0b2148401A178E2",
  [CHAIN_IDS.POLYGON]: "0x4D73AdB72bC3DD368966edD0f0b2148401A178E2",
  [CHAIN_IDS.AVALANCHE]: "0x4D73AdB72bC3DD368966edD0f0b2148401A178E2",
  [CHAIN_IDS.BASE]: "0x4D73AdB72bC3DD368966edD0f0b2148401A178E2",
};

// ParaSwap Augustus Router (for token swaps)
export const AUGUSTUS_ROUTER = {
  [CHAIN_IDS.ETHEREUM]: "0xDEF171Fe48CF0115B1d80b88dc8eAB59176FEe57",
  [CHAIN_IDS.ARBITRUM]: "0xDEF171Fe48CF0115B1d80b88dc8eAB59176FEe57",
  [CHAIN_IDS.OPTIMISM]: "0xDEF171Fe48CF0115B1d80b88dc8eAB59176FEe57",
  [CHAIN_IDS.POLYGON]: "0xDEF171Fe48CF0115B1d80b88dc8eAB59176FEe57",
  [CHAIN_IDS.AVALANCHE]: "0xDEF171Fe48CF0115B1d80b88dc8eAB59176FEe57",
  [CHAIN_IDS.BASE]: "0xDEF171Fe48CF0115B1d80b88dc8eAB59176FEe57",
};

// DirectDepositFactory addresses (to be filled after deployment)
export const FACTORY_ADDRESSES = {
  [CHAIN_IDS.ETHEREUM]: "",
  [CHAIN_IDS.ARBITRUM]: "",
  [CHAIN_IDS.OPTIMISM]: "",
  [CHAIN_IDS.POLYGON]: "",
  [CHAIN_IDS.AVALANCHE]: "",
  [CHAIN_IDS.BASE]: "",
};

// Keeper configuration
export const KEEPER_CONFIG = {
  CONFIRMATIONS: 12,
  MIN_DEPOSIT: ethers.utils.parseUnits("1", 6), // 1 USDC (6 decimals)
  POLLING_INTERVAL: 15000, // 15 seconds
  MAX_GAS_PRICE: ethers.utils.parseUnits("300", "gwei"),
  RETRY_DELAY: 60000, // 1 minute
  MAX_RETRIES: 5,
};

// Contract ABIs
export const DIRECT_DEPOSIT_FACTORY_ABI = [
  "event DirectDepositDeployed(address indexed directDeposit, bytes32 indexed aptosAddress, uint256 nonce)",
  "function deploy(bytes32 aptosAddress, uint256 nonce) external returns (address)",
  "function getAddress(bytes32 aptosAddress, uint256 nonce) external view returns (address)"
];

export const DIRECT_DEPOSIT_ABI = [
  "event SwapAndSendToAptos(address fromToken, address toToken, uint256 fromAmount, uint256 minToAmount, uint256 toAmount, uint256 fee, bytes32 aptosAddress)",
  "event SendToAptos(address token, uint256 amount, uint256 fee, bytes32 aptosAddress)",
  "function swapAndSendToAptos(address _fromToken, uint256 _fromAmount, uint256 _minToAmount, uint256 _fee, bytes calldata _swapBytes) external payable",
  "function sendToAptos(uint256 _amount, uint256 _fee) external payable",
  "function quoteForSend() external view returns (uint256 nativeFee, uint256 zroFee)"
];

export const ERC20_ABI = [
  "function balanceOf(address account) external view returns (uint256)",
  "function decimals() external view returns (uint8)",
  "function symbol() external view returns (string)",
  "function transfer(address recipient, uint256 amount) external returns (bool)",
  "function allowance(address owner, address spender) external view returns (uint256)",
  "function approve(address spender, uint256 amount) external returns (bool)"
];