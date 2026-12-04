// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {SafeVault} from "../src/security/SafeVault.sol";

/// @dev Handler: membatasi aksi acak agar masuk akal dan mencatat total versi kita sendiri.
contract VaultHandler is Test {
    SafeVault public vault;
    uint256 public ghostBalance; // berapa ETH yang SEHARUSNYA ada di vault

    address[] internal users = [address(0x1001), address(0x1002), address(0x1003)];

    constructor(SafeVault _vault) {
        vault = _vault;
    }

    function deposit(uint256 userSeed, uint256 amount) external {
        address user = users[userSeed % users.length];
        amount = bound(amount, 1, 10 ether);
        vm.deal(user, amount);
        vm.prank(user);
        vault.deposit{value: amount}();
        ghostBalance += amount;
    }

    function withdraw(uint256 userSeed) external {
        address user = users[userSeed % users.length];
        uint256 amount = vault.balanceOf(user);
        if (amount == 0) return;
        vm.prank(user);
        vault.withdraw();
        ghostBalance -= amount;
    }

    function sumOfUserBalances() external view returns (uint256 total) {
        for (uint256 i; i < users.length; i++) {
            total += vault.balanceOf(users[i]);
        }
    }
}

/// @notice Invariant test: aturan yang harus selalu benar, apa pun urutan transaksinya.
contract SafeVaultInvariantTest is Test {
    SafeVault vault;
    VaultHandler handler;

    function setUp() public {
        vault = new SafeVault();
        handler = new VaultHandler(vault);
        targetContract(address(handler));
    }

    function invariant_VaultHoldsExactlyWhatItOwes() public view {
        assertEq(address(vault).balance, handler.ghostBalance());
        assertEq(address(vault).balance, handler.sumOfUserBalances());
    }
}
