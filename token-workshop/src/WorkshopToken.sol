// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/// @title Token ERC-20 sederhana dengan batas suplai.
contract WorkshopToken is ERC20, Ownable {
    /// @notice Batas total token yang boleh beredar (1 juta token, 18 desimal).
    uint256 public constant MAX_SUPPLY = 1_000_000 ether;

    error MaxSupplyExceeded(uint256 requested, uint256 available);

    constructor(address initialOwner) ERC20("Workshop Token", "WST") Ownable(initialOwner) {
        _mint(initialOwner, 100_000 ether);
    }

    /// @notice Cetak token baru. Hanya pemilik contract.
    function mint(address to, uint256 amount) external onlyOwner {
        uint256 available = MAX_SUPPLY - totalSupply();
        if (amount > available) revert MaxSupplyExceeded(amount, available);
        _mint(to, amount);
    }
}
