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
forge test
```

Hasil yang diharapkan: 12 test lulus.

## Jalankan lokal dengan UI

Di Windows, jalankan semua perintah di **Git Bash**. Pastikan `npm install` sudah dijalankan di `web/` ([README utama, Langkah 1.4](../README.md#14-pasang-dependensi-ui)).

**Terminal 1:** jalankan blockchain lokal dan biarkan tetap berjalan.

```bash
anvil
```

**Terminal 2:** buka terminal baru dan masuk ke folder `erc20/` di clone-mu (misalnya `cd ~/hcc-resources/token-workshop/erc20`, sesuaikan dengan lokasi clone-mu). Deploy contract lalu jalankan UI.

```bash
forge script script/DeployToken.s.sol --rpc-url localhost --broadcast --unlocked --sender 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266
(cd web && npm run use:local && npm run dev)
```

Buka <http://localhost:4020>, lalu klik **Hubungkan** dan pilih **Anvil #0 · deployer**. Hentikan server dengan `Ctrl+C`; terminal kembali ke folder `erc20/`. Kalau Anvil dijalankan ulang, hentikan server dengan `Ctrl+C` lalu ulangi kedua perintah di atas.

## Yang ada di UI

| Tile | Fungsi contract |
| --- | --- |
| Saldo kamu | `balanceOf`, termasuk angka mentah sebelum dibagi 10^18 |
| Suplai | `totalSupply`, `MAX_SUPPLY` |
| Kirim token | `transfer(to, amount)` |
| Beri izin (approve) | `approve(spender, amount)` dan `allowance`. Pilih **Jumlah tertentu** atau **Unlimited ∞**, lalu klik **Approve**. Tombol **Cabut izin (approve 0)** memanggil `approve(spender, 0)` |
| Pakai izin (transferFrom) | `transferFrom(from, to, amount)` sebagai spender, lewat tombol **Pindahkan** |
| Mint (khusus owner) | `mint(to, amount)`, khusus owner. Akun lain melihat tombol **Coba mint (akan ditolak)** |
| Riwayat event | Log `Transfer` dan `Approval` |

## Deploy ke Sepolia

Dari folder `erc20/` (kalau terminalmu masih di `erc20/web`, jalankan `cd ..` dulu), salin `.env.example` menjadi `.env`, lalu isi `ETHERSCAN_API_KEY`:

```bash
cp .env.example .env
```

Deploy dan verifikasi (password keystore akan diminta):

```bash
forge script script/DeployToken.s.sol --rpc-url sepolia --account deployer \
  --skip-simulation --broadcast --verify --verifier etherscan
```

Hubungkan UI ke contract di Sepolia. Jalankan dari folder `erc20/`; tanda kurung membuat terminal tetap di `erc20/` setelah server dihentikan:

```bash
(cd web && npm install && npm run use:sepolia && npm run dev)
```

Kalau sebelumnya kamu menambahkan baris `VITE_RPC_URL` ke `web/.env.local`, baris itu tetap dipertahankan oleh `use:sepolia` maupun `use:local`. Hapus barisnya sebelum kembali ke Anvil.

Klik **Hubungkan → Wallet browser (MetaMask, dll.)**. Kalau muncul tombol **Ganti jaringan ke Sepolia**, klik lalu setujui di MetaMask.

Kalau verifikasi gagal, contract tidak perlu di-deploy ulang. Perintah ini meminta password keystore lagi untuk `$(cast wallet address --account deployer)`; kalau prompt macet, ganti seluruh `$(...)` itu dengan alamat deployer-mu:

```bash
forge verify-contract ALAMAT_CONTRACT src/WorkshopToken.sol:WorkshopToken \
  --chain sepolia --verifier etherscan --watch \
  --constructor-args $(cast abi-encode "constructor(address)" $(cast wallet address --account deployer))
```

Penjelasan lengkap: [README utama, Langkah 6](../README.md#langkah-6-deploy-dan-verifikasi-di-sepolia).
