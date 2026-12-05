// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Script, console} from "forge-std/Script.sol";
import {WorkshopItems} from "../src/WorkshopItems.sol";

contract DeployItems is Script {
    function run() external returns (WorkshopItems items) {
        // `{id}` diganti wallet/frontend dengan ID token dalam hex 64 digit.
        // Default-nya metadata contoh yang disajikan web/ saat `npm run dev`.
        string memory uri = vm.envOr("ITEMS_URI", string("http://localhost:4155/metadata/{id}.json"));

        vm.startBroadcast();
        (, address deployer,) = vm.readCallers(); // alamat wallet dari --account / --sender
        items = new WorkshopItems(deployer, uri);
        vm.stopBroadcast();

        console.log("WorkshopItems:", address(items));
        console.log("Admin        :", deployer);
        console.log("URI          :", uri);
    }
}
