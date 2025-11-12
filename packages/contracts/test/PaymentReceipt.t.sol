// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "../src/PaymentReceipt.sol";

// Foundry tests for PaymentReceipt contract
contract PaymentReceiptTest {
    PaymentReceipt private receipt;
    address private payer = address(0x1234);
    address private payee = address(0x5678);

    function setUp() public {
        receipt = new PaymentReceipt();
    }

    function testRecordPayment() public {
        receipt = new PaymentReceipt();
        
        // Record a payment
        receipt.recordPayment(payee, 1000000, "0xabc123");
        
        // Retrieve all receipts
        PaymentReceipt.Receipt[] memory receipts = receipt.getAllReceipts();
        
        require(receipts.length == 1, "Should have 1 receipt");
        require(receipts[0].payer == address(this), "Payer should be this contract");
        require(receipts[0].payee == payee, "Payee mismatch");
        require(receipts[0].amount == 1000000, "Amount mismatch");
        require(keccak256(bytes(receipts[0].txHash)) == keccak256(bytes("0xabc123")), "TxHash mismatch");
        require(receipts[0].timestamp > 0, "Timestamp should be set");
    }

    function testMultiplePayments() public {
        receipt = new PaymentReceipt();
        
        // Record multiple payments
        receipt.recordPayment(payee, 1000000, "0xabc123");
        receipt.recordPayment(payee, 2000000, "0xdef456");
        receipt.recordPayment(address(0x9999), 500000, "0xghi789");
        
        PaymentReceipt.Receipt[] memory receipts = receipt.getAllReceipts();
        
        require(receipts.length == 3, "Should have 3 receipts");
        require(receipts[0].amount == 1000000, "First amount mismatch");
        require(receipts[1].amount == 2000000, "Second amount mismatch");
        require(receipts[2].amount == 500000, "Third amount mismatch");
        require(receipts[2].payee == address(0x9999), "Third payee mismatch");
    }

    function testEmptyReceipts() public {
        receipt = new PaymentReceipt();
        
        PaymentReceipt.Receipt[] memory receipts = receipt.getAllReceipts();
        require(receipts.length == 0, "Should have 0 receipts initially");
    }

    function testTimestampIncreases() public {
        receipt = new PaymentReceipt();
        
        receipt.recordPayment(payee, 1000000, "0xabc123");
        uint256 firstTimestamp = receipt.getAllReceipts()[0].timestamp;
        
        // Simulate time passing (in real blockchain, block.timestamp changes)
        receipt.recordPayment(payee, 2000000, "0xdef456");
        uint256 secondTimestamp = receipt.getAllReceipts()[1].timestamp;
        
        // Timestamps should be equal or increase (depends on block time)
        require(secondTimestamp >= firstTimestamp, "Timestamp should not decrease");
    }

    function testZeroAmountAllowed() public {
        receipt = new PaymentReceipt();
        
        // Should allow zero amount (edge case)
        receipt.recordPayment(payee, 0, "0xzero");
        
        PaymentReceipt.Receipt[] memory receipts = receipt.getAllReceipts();
        require(receipts.length == 1, "Should record zero-amount payment");
        require(receipts[0].amount == 0, "Amount should be 0");
    }
}
