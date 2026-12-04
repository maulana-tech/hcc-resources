// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @title Vault ETH yang aman dari reentrancy.
/// @dev Dua lapis pertahanan: pola Checks-Effects-Interactions dan `nonReentrant`.
///
/// Versi RENTAN (jangan dipakai) mengirim ETH dulu, baru mencatat saldo:
///
///     function withdraw() external {
///         uint256 amount = balanceOf[msg.sender];
///         (bool ok,) = msg.sender.call{value: amount}(""); // kirim dulu
///         require(ok);
///         balanceOf[msg.sender] = 0;                        // catat belakangan
///     }
contract SafeVault is ReentrancyGuard {
    mapping(address => uint256) public balanceOf;

    event Deposited(address indexed user, uint256 amount);
    event Withdrawn(address indexed user, uint256 amount);

    error ZeroAmount();
    error NothingToWithdraw();
    error TransferFailed();

    function deposit() external payable {
        if (msg.value == 0) revert ZeroAmount();
        balanceOf[msg.sender] += msg.value;
        emit Deposited(msg.sender, msg.value);
    }

    function withdraw() external nonReentrant {
        // 1. Checks
        uint256 amount = balanceOf[msg.sender];
        if (amount == 0) revert NothingToWithdraw();

        // 2. Effects: catat saldo jadi nol SEBELUM mengirim ETH
        balanceOf[msg.sender] = 0;
        emit Withdrawn(msg.sender, amount);

        // 3. Interactions: panggilan ke luar paling akhir
        (bool ok,) = msg.sender.call{value: amount}("");
        if (!ok) revert TransferFailed();
    }
}
