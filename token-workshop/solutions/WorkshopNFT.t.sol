// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

// Contoh jawaban latihan di README, Langkah 3.
// Coba tulis sendiri dulu di test/WorkshopNFT.t.sol, baru bandingkan.
// Untuk menjalankan file ini: cp solutions/WorkshopNFT.t.sol test/ && forge test --match-contract WorkshopNFTTest

import {Test} from "forge-std/Test.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {WorkshopNFT} from "../src/WorkshopNFT.sol";

contract WorkshopNFTTest is Test {
    WorkshopNFT nft;
    address owner = makeAddr("owner");
    address alice = makeAddr("alice");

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

    function test_RevertWhen_NonOwnerMints() public {
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, alice));
        vm.prank(alice);
        nft.safeMint(alice, "ipfs://CID/1.json");
    }
}
