// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {WorkshopToken} from "../src/WorkshopToken.sol";

contract WorkshopTokenTest is Test {
    WorkshopToken token;
    address owner = makeAddr("owner");
    address alice = makeAddr("alice");

    function setUp() public {
        token = new WorkshopToken(owner);
    }

    function test_InitialSupplyGoesToOwner() public view {
        assertEq(token.totalSupply(), 100_000 ether);
        assertEq(token.balanceOf(owner), 100_000 ether);
    }

    function test_Transfer() public {
        vm.prank(owner);
        assertTrue(token.transfer(alice, 50 ether));
        assertEq(token.balanceOf(alice), 50 ether);
    }

    function test_OwnerCanMint() public {
        vm.prank(owner);
        token.mint(alice, 10 ether);
        assertEq(token.balanceOf(alice), 10 ether);
    }

    function test_RevertWhen_NonOwnerMints() public {
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, alice));
        vm.prank(alice);
        token.mint(alice, 1 ether);
    }

    function test_RevertWhen_MintExceedsMaxSupply() public {
        uint256 available = token.MAX_SUPPLY() - token.totalSupply();
        vm.expectRevert(abi.encodeWithSelector(WorkshopToken.MaxSupplyExceeded.selector, available + 1, available));
        vm.prank(owner);
        token.mint(alice, available + 1);
    }

    /// @dev Fuzz test: Foundry mencoba banyak nilai `amount` secara acak.
    function testFuzz_Transfer(uint256 amount) public {
        amount = bound(amount, 0, token.balanceOf(owner));
        vm.prank(owner);
        assertTrue(token.transfer(alice, amount));
        assertEq(token.balanceOf(alice), amount);
        assertEq(token.balanceOf(owner), 100_000 ether - amount);
    }
}
