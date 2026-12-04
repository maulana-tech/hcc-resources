// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {IERC20Errors} from "@openzeppelin/contracts/interfaces/draft-IERC6093.sol";
import {WorkshopToken} from "../src/WorkshopToken.sol";

/// @notice Membuktikan cara kerja izin token (approve / allowance / revoke) tanpa jaringan.
///         Ini versi lokal dari demo `cast send ... approve` di README, Langkah 6.
contract AllowanceTest is Test {
    WorkshopToken token;
    address owner = makeAddr("owner");
    address spender = makeAddr("spender");
    address bob = makeAddr("bob");

    function setUp() public {
        token = new WorkshopToken(owner);
    }

    function test_ApproveSetsAllowance() public {
        vm.prank(owner);
        assertTrue(token.approve(spender, 10 ether));
        assertEq(token.allowance(owner, spender), 10 ether);
    }

    function test_TransferFromSpendsAllowance() public {
        vm.prank(owner);
        token.approve(spender, 10 ether);

        vm.prank(spender);
        assertTrue(token.transferFrom(owner, bob, 4 ether));

        assertEq(token.balanceOf(bob), 4 ether);
        assertEq(token.allowance(owner, spender), 6 ether); // sisa izin berkurang
    }

    function test_RevertWhen_SpendingAfterRevoke() public {
        vm.startPrank(owner);
        token.approve(spender, 10 ether);
        token.approve(spender, 0); // cabut izin
        vm.stopPrank();
        assertEq(token.allowance(owner, spender), 0);

        vm.expectRevert(abi.encodeWithSelector(IERC20Errors.ERC20InsufficientAllowance.selector, spender, 0, 1 ether));
        vm.prank(spender);
        token.transferFrom(owner, bob, 1 ether);
    }

    /// @dev Kenapa izin "unlimited" berbahaya: nilainya tidak pernah berkurang,
    ///      jadi spender bisa terus menarik token sampai izin dicabut.
    function test_UnlimitedApprovalNeverDecreases() public {
        vm.prank(owner);
        token.approve(spender, type(uint256).max);

        vm.prank(spender);
        token.transferFrom(owner, bob, 50_000 ether);

        assertEq(token.allowance(owner, spender), type(uint256).max);
    }
}
