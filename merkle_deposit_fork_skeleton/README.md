# USDC Cross-Chain Deposit System

A system for enabling USDC deposits from any EVM chain to a user's Aptos wallet.

## Features

- Direct USDC deposits from any EVM chain to Aptos
- Keeper infrastructure for monitoring and processing deposits
- Secure contract implementation based on Defy's audited contracts
- Minimum deposit requirements to prevent dust attacks
- Protection against accidental ETH transfers
- Token rescue functionality with USDC protection

## Setup

1. Install dependencies:
```
npm install
```

2. Configure environment:
```
cp keeper/.env.example keeper/.env
```
Edit the `.env` file with your RPC provider URL and private key.

3. Build the project:
```
npm run build
```

4. Run tests:
```
npm test
```

5. Deploy factory:
```
npm run deploy
```

6. Start the keeper:
```
npm run keeper:build
npm run keeper:start
```

## Architecture

- `contracts/`: Solidity contracts for the deposit system
- `keeper/`: TypeScript keeper for monitoring and processing deposits
- `aptos/`: Aptos Move modules for receiving deposits
- `scripts/`: Deployment scripts
- `test/`: Test files

## Deployment

The system requires deployment of:
1. DirectDepositFactory on each EVM chain
2. Aptos receiver module

## Purpose
This repository is a **skeleton fork** to help you reuse Defy's audited deposit model while adding small safety features for production.
**DO NOT** treat this as the full audited code — copy Defy's audited contracts into `contracts/` where indicated and merge the safety snippets.

## What is included
- `contracts/DirectDeposit.sol` — minimal safe snippets to merge into Defy's contract (receive revert, rescueToken).
- `contracts/DirectDepositFactory.sol` — placeholder; copy Defy's audited factory contract here.
- `keeper/` — TypeScript keeper skeleton with dedupe, confirmations, and min-deposit guidance.
- `scripts/` — Hardhat deploy skeleton.
- `aptos/receiver.move` — placeholder for Aptos receiver.
- `README.md` — this file.

## Chains to support (deposits originate on):
Base, Ethereum, Arbitrum, Polygon, Avalanche, Optimism, BNB (and others as configured).

## Engineer tasks (high priority)
1. **Copy audited Defy contracts**
- Copy `DirectDeposit.sol` and `DirectDepositFactory.sol` from the Defy repository into `contracts/`.
- Merge the `receive()`, `fallback()`, `rescueToken()` and `TokenRescued` event from `DirectDeposit.sol` in this repo into Defy's DirectDeposit contract. **Do not change** Defy's bridge logic.

2. **Set USDC addresses per chain**
   - Prepare a mapping of chain -> USDC contract address and add to config. Validate addresses match Circle's supported tokens.

3. **Keeper**
   - Implement event ABI integration using Defy's factory/events.
   - Add confirmation wait (CONFIRMATIONS) before processing.
   - Implement deduplication (store processed tx hashes).
   - Implement min-deposit check before calling `sendToAptos`.
   - Implement retry queue & alerting on repeated failures.

4. **Pre-deploy check**
   - Backend should `eth_getCode` the derived deposit address. If code exists, reject that salt and derive an alternative.

5. **Aptos receiver**
   - Implement or copy a Move module that accepts minted USDC from Circle and credits users based on mapping (Aptos account ↔ EVM deposit salt).

6. **Governance & keys**
   - Use multisig for owner/administration.
   - Secure keeper private keys (HSM / vault recommended).

7. **Testing**
   - Test wrong-token deposits (rescueToken flow).
   - Test CREATE2 pre-deploy attack simulation.
   - Test reorgs, duplicate txs, low amounts.
   - Test end-to-end via Circle CCTP testnet flows if available.

## Deployment (quick)
1. npm install
2. npx hardhat compile
3. npx hardhat run scripts/deploy_factory.ts --network <network>
4. Run keeper:
   - cp keeper/config.example.env keeper/.env
   - edit keeper/.env
   - npm run build && node keeper/dist/index.js  (or ts-node keeper/index.ts for dev)

## Notes & references
- Defy EVM repo: https://github.com/defy/defy-evm
- Circle CCTP docs: https://developers.circle.com/cctp
- Defy docs: https://docs.defy.trade/getting-started/how-to-get-usdc

## Contact
If you want, I can produce a complete fork zip with the MERKLE contract files integrated, but due to licensing we keep placeholders here. The engineer should pull Merkle's audited files into `contracts/` and follow the merge notes above.
