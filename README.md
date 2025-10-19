# Defy Direct Deposit System

A secure and efficient direct deposit system for cross-chain transfers.

## Project Structure

- `contracts/`: Optimized Solidity smart contracts
- `defy-frontend/`: React frontend for testing deposits
- `test/`: Test files for the smart contracts

## Features

- Gas-optimized smart contracts
- Direct USDC deposits to Aptos addresses
- LayerZero integration for cross-chain transfers
- Simple testing frontend

## Quick Start

### Smart Contracts

```
cd contracts
npm install
npx hardhat compile
npx hardhat test
```

### Frontend

```
cd defy-frontend
npm install
npm start
```

## Security

- Reentrancy protection
- USDC whitelisting
- Admin rescue functionality
- Comprehensive error handling