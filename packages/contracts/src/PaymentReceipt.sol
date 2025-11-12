// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

// PaymentReceipt stores a minimal on-chain proof that a payment occurred for an agent service.
contract PaymentReceipt {
    struct Receipt {
        address payer;
        address payee;
        uint256 amount;
        uint256 timestamp;
        string txHash;
    }

    Receipt[] public receipts;
    event PaymentRecorded(address payer, address payee, uint256 amount, string txHash);

    function recordPayment(address payee, uint256 amount, string calldata txHash) external {
        receipts.push(Receipt(msg.sender, payee, amount, block.timestamp, txHash));
        emit PaymentRecorded(msg.sender, payee, amount, txHash);
    }

    function getAllReceipts() external view returns (Receipt[] memory) {
        return receipts;
    }
}


