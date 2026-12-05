# ERC-1155: Workshop Items

Multi-token: satu contract menyimpan banyak jenis token. `TICKET` (ID 1) dicetak banyak dan setara, `BADGE` (ID 2) langka. Hak mencetak diatur dengan `AccessControl`.

Setup awal (Foundry, Node.js, clone dengan submodule) ada di [README utama](../README.md#langkah-0-persiapan-di-rumah).

## Isi

| File | Isi |
| --- | --- |
| [`src/WorkshopItems.sol`](src/WorkshopItems.sol) | `ERC1155` + `AccessControl`, `MINTER_ROLE`, `mint` dan `mintBatch` |
| [`test/WorkshopItems.t.sol`](test/WorkshopItems.t.sol) | Mint batch, ditolak tanpa peran, grant dan revoke, transfer sebagian saldo |
| [`script/DeployItems.s.sol`](script/DeployItems.s.sol) | Deploy dengan admin = wallet pengirim. URI dari `ITEMS_URI` |
| [`web/`](web/) | UI di <http://localhost:4155> |
| [`web/public/metadata/`](web/public/metadata/), [`web/public/items/`](web/public/items/) | Metadata dan gambar item untuk demo lokal |

## Compile dan test

```bash
forge build
forge test
```

Hasil yang diharapkan: 6 test lulus.

## Jalankan lokal dengan UI

Di Windows, jalankan semua perintah di **Git Bash**. Pastikan `npm install` sudah dijalankan di `web/` ([README utama, Langkah 1.4](../README.md#14-pasang-dependensi-ui)).

**Terminal 1:** jalankan blockchain lokal dan biarkan tetap berjalan.

```bash
anvil
```

**Terminal 2:** buka terminal baru dan masuk ke folder `erc1155/` di clone-mu (misalnya `cd ~/hcc-resources/token-workshop/erc1155`, sesuaikan dengan lokasi clone-mu). Deploy contract lalu jalankan UI.

```bash
forge script script/DeployItems.s.sol --rpc-url localhost --broadcast --unlocked --sender 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266
(cd web && npm run use:local && npm run dev)
```

Buka <http://localhost:4155>, lalu klik **Hubungkan** dan pilih **Anvil #0 · deployer**. Hentikan server dengan `Ctrl+C`; terminal kembali ke folder `erc1155/`. Kalau Anvil dijalankan ulang, hentikan server dengan `Ctrl+C` lalu ulangi kedua perintah di atas.

Tanpa `ITEMS_URI`, script memakai `http://localhost:4155/metadata/{id}.json`, yaitu metadata contoh yang disajikan `npm run dev`.

## Yang ada di UI

| Tile | Fungsi contract |
| --- | --- |
| Item di contract ini | `uri(id)` dengan `{id}` diganti hex 64 digit, `balanceOfBatch` |
| Peran (AccessControl) | `hasRole`, lalu `grantRole` dan `revokeRole` untuk `MINTER_ROLE` lewat tombol **Beri MINTER_ROLE** dan **Cabut MINTER_ROLE** (khusus admin) |
| Mint satu jenis | `mint(to, id, amount)`, khusus `MINTER_ROLE` |
| Mint batch | `mintBatch(to, ids, amounts)` |
| Kirim item | `safeTransferFrom(from, to, id, amount, data)` |
| Riwayat event | Log `TransferSingle`, `TransferBatch`, `RoleGranted`, `RoleRevoked` |

## Deploy ke Sepolia

`ITEMS_URI` opsional. Tanpa itu, metadata hanya terbuka di komputermu. Supaya gambar item tampil untuk semua orang: (1) unggah gambar `web/public/items/ticket.svg` dan `badge.svg` ke IPFS, lalu catat CID-nya. (2) Di salinan file `web/public/metadata/*.json` (nama file hex 64 digit), ganti nilai `image` (`/items/ticket.svg` dan `/items/badge.svg`) menjadi `ipfs://CID_GAMBAR/ticket.svg` dan `ipfs://CID_GAMBAR/badge.svg`. (3) Unggah folder metadata itu ke IPFS. (4) Isi baris `ITEMS_URI=ipfs://CID_METADATA/{id}.json` di `.env` sebelum deploy.

Dari folder `erc1155/` (kalau terminalmu masih di `erc1155/web`, jalankan `cd ..` dulu), salin `.env.example` menjadi `.env`, lalu isi `ETHERSCAN_API_KEY`:

```bash
cp .env.example .env
```

Deploy dan verifikasi (password keystore akan diminta):

```bash
forge script script/DeployItems.s.sol --rpc-url sepolia --account deployer \
  --skip-simulation --broadcast --verify --verifier etherscan
```

Hubungkan UI ke contract di Sepolia. Jalankan dari folder `erc1155/`; tanda kurung membuat terminal tetap di `erc1155/` setelah server dihentikan:

```bash
(cd web && npm install && npm run use:sepolia && npm run dev)
```

Kalau sebelumnya kamu menambahkan baris `VITE_RPC_URL` ke `web/.env.local`, baris itu tetap dipertahankan oleh `use:sepolia` maupun `use:local`. Hapus barisnya sebelum kembali ke Anvil.

Klik **Hubungkan → Wallet browser (MetaMask, dll.)**. Kalau muncul tombol **Ganti jaringan ke Sepolia**, klik lalu setujui di MetaMask.

Kalau verifikasi gagal, contract tidak perlu di-deploy ulang. Perintah ini meminta password keystore lagi untuk `$(cast wallet address --account deployer)`; kalau prompt macet, ganti seluruh `$(...)` itu dengan alamat deployer-mu:

```bash
forge verify-contract ALAMAT_CONTRACT src/WorkshopItems.sol:WorkshopItems \
  --chain sepolia --verifier etherscan --watch \
  --constructor-args $(cast abi-encode "constructor(address,string)" $(cast wallet address --account deployer) "URI_SAAT_DEPLOY")
```

Penjelasan lengkap: [README utama, Langkah 6](../README.md#langkah-6-deploy-dan-verifikasi-di-sepolia).
