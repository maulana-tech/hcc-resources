// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {IERC721Errors} from "@openzeppelin/contracts/interfaces/draft-IERC6093.sol";
import {WorkshopNFT} from "../src/WorkshopNFT.sol";

/// @notice Setiap NFT unik: punya ID, pemilik, dan metadata sendiri.
contract WorkshopNFTTest is Test {
    WorkshopNFT nft;
    address owner = makeAddr("owner");
    address alice = makeAddr("alice");
    address bob = makeAddr("bob");

    function setUp() public {
        nft = new WorkshopNFT(owner);
    }

    function test_OwnerCanMint() public {
        vm.prank(owner);
        uint256 id = nft.safeMint(alice, "ipfs://CID/1.json");

        assertEq(id, 0);
        assertEq(nft.ownerOf(0), alice);
        assertEq(nft.tokenURI(0), "ipfs://CID/1.json");
        assertEq(nft.nextTokenId(), 1);
    }

    function test_IdsAreSequential() public {
        vm.startPrank(owner);
        nft.safeMint(alice, "ipfs://CID/1.json");
        uint256 second = nft.safeMint(bob, "ipfs://CID/2.json");
        vm.stopPrank();

        assertEq(second, 1);
        assertEq(nft.balanceOf(alice), 1);
        assertEq(nft.ownerOf(1), bob);
    }

    function test_RevertWhen_NonOwnerMints() public {
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, alice));
        vm.prank(alice);
        nft.safeMint(alice, "ipfs://CID/1.json");
    }

    function test_HolderCanTransfer() public {
        vm.prank(owner);
        nft.safeMint(alice, "ipfs://CID/1.json");

        vm.prank(alice);
        nft.safeTransferFrom(alice, bob, 0);
        assertEq(nft.ownerOf(0), bob);
    }

    function test_RevertWhen_StrangerTransfers() public {
        vm.prank(owner);
        nft.safeMint(alice, "ipfs://CID/1.json");

        vm.expectRevert(abi.encodeWithSelector(IERC721Errors.ERC721InsufficientApproval.selector, bob, 0));
        vm.prank(bob);
        nft.transferFrom(alice, bob, 0);
    }

    function test_RevertWhen_TokenDoesNotExist() public {
        vm.expectRevert(abi.encodeWithSelector(IERC721Errors.ERC721NonexistentToken.selector, 7));
        nft.tokenURI(7);
    }
}
