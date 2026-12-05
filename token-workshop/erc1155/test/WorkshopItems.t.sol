// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {IAccessControl} from "@openzeppelin/contracts/access/IAccessControl.sol";
import {IERC1155Errors} from "@openzeppelin/contracts/interfaces/draft-IERC6093.sol";
import {WorkshopItems} from "../src/WorkshopItems.sol";

/// @notice Access control berbasis peran pada ERC-1155.
contract WorkshopItemsTest is Test {
    WorkshopItems items;
    address admin = makeAddr("admin");
    address alice = makeAddr("alice");
    address bob = makeAddr("bob");

    function setUp() public {
        items = new WorkshopItems(admin, "ipfs://CID/{id}.json");
    }

    function test_AdminCanMintBatch() public {
        uint256[] memory ids = new uint256[](2);
        ids[0] = items.TICKET();
        ids[1] = items.BADGE();
        uint256[] memory amounts = new uint256[](2);
        amounts[0] = 10;
        amounts[1] = 1;

        vm.prank(admin);
        items.mintBatch(alice, ids, amounts);

        assertEq(items.balanceOf(alice, items.TICKET()), 10);
        assertEq(items.balanceOf(alice, items.BADGE()), 1);
    }

    function test_RevertWhen_NonMinterMints() public {
        // Ambil nilai lebih dulu: panggilan items.TICKET() di dalam argumen
        // akan "memakan" vm.prank / vm.expectRevert sebelum mint dipanggil.
        bytes32 role = items.MINTER_ROLE();
        uint256 ticket = items.TICKET();

        vm.expectRevert(abi.encodeWithSelector(IAccessControl.AccessControlUnauthorizedAccount.selector, alice, role));
        vm.prank(alice);
        items.mint(alice, ticket, 1);
    }

    function test_GrantedMinterCanMint() public {
        bytes32 role = items.MINTER_ROLE();
        uint256 ticket = items.TICKET();

        vm.prank(admin);
        items.grantRole(role, alice);

        vm.prank(alice);
        items.mint(alice, ticket, 3);
        assertEq(items.balanceOf(alice, ticket), 3);
    }

    function test_RevokedMinterIsRejected() public {
        bytes32 role = items.MINTER_ROLE();
        uint256 ticket = items.TICKET();

        vm.startPrank(admin);
        items.grantRole(role, alice);
        items.revokeRole(role, alice);
        vm.stopPrank();

        assertFalse(items.hasRole(role, alice));
        vm.expectRevert(abi.encodeWithSelector(IAccessControl.AccessControlUnauthorizedAccount.selector, alice, role));
        vm.prank(alice);
        items.mint(alice, ticket, 1);
    }

    function test_HolderCanTransferPartOfBalance() public {
        uint256 ticket = items.TICKET();
        vm.prank(admin);
        items.mint(alice, ticket, 5);

        vm.prank(alice);
        items.safeTransferFrom(alice, bob, ticket, 2, "");

        assertEq(items.balanceOf(alice, ticket), 3);
        assertEq(items.balanceOf(bob, ticket), 2);
    }

    function test_RevertWhen_TransferMoreThanBalance() public {
        uint256 ticket = items.TICKET();
        vm.prank(admin);
        items.mint(alice, ticket, 1);

        vm.expectRevert(abi.encodeWithSelector(IERC1155Errors.ERC1155InsufficientBalance.selector, alice, 1, 2, ticket));
        vm.prank(alice);
        items.safeTransferFrom(alice, bob, ticket, 2, "");
    }
}
