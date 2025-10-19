# Defy Deposit Implementation Deployment Checklist

## Pre-Deployment Security Verification

- [x] Reentrancy guards implemented on all deposit functions
- [x] USDC addresses whitelisted per chain in chainConfig.js
- [x] Admin rescue functionality with restricted scope implemented
- [x] Keeper keys configured with minimal privilege
- [x] Circle KYC/compliance readiness verified

## Contract Deployment Steps

1. Deploy DirectDepositFactory on each supported chain:
   - Ethereum Mainnet
   - Arbitrum
   - Optimism
   - Polygon
   - Avalanche
   - Base
   - BNB Chain

2. For each deployment:
   - Register with Circle CCTP (TokenMessenger + MessageTransmitter)
   - Configure deterministic address salt logic
   - Update environment variables with factory addresses

3. Deploy Aptos receiver module:
   - Deploy receiver to handle CCTP USDC mints
   - Configure to credit users based on deterministic address mapping

4. Configure Keeper Service:
   - Set up monitoring for deposits to factory-deployed addresses
   - Configure to call `sendToAptos()` when balance > 0
   - Implement confirmation waiting for reorg safety (at least 12 blocks)

## Testing Plan

### Security Testing

- [ ] **Reorg Simulation**:
  - Test deposit processing during chain reorganizations
  - Verify keeper handles reorgs correctly by waiting for sufficient confirmations

- [ ] **Wrong Token/Chain Testing**:
  - Attempt deposits with non-USDC tokens
  - Test deposits from unsupported chains
  - Verify proper error handling and rejection

- [ ] **Pre-deployed Address Testing**:
  - Test with addresses that already have contracts deployed
  - Verify fallback to user's EVM address when needed

- [ ] **Edge Case Testing**:
  - Test with minimum allowed deposit amounts
  - Test with duplicate transactions
  - Test with very large deposit amounts

### Monitoring Setup

- [ ] **TokenMessenger Event Monitoring**:
  - Set up monitoring for all TokenMessenger events
  - Configure alerts for failed or pending transfers
  - Implement reconciliation process for mismatched deposits

- [ ] **Keeper Service Monitoring**:
  - Monitor keeper service uptime and performance
  - Set up alerts for failed transactions or service disruptions
  - Implement backup keeper service for redundancy

## Post-Deployment Verification

1. End-to-End Testing:
   - Complete flow: Deposit → EVM contract → CCTP → Aptos → Credit
   - Verify correct amounts are credited to user accounts
   - Test across all supported chains

2. Performance Monitoring:
   - Track transaction confirmation times
   - Monitor gas costs for keeper operations
   - Optimize parameters based on real-world usage

3. User Experience Verification:
   - Verify deposit address generation is consistent
   - Test UI feedback during deposit process
   - Ensure estimated completion times are accurate

## Emergency Procedures

1. **Contract Pause**:
   - Document procedure to pause deposits if security issue detected
   - Test pause functionality before deployment

2. **Fund Recovery**:
   - Document procedure for recovering stuck funds
   - Test rescue functionality before deployment

3. **Incident Response**:
   - Define escalation procedures for different types of incidents
   - Establish communication channels for emergency response