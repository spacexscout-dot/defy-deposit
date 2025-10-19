import { expect } from "chai";
import { ethers } from "hardhat";
import { Contract, Signer } from "ethers";
import { SignerWithAddress } from "@nomiclabs/hardhat-ethers/signers";

describe("Defy Deposit E2E Tests", function () {
  let factory: Contract;
  let mockUSDC: Contract;
  let mockAptosBridge: Contract;
  let owner: SignerWithAddress;
  let keeper: SignerWithAddress;
  let user: SignerWithAddress;
  let admin: SignerWithAddress;
  let rescue: SignerWithAddress;

  const aptosAddress = "0x" + "1".repeat(64); // Example Aptos address
  const aptosAddressBytes32 = ethers.utils.hexZeroPad(aptosAddress, 32);
  
  beforeEach(async function () {
    // Get signers
    [owner, keeper, user, admin, rescue] = await ethers.getSigners();
    
    // Deploy mock USDC
    const MockToken = await ethers.getContractFactory("MockERC20");
    mockUSDC = await MockToken.deploy("Mock USDC", "mUSDC", 6);
    await mockUSDC.deployed();
    
    // Deploy mock Aptos Bridge
    const MockAptosBridge = await ethers.getContractFactory("MockAptosBridge");
    mockAptosBridge = await MockAptosBridge.deploy();
    await mockAptosBridge.deployed();
    
    // Deploy DirectDepositFactory
    const DirectDepositFactory = await ethers.getContractFactory("DirectDepositFactory");
    factory = await DirectDepositFactory.deploy(
      mockAptosBridge.address,
      mockUSDC.address,
      ethers.constants.AddressZero, // swapTarget - not needed for tests
      keeper.address,
      rescue.address,
      admin.address
    );
    await factory.deployed();
    
    // Mint USDC to user
    await mockUSDC.mint(user.address, ethers.utils.parseUnits("1000", 6));
  });

  it("Should predict deposit address correctly", async function () {
    const nonce = 1; // Example nonce
    const predictedAddress = await factory.getAddress(aptosAddressBytes32, nonce);
    
    // Verify address is not zero
    expect(predictedAddress).to.not.equal(ethers.constants.AddressZero);
    
    // Verify code doesn't exist at address yet
    const code = await ethers.provider.getCode(predictedAddress);
    expect(code).to.equal("0x");
  });

  it("Should deploy deposit contract and handle deposits", async function () {
    const nonce = 1;
    const predictedAddress = await factory.getAddress(aptosAddressBytes32, nonce);
    
    // Create deposit contract
    await factory.createDepositContract(aptosAddressBytes32, nonce);
    
    // Verify code exists at address now
    const code = await ethers.provider.getCode(predictedAddress);
    expect(code).to.not.equal("0x");
    
    // Send USDC to deposit address
    const depositAmount = ethers.utils.parseUnits("100", 6);
    await mockUSDC.connect(user).transfer(predictedAddress, depositAmount);
    
    // Verify balance
    const balance = await mockUSDC.balanceOf(predictedAddress);
    expect(balance).to.equal(depositAmount);
    
    // Simulate keeper calling sendToAptos
    const fee = ethers.utils.parseUnits("1", 6);
    const depositContract = await ethers.getContractAt("DirectDeposit", predictedAddress);
    
    await depositContract.connect(keeper).sendToAptos(depositAmount, fee);
    
    // Verify balance after sending
    const balanceAfter = await mockUSDC.balanceOf(predictedAddress);
    expect(balanceAfter).to.equal(0);
    
    // Verify keeper received fee
    const keeperBalance = await mockUSDC.balanceOf(keeper.address);
    expect(keeperBalance).to.equal(fee);
  });

  it("Should handle wrong token deposits", async function () {
    const nonce = 1;
    await factory.createDepositContract(aptosAddressBytes32, nonce);
    const depositAddress = await factory.getAddress(aptosAddressBytes32, nonce);
    
    // Deploy another token
    const MockToken = await ethers.getContractFactory("MockERC20");
    const wrongToken = await MockToken.deploy("Wrong Token", "WRONG", 18);
    await wrongToken.deployed();
    
    // Mint and send wrong token
    await wrongToken.mint(user.address, ethers.utils.parseEther("100"));
    await wrongToken.connect(user).transfer(depositAddress, ethers.utils.parseEther("10"));
    
    // Admin should be able to rescue wrong tokens
    const depositContract = await ethers.getContractAt("DirectDeposit", depositAddress);
    await depositContract.connect(admin).rescueToken(wrongToken.address, rescue.address);
    
    // Verify rescue address received the tokens
    const rescueBalance = await wrongToken.balanceOf(rescue.address);
    expect(rescueBalance).to.equal(ethers.utils.parseEther("10"));
  });

  it("Should handle minimum deposit requirements", async function () {
    const nonce = 1;
    await factory.createDepositContract(aptosAddressBytes32, nonce);
    const depositAddress = await factory.getAddress(aptosAddressBytes32, nonce);
    
    // Send very small amount (below minimum)
    const tinyAmount = 999; // Below MIN_DEPOSIT of 1000
    await mockUSDC.connect(user).transfer(depositAddress, tinyAmount);
    
    // Attempt to process should fail
    const depositContract = await ethers.getContractAt("DirectDeposit", depositAddress);
    await expect(
      depositContract.connect(keeper).sendToAptos(tinyAmount, 0)
    ).to.be.revertedWith("InsufficientDeposit");
  });

  it("Should handle duplicate transactions", async function () {
    const nonce = 1;
    await factory.createDepositContract(aptosAddressBytes32, nonce);
    const depositAddress = await factory.getAddress(aptosAddressBytes32, nonce);
    
    // First deposit
    const depositAmount = ethers.utils.parseUnits("100", 6);
    await mockUSDC.connect(user).transfer(depositAddress, depositAmount);
    
    const depositContract = await ethers.getContractAt("DirectDeposit", depositAddress);
    await depositContract.connect(keeper).sendToAptos(depositAmount, 0);
    
    // Second deposit (same amount)
    await mockUSDC.connect(user).transfer(depositAddress, depositAmount);
    await depositContract.connect(keeper).sendToAptos(depositAmount, 0);
    
    // Both should succeed (contract doesn't track previous deposits)
    const balanceAfter = await mockUSDC.balanceOf(depositAddress);
    expect(balanceAfter).to.equal(0);
  });
});