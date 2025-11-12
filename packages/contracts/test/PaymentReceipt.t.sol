// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "../src/PaymentReceipt.sol";

// Minimal Foundry tests without external libraries to avoid extra setup.
contract PaymentReceiptTest {
    PaymentReceipt private receipt;

    function setUp() public {
        receipt = new PaymentReceipt();
    }

    function testRecordAndGet() public {
        receipt = new PaymentReceipt();
        address payee = address(0x1234);
        receipt.recordPayment(payee, 1_000_000, "0xabc");
        PaymentReceipt.Receipt[] memory all = receipt.getAllReceipts();
        require(all.length == 1, "length mismatch");
        require(all[0].payer == address(this), "payer mismatch");
        require(all[0].payee == payee, "payee mismatch");
        require(all[0].amount == 1_000_000, "amount mismatch");
        require(keccak256(bytes(all[0].txHash)) == keccak256(bytes("0xabc")), "txHash mismatch");
        require(all[0].timestamp != 0, "timestamp missing");
    }
}


