// DirectDepositFactory deployment script
import { ethers } from "hardhat";
import fs from "fs";
import path from "path";

// Chain-specific configuration
const chainConfig: Record<number, {
  usdcAddress: string;
  tokenBridgeAddress: string;
  swapTarget: string;
  keeperAddress: string;
  rescueAddress: string;
  adminAddress: string;
}> = {
  // Ethereum Mainnet
  1: {
    usdcAddress: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
    tokenBridgeAddress: "0x4D73AdB72bC3DD368966edD0f0b2148401A178E2", // LayerZero Token Bridge
    swapTarget: "0xDEF171Fe48CF0115B1d80b88dc8eAB59176FEe57", // ParaSwap Augustus Router
    keeperAddress: "", // Fill in with your keeper address
    rescueAddress: "", // Fill in with your rescue address
    adminAddress: ""   // Fill in with your admin address
  },
  // Arbitrum
  42161: {
    usdcAddress: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831",
    tokenBridgeAddress: "0x1BAcC2205312534375c8d1801C27D28370656cFf",
    swapTarget: "0xDEF171Fe48CF0115B1d80b88dc8eAB59176FEe57",
    keeperAddress: "",
    rescueAddress: "",
    adminAddress: ""
  },
  // Add other chains as needed
};

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying with", deployer.address);

  // Get network information
  const network = await ethers.provider.getNetwork();
  console.log(`Deploying to network: ${network.name} (${network.chainId})`);

  // Check if we have configuration for this chain
  if (!chainConfig[network.chainId]) {
    throw new Error(`No configuration found for chain ID ${network.chainId}`);
  }

  const config = chainConfig[network.chainId];
  
  // If addresses are not set, use deployer address
  if (!config.keeperAddress) config.keeperAddress = deployer.address;
  if (!config.rescueAddress) config.rescueAddress = deployer.address;
  if (!config.adminAddress) config.adminAddress = deployer.address;

  console.log("Deploying with configuration:");
  console.log(JSON.stringify(config, null, 2));

  // Deploy DirectDepositConfig
  console.log("Deploying DirectDepositConfig...");
  const DirectDepositConfig = await ethers.getContractFactory("DirectDepositConfig");
  const directDepositConfig = await DirectDepositConfig.deploy();
  await directDepositConfig.deployed();
  console.log(`DirectDepositConfig deployed at: ${directDepositConfig.address}`);

  // Initialize config
  console.log("Initializing DirectDepositConfig...");
  const initTx = await directDepositConfig.initialize(
    config.tokenBridgeAddress,
    config.usdcAddress,
    config.swapTarget,
    config.keeperAddress,
    config.rescueAddress,
    config.adminAddress
  );
  await initTx.wait();
  console.log("DirectDepositConfig initialized");

  // Deploy DirectDepositFactory
  console.log("Deploying DirectDepositFactory...");
  const DirectDepositFactory = await ethers.getContractFactory("DirectDepositFactory");
  const factory = await DirectDepositFactory.deploy(directDepositConfig.address);
  await factory.deployed();
  console.log(`DirectDepositFactory deployed at: ${factory.address}`);

  // Save deployment information
  const deploymentInfo = {
    network: {
      name: network.name,
      chainId: network.chainId
    },
    directDepositConfig: directDepositConfig.address,
    directDepositFactory: factory.address,
    timestamp: new Date().toISOString()
  };

  const deploymentDir = path.join(__dirname, "../deployments");
  if (!fs.existsSync(deploymentDir)) {
    fs.mkdirSync(deploymentDir, { recursive: true });
  }

  fs.writeFileSync(
    path.join(deploymentDir, `${network.name}.json`),
    JSON.stringify(deploymentInfo, null, 2)
  );

  console.log("Deployment information saved to:", path.join(deploymentDir, `${network.name}.json`));
  console.log("Deployment complete!");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
