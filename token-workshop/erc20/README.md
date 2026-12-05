# ERC-20: Workshop Token (WST)

Token fungible: setiap unit setara dan bisa dipecah sampai 18 desimal. Folder ini juga berisi materi keamanan reentrancy (`SafeVault`).

Setup awal (Foundry, Node.js, clone dengan submodule) ada di [README utama](../README.md#langkah-0-persiapan-di-rumah).

## Isi

| File | Isi |
| --- | --- |
| [`src/WorkshopToken.sol`](src/WorkshopToken.sol) | `ERC20` + `Ownable`, `MAX_SUPPLY` 1 juta, suplai awal 100.000 ke owner |
| [`src/security/SafeVault.sol`](src/security/SafeVault.sol) | Vault ETH dengan Checks-Effects-Interactions dan `nonReentrant` |
| [`test/WorkshopToken.t.sol`](test/WorkshopToken.t.sol) | Transfer, mint, `onlyOwner`, batas suplai, fuzz test |
| [`test/Allowance.t.sol`](test/Allowance.t.sol) | `approve`, `transferFrom`, cabut izin, bahaya izin unlimited |
| [`test/SafeVault.t.sol`](test/SafeVault.t.sol) | Serangan reentrancy yang gagal |
| [`test/SafeVaultInvariant.t.sol`](test/SafeVaultInvariant.t.sol) | Invariant test: saldo vault selalu sama dengan catatannya |
| [`script/DeployToken.s.sol`](script/DeployToken.s.sol) | Deploy dengan pemilik = wallet pengirim |
| [`web/`](web/) | UI di <http://localhost:4020> |

## Compile dan test

```bash
forge build
forge test          # 12 test
```

## Jalankan lokal dengan UI

```bash
# terminal 1
anvil

# terminal 2, dari folder erc20/
forge script script/DeployToken.s.sol --rpc-url localhost --broadcast \
  --unlocked --sender 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266
cd web
npm install
npm run use:local
npm run dev         # http://localhost:4020
```

Klik **Hubungkan → Anvil #0 · deployer**. Akun ini memegang 100.000 WST dan menjadi owner.

## Yang ada di UI

| Tile | Fungsi contract |
| --- | --- |
| Saldo kamu | `balanceOf`, termasuk angka mentah sebelum dibagi 10^18 |
| Suplai | `totalSupply`, `MAX_SUPPLY` |
| Kirim token | `transfer(to, amount)` |
| Beri izin | `approve(spender, amount)`, `allowance`, cabut izin dengan `approve(spender, 0)` |
| Pakai izin | `transferFrom(from, to, amount)` sebagai spender |
| Mint | `mint(to, amount)`, khusus owner |
| Riwayat event | Log `Transfer` dan `Approval` |

## Deploy ke Sepolia

```bash
cp .env.example .env    # isi ETHERSCAN_API_KEY
forge script script/DeployToken.s.sol --rpc-url sepolia --account deployer \
  --skip-simulation --broadcast --verify --verifier etherscan
cd web && npm run use:sepolia && npm run dev
```

Penjelasan lengkap: [README utama, Langkah 6](../README.md#langkah-6-deploy-dan-verifikasi-di-sepolia).
