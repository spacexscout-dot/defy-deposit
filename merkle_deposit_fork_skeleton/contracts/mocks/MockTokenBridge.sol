// SPDX-License-Identifier: MIT
pragma solidity 0.8.25;

import {LzLib} from "@layerzerolabs/solidity-examples/contracts/libraries/LzLib.sol";

contract MockTokenBridge {
    event SendToAptos(
        address token,
        bytes32 aptosAddress,
        uint256 amount,
        address refundAddress
    );

    function sendToAptos(
        address _token,
        bytes32 _aptosAddress,
        uint256 _amount,
        LzLib.CallParams calldata _callParams,
        bytes calldata _adapterParams
    ) external payable {
        // Just emit an event for testing
        emit SendToAptos(_token, _aptosAddress, _amount, _callParams.refundAddress);
    }

    function quoteForSend(
        LzLib.CallParams calldata _callParams,
        bytes calldata _adapterParams
    ) external pure returns (uint256 nativeFee, uint256 zroFee) {
        // Return mock fees
        return (0.01 ether, 0);
    }
}