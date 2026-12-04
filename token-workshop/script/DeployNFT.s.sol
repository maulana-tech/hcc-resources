// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Script, console} from "forge-std/Script.sol";
import {WorkshopNFT} from "../src/WorkshopNFT.sol";

contract DeployNFT is Script {
    function run() external returns (WorkshopNFT nft) {
        vm.startBroadcast();
        (, address deployer,) = vm.readCallers(); // alamat wallet dari --account
        nft = new WorkshopNFT(deployer);
        vm.stopBroadcast();

        console.log("WorkshopNFT:", address(nft));
        console.log("Owner      :", deployer);
    }
}
