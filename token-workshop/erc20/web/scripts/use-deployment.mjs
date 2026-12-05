// Baca hasil deploy terakhir dari Foundry (../broadcast) lalu tulis .env.local.
// Pemakaian: node scripts/use-deployment.mjs <chainId>   (31337 = anvil, 11155111 = sepolia)
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const CHAINS = { 31337: "anvil", 11155111: "sepolia" };
const web = join(dirname(fileURLToPath(import.meta.url)), "..");
const { contract, script } = JSON.parse(readFileSync(join(web, "workshop.config.json"), "utf8"));
const chainId = process.argv[2] ?? "31337";
const chain = CHAINS[chainId];
if (!chain) {
  console.error(`Chain ${chainId} tidak dikenal. Pakai 31337 (anvil) atau 11155111 (sepolia).`);
  process.exit(1);
}

const file = join(web, "..", "broadcast", script, chainId, "run-latest.json");
if (!existsSync(file)) {
  console.error(`Belum ada hasil deploy di ${file}.\nDeploy dulu dengan forge script (lihat README folder ini).`);
  process.exit(1);
}

const run = JSON.parse(readFileSync(file, "utf8"));
const tx = run.transactions.find((t) => t.transactionType === "CREATE" && t.contractName === contract);
if (!tx) {
  console.error(`Tidak menemukan deploy ${contract} di ${file}.`);
  process.exit(1);
}
const receipt = run.receipts.find((r) => r.transactionHash === tx.hash);
const fromBlock = receipt ? BigInt(receipt.blockNumber).toString() : "0";

// Pertahankan VITE_RPC_URL kalau sudah diatur sendiri.
const envFile = join(web, ".env.local");
const keep = existsSync(envFile)
  ? readFileSync(envFile, "utf8").split("\n").filter((l) => l.startsWith("VITE_RPC_URL="))
  : [];
const lines = [`VITE_CHAIN=${chain}`, `VITE_CONTRACT_ADDRESS=${tx.contractAddress}`, `VITE_FROM_BLOCK=${fromBlock}`, ...keep];
writeFileSync(envFile, `${lines.join("\n")}\n`);

console.log(`${contract} di ${chain}: ${tx.contractAddress} (blok ${fromBlock})`);
console.log("Ditulis ke web/.env.local. Kalau `npm run dev` sedang jalan, hentikan lalu jalankan lagi.");
