// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Script, console} from "forge-std/Script.sol";
import {WorkshopToken} from "../src/WorkshopToken.sol";

contract DeployToken is Script {
    function run() external returns (WorkshopToken token) {
        vm.startBroadcast();
        (, address deployer,) = vm.readCallers(); // alamat wallet dari --account
        token = new WorkshopToken(deployer);
        vm.stopBroadcast();

        console.log("WorkshopToken:", address(token));
        console.log("Owner        :", deployer);
    }
}
