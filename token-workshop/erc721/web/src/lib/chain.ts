import { type Address, type Hex, isAddress } from "viem";
import { anvil, sepolia } from "viem/chains";

// Semua pengaturan datang dari .env.local (ditulis `npm run use:local` / `use:sepolia`).
const env = import.meta.env;

export type ChainKey = "anvil" | "sepolia";
export const chainKey: ChainKey = env.VITE_CHAIN === "sepolia" ? "sepolia" : "anvil";
export const chain = chainKey === "sepolia" ? sepolia : anvil;
export const isLocal = chainKey === "anvil";

const DEFAULT_RPC: Record<ChainKey, string> = {
  anvil: "http://127.0.0.1:8545",
  sepolia: "https://ethereum-sepolia-rpc.publicnode.com",
};
export const rpcUrl: string = env.VITE_RPC_URL || DEFAULT_RPC[chainKey];

const rawAddress = (env.VITE_CONTRACT_ADDRESS ?? "").trim();
export const contractAddress: Address | undefined = isAddress(rawAddress) ? rawAddress : undefined;

const rawFromBlock = env.VITE_FROM_BLOCK ?? "";
export const fromBlock: bigint = /^\d+$/.test(rawFromBlock) ? BigInt(rawFromBlock) : 0n;

const explorer = chain.blockExplorers?.default.url;
export const explorerAddress = (a: Address) => (explorer ? `${explorer}/address/${a}` : undefined);
export const explorerTx = (h: Hex) => (explorer ? `${explorer}/tx/${h}` : undefined);

/**
 * Akun bawaan `anvil` (mnemonic "test test ... junk"). Kuncinya publik dan
 * HANYA berlaku di blockchain lokal: jangan pernah kirim dana asli ke sini.
 */
export const DEV_ACCOUNTS: { name: string; label: string; key: Hex; address: Address }[] = [
  {
    name: "Anvil #0",
    label: "Anvil #0 · deployer",
    key: "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80",
    address: "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266",
  },
  {
    name: "Anvil #1",
    label: "Anvil #1",
    key: "0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d",
    address: "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
  },
  {
    name: "Anvil #2",
    label: "Anvil #2",
    key: "0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a",
    address: "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC",
  },
];

/** Tautan ke dua aplikasi standar lainnya (rail kiri). */
export const STANDARDS = [
  { id: "erc20", label: "ERC-20", name: "Fungible token", href: env.VITE_URL_ERC20 || "http://localhost:4020" },
  { id: "erc721", label: "ERC-721", name: "NFT unik", href: env.VITE_URL_ERC721 || "http://localhost:4721" },
  { id: "erc1155", label: "ERC-1155", name: "Multi-token", href: env.VITE_URL_ERC1155 || "http://localhost:4155" },
] as const;
export type StandardId = (typeof STANDARDS)[number]["id"];
