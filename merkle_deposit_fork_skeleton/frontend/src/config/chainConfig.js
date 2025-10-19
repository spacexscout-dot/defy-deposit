// Chain configuration for USDC addresses and factory addresses
const chainConfig = {
  // Ethereum Mainnet
  1: {
    name: 'Ethereum',
    usdcAddress: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48', // Circle USDC on Ethereum
    factoryAddress: process.env.REACT_APP_ETHEREUM_FACTORY_ADDRESS,
    rpcUrl: process.env.REACT_APP_ETHEREUM_RPC_URL || 'https://eth-mainnet.g.alchemy.com/v2/your-api-key',
    minDeposit: 10, // Minimum deposit in USDC
    estimatedTime: '10-30 minutes'
  },
  // Arbitrum
  42161: {
    name: 'Arbitrum',
    usdcAddress: '0xFF970A61A04b1cA14834A43f5dE4533eBDDB5CC8', // USDC on Arbitrum
    factoryAddress: process.env.REACT_APP_ARBITRUM_FACTORY_ADDRESS,
    rpcUrl: process.env.REACT_APP_ARBITRUM_RPC_URL || 'https://arb-mainnet.g.alchemy.com/v2/your-api-key',
    minDeposit: 10,
    estimatedTime: '10-30 minutes'
  },
  // Optimism
  10: {
    name: 'Optimism',
    usdcAddress: '0x7F5c764cBc14f9669B88837ca1490cCa17c31607', // USDC on Optimism
    factoryAddress: process.env.REACT_APP_OPTIMISM_FACTORY_ADDRESS,
    rpcUrl: process.env.REACT_APP_OPTIMISM_RPC_URL || 'https://opt-mainnet.g.alchemy.com/v2/your-api-key',
    minDeposit: 10,
    estimatedTime: '10-30 minutes'
  },
  // Polygon
  137: {
    name: 'Polygon',
    usdcAddress: '0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174', // USDC on Polygon
    factoryAddress: process.env.REACT_APP_POLYGON_FACTORY_ADDRESS,
    rpcUrl: process.env.REACT_APP_POLYGON_RPC_URL || 'https://polygon-mainnet.g.alchemy.com/v2/your-api-key',
    minDeposit: 10,
    estimatedTime: '10-30 minutes'
  },
  // Avalanche
  43114: {
    name: 'Avalanche',
    usdcAddress: '0xB97EF9Ef8734C71904D8002F8b6Bc66Dd9c48a6E', // USDC on Avalanche
    factoryAddress: process.env.REACT_APP_AVALANCHE_FACTORY_ADDRESS,
    rpcUrl: process.env.REACT_APP_AVALANCHE_RPC_URL || 'https://api.avax.network/ext/bc/C/rpc',
    minDeposit: 10,
    estimatedTime: '10-30 minutes'
  },
  // Base
  8453: {
    name: 'Base',
    usdcAddress: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', // USDC on Base
    factoryAddress: process.env.REACT_APP_BASE_FACTORY_ADDRESS,
    rpcUrl: process.env.REACT_APP_BASE_RPC_URL || 'https://mainnet.base.org',
    minDeposit: 10,
    estimatedTime: '10-30 minutes'
  },
  // BNB Chain
  56: {
    name: 'BNB Chain',
    usdcAddress: '0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d', // USDC on BNB Chain
    factoryAddress: process.env.REACT_APP_BNB_FACTORY_ADDRESS,
    rpcUrl: process.env.REACT_APP_BNB_RPC_URL || 'https://bsc-dataseed.binance.org',
    minDeposit: 10,
    estimatedTime: '10-30 minutes'
  }
};

export default chainConfig;