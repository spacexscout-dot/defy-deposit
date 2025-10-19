import { expect } from "chai";
import { ethers } from "hardhat";
import { Contract, ContractFactory, Signer } from "ethers";

describe("DirectDeposit System", function () {
  let DirectDepositConfig: ContractFactory;
  let DirectDepositFactory: ContractFactory;
  let DirectDeposit: ContractFactory;
  let MockERC20: ContractFactory;
  let MockTokenBridge: ContractFactory;
  
  let config: Contract;
  let factory: Contract;
  let usdc: Contract;
  let tokenBridge: Contract;
  
  let owner: Signer;
  let keeper: Signer;
  let rescuer: Signer;
  let admin: Signer;
  let user: Signer;
  
  let ownerAddress: string;
  let keeperAddress: string;
  let rescuerAddress: string;
  let adminAddress: string;
  let userAddress: string;

  const APTOS_ADDRESS = "0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef";
  const NONCE = 1;
  
  beforeEach(async function () {
    [owner, keeper, rescuer, admin, user] = await ethers.getSigners();
    ownerAddress = await owner.getAddress();
    keeperAddress = await keeper.getAddress();
    rescuerAddress = await rescuer.getAddress();
    adminAddress = await admin.getAddress();
    userAddress = await user.getAddress();
    
    // Deploy mock contracts
    MockERC20 = await ethers.getContractFactory("MockERC20");
    usdc = await MockERC20.deploy("USD Coin", "USDC", 6);
    await usdc.deployed();
    
    MockTokenBridge = await ethers.getContractFactory("MockTokenBridge");
    tokenBridge = await MockTokenBridge.deploy();
    await tokenBridge.deployed();
    
    // Deploy real contracts
    DirectDepositConfig = await ethers.getContractFactory("DirectDepositConfig");
    config = await DirectDepositConfig.deploy();
    await config.deployed();
    
    await config.initialize(
      tokenBridge.address,
      usdc.address,
      ownerAddress, // swap target (using owner for simplicity in tests)
      keeperAddress,
      rescuerAddress,
      adminAddress
    );
    
    DirectDepositFactory = await ethers.getContractFactory("DirectDepositFactory");
    factory = await DirectDepositFactory.deploy(config.address);
    await factory.deployed();
    
    DirectDeposit = await ethers.getContractFactory("DirectDeposit");
  });
  
  describe("DirectDepositFactory", function () {
    it("Should deploy a new DirectDeposit contract", async function () {
      const tx = await factory.deploy(APTOS_ADDRESS, NONCE);
      const receipt = await tx.wait();
      
      // Find the DirectDepositDeployed event
      const event = receipt.events?.find(e => e.event === "DirectDepositDeployed");
      expect(event).to.not.be.undefined;
      
      const directDepositAddress = event?.args?.directDeposit;
      expect(directDepositAddress).to.not.be.undefined;
      
      // Verify the contract was deployed
      const directDeposit = DirectDeposit.attach(directDepositAddress);
      expect(await directDeposit.aptosAddress()).to.equal(APTOS_ADDRESS);
    });
    
    it("Should predict the correct address", async function () {
      const predictedAddress = await factory.getAddress(APTOS_ADDRESS, NONCE);
      
      const tx = await factory.deploy(APTOS_ADDRESS, NONCE);
      const receipt = await tx.wait();
      
      const event = receipt.events?.find(e => e.event === "DirectDepositDeployed");
      const deployedAddress = event?.args?.directDeposit;
      
      expect(deployedAddress).to.equal(predictedAddress);
    });
    
    it("Should deploy to the same address if called with the same parameters", async function () {
      // First deployment
      const tx1 = await factory.deploy(APTOS_ADDRESS, NONCE);
      const receipt1 = await tx1.wait();
      const event1 = receipt1.events?.find(e => e.event === "DirectDepositDeployed");
      const address1 = event1?.args?.directDeposit;
      
      // Try to deploy again with the same parameters
      await expect(factory.deploy(APTOS_ADDRESS, NONCE))
        .to.be.revertedWith("ERC1167: create2 failed");
      
      // Deploy with different nonce
      const tx2 = await factory.deploy(APTOS_ADDRESS, NONCE + 1);
      const receipt2 = await tx2.wait();
      const event2 = receipt2.events?.find(e => e.event === "DirectDepositDeployed");
      const address2 = event2?.args?.directDeposit;
      
      expect(address1).to.not.equal(address2);
    });
  });
  
  describe("DirectDeposit", function () {
    let directDeposit: Contract;
    
    beforeEach(async function () {
      // Deploy a DirectDeposit contract
      const tx = await factory.deploy(APTOS_ADDRESS, NONCE);
      const receipt = await tx.wait();
      const event = receipt.events?.find(e => e.event === "DirectDepositDeployed");
      const directDepositAddress = event?.args?.directDeposit;
      
      directDeposit = DirectDeposit.attach(directDepositAddress);
      
      // Mint some USDC to the user
      await usdc.mint(userAddress, ethers.utils.parseUnits("1000", 6));
      
      // User approves DirectDeposit to spend USDC
      await usdc.connect(user).approve(directDepositAddress, ethers.utils.parseUnits("1000", 6));
    });
    
    it("Should not allow non-keeper to call sendToAptos", async function () {
      await expect(directDeposit.connect(user).sendToAptos(
        ethers.utils.parseUnits("100", 6),
        ethers.utils.parseUnits("1", 6)
      )).to.be.revertedWith("UnauthorizedAccount");
    });
    
    it("Should not allow non-rescuer to call rescue", async function () {
      await expect(directDeposit.connect(user).rescue(
        usdc.address,
        userAddress
      )).to.be.revertedWith("UnauthorizedAccount");
    });
    
    it("Should not allow rescuing USDC", async function () {
      await expect(directDeposit.connect(rescuer).rescue(
        usdc.address,
        rescuerAddress
      )).to.be.revertedWith("Cannot rescue USDC");
    });
    
    it("Should enforce minimum deposit amount", async function () {
      // Transfer a small amount of USDC to the contract
      await usdc.connect(user).transfer(directDeposit.address, 500); // Below MIN_DEPOSIT
      
      // Try to send to Aptos
      await expect(directDeposit.connect(keeper).sendToAptos(
        500,
        0
      )).to.be.revertedWith("InsufficientDeposit");
    });
  });
});