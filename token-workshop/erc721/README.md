# ERC-721: Workshop Certificate (WSC)

NFT: setiap token punya ID sendiri dan tepat satu pemilik. Contract hanya menyimpan URI metadata, gambarnya ada di luar blockchain.

Setup awal (Foundry, Node.js, clone dengan submodule) ada di [README utama](../README.md#langkah-0-persiapan-di-rumah).

## Isi

| File | Isi |
| --- | --- |
| [`src/WorkshopNFT.sol`](src/WorkshopNFT.sol) | `ERC721URIStorage` + `Ownable`, ID berurutan lewat `nextTokenId` |
| [`test/WorkshopNFT.t.sol`](test/WorkshopNFT.t.sol) | Mint, ID berurutan, `onlyOwner`, transfer, izin, token yang belum ada |
| [`script/DeployNFT.s.sol`](script/DeployNFT.s.sol) | Deploy dengan pemilik = wallet pengirim |
| [`metadata/1.json`](metadata/1.json) | Contoh metadata untuk diunggah ke IPFS |
| [`web/`](web/) | UI di <http://localhost:4721> |
| [`web/public/metadata/`](web/public/metadata/), [`web/public/nft/`](web/public/nft/) | Tiga metadata dan gambar sertifikat untuk demo lokal |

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

**Terminal 2:** buka terminal baru dan masuk ke folder `erc721/` di clone-mu (misalnya `cd ~/hcc-resources/token-workshop/erc721`, sesuaikan dengan lokasi clone-mu). Deploy contract lalu jalankan UI.

```bash
forge script script/DeployNFT.s.sol --rpc-url localhost --broadcast --unlocked --sender 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266
(cd web && npm run use:local && npm run dev)
```

Buka <http://localhost:4721>, lalu klik **Hubungkan** dan pilih **Anvil #0 · deployer**. Hentikan server dengan `Ctrl+C`; terminal kembali ke folder `erc721/`. Kalau Anvil dijalankan ulang, hentikan server dengan `Ctrl+C` lalu ulangi kedua perintah di atas.

## Yang ada di UI

| Tile | Fungsi contract |
| --- | --- |
| Koleksi | `nextTokenId`, `balanceOf` |
| Mint (khusus owner) | `safeMint(to, uri)`, khusus owner. Pilih metadata contoh (**Peserta**, **Mentor**, **Juara**) atau **URI sendiri** (`ipfs://…`), lalu klik **Mint #N** |
| Kirim NFT | `safeTransferFrom(from, to, id)` |
| Galeri | `ownerOf` dan `tokenURI` setiap token, lalu metadata dan gambarnya. Filter **Semua** / **Milik kamu** |
| Izin NFT (approve) | **Satu NFT (approve)**: `approve(to, id)` dan `getApproved`. **Semua NFT (operator)**: `setApprovalForAll(operator, bool)` dan `isApprovedForAll`. Tombol **Pindahkan sebagai operator** memanggil `transferFrom` sebagai pihak yang diberi izin |
| Riwayat event | Log `Transfer`, `Approval`, `ApprovalForAll` |

Contract ini tidak memakai `ERC721Enumerable`, jadi UI membaca token satu per satu dari ID 0 sampai `nextTokenId - 1`.

## Deploy ke Sepolia

Metadata di `web/public/` hanya bisa dibuka dari komputermu. Supaya gambar tampil untuk orang lain, unggah gambar `web/public/nft/*.svg` ke IPFS dan catat CID-nya. Sebelum mengunggah JSON, ganti `image` (misalnya `/nft/1.svg`) menjadi `ipfs://CID_GAMBAR/1.svg`, seperti contoh di [`metadata/1.json`](metadata/1.json). Setelah itu unggah JSON-nya dan mint dengan URI `ipfs://CID/…`. Metadata contoh di UI beralamat `localhost`, jadi di Sepolia pilih **URI sendiri** lalu isi kolom **URI metadata** saat mint.

Dari folder `erc721/` (kalau terminalmu masih di `erc721/web`, jalankan `cd ..` dulu), salin `.env.example` menjadi `.env`, lalu isi `ETHERSCAN_API_KEY`:

```bash
cp .env.example .env
```

Deploy dan verifikasi (password keystore akan diminta):

```bash
forge script script/DeployNFT.s.sol --rpc-url sepolia --account deployer \
  --skip-simulation --broadcast --verify --verifier etherscan
```

Hubungkan UI ke contract di Sepolia. Jalankan dari folder `erc721/`; tanda kurung membuat terminal tetap di `erc721/` setelah server dihentikan:

```bash
(cd web && npm install && npm run use:sepolia && npm run dev)
```

Kalau sebelumnya kamu menambahkan baris `VITE_RPC_URL` ke `web/.env.local`, baris itu tetap dipertahankan oleh `use:sepolia` maupun `use:local`. Hapus barisnya sebelum kembali ke Anvil.

Klik **Hubungkan → Wallet browser (MetaMask, dll.)**. Kalau muncul tombol **Ganti jaringan ke Sepolia**, klik lalu setujui di MetaMask.

Kalau verifikasi gagal, contract tidak perlu di-deploy ulang. Perintah ini meminta password keystore lagi untuk `$(cast wallet address --account deployer)`; kalau prompt macet, ganti seluruh `$(...)` itu dengan alamat deployer-mu:

```bash
forge verify-contract ALAMAT_CONTRACT src/WorkshopNFT.sol:WorkshopNFT \
  --chain sepolia --verifier etherscan --watch \
  --constructor-args $(cast abi-encode "constructor(address)" $(cast wallet address --account deployer))
```

Penjelasan lengkap: [README utama, Langkah 6](../README.md#langkah-6-deploy-dan-verifikasi-di-sepolia).
