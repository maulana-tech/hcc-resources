// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {SafeVault} from "../src/security/SafeVault.sol";

/// @dev Penerima tiruan khusus test: saat menerima ETH, ia mencoba memanggil
///      `withdraw` sekali lagi lalu mencatat hasilnya.
contract ReenteringReceiver {
    SafeVault immutable vault;
    bool public tried;
    bool public secondCallSucceeded;
    bytes public revertData;

    constructor(SafeVault _vault) {
        vault = _vault;
    }

    function depositAndWithdraw() external payable {
        vault.deposit{value: msg.value}();
        vault.withdraw();
    }

    receive() external payable {
        tried = true;
        (secondCallSucceeded, revertData) = address(vault).call(abi.encodeCall(SafeVault.withdraw, ()));
    }
}

contract SafeVaultTest is Test {
    SafeVault vault;
    address alice = makeAddr("alice");

    function setUp() public {
        vault = new SafeVault();
        vm.deal(alice, 10 ether);
        vm.prank(alice);
        vault.deposit{value: 5 ether}();
    }

    function test_BlocksReentrantWithdraw() public {
        ReenteringReceiver receiver = new ReenteringReceiver(vault);
        receiver.depositAndWithdraw{value: 1 ether}();

        assertTrue(receiver.tried());
        assertFalse(receiver.secondCallSucceeded());
        assertEq(bytes4(receiver.revertData()), bytes4(keccak256("ReentrancyGuardReentrantCall()")));
        assertEq(address(receiver).balance, 1 ether); // hanya uangnya sendiri
        assertEq(address(vault).balance, 5 ether); // deposit Alice utuh
    }
}
