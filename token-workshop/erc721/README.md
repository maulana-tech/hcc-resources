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
forge test          # 6 test
```

## Jalankan lokal dengan UI

```bash
# terminal 1
anvil

# terminal 2, dari folder erc721/
forge script script/DeployNFT.s.sol --rpc-url localhost --broadcast \
  --unlocked --sender 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266
cd web
npm install
npm run use:local
npm run dev         # http://localhost:4721
```

Klik **Hubungkan → Anvil #0 · deployer** (owner contract), lalu mint sertifikat pertama.

## Yang ada di UI

| Tile | Fungsi contract |
| --- | --- |
| Koleksi | `nextTokenId`, `balanceOf` |
| Mint | `safeMint(to, uri)`, khusus owner. Pilih metadata contoh atau isi URI sendiri (`ipfs://…`) |
| Kirim NFT | `safeTransferFrom(from, to, id)` |
| Galeri | `ownerOf` dan `tokenURI` setiap token, lalu metadata dan gambarnya |
| Izin NFT | `setApprovalForAll(operator, bool)`, `isApprovedForAll`, dan `transferFrom` sebagai operator |
| Riwayat event | Log `Transfer`, `Approval`, `ApprovalForAll` |

Contract ini tidak memakai `ERC721Enumerable`, jadi UI membaca token satu per satu dari ID 0 sampai `nextTokenId - 1`.

## Deploy ke Sepolia

Metadata di `web/public/` hanya bisa dibuka dari komputermu. Supaya gambar tampil untuk orang lain, unggah gambar dan JSON ke IPFS, lalu mint dengan URI `ipfs://CID/…`.

```bash
cp .env.example .env    # isi ETHERSCAN_API_KEY
forge script script/DeployNFT.s.sol --rpc-url sepolia --account deployer \
  --skip-simulation --broadcast --verify --verifier etherscan
cd web && npm run use:sepolia && npm run dev
```

Penjelasan lengkap: [README utama, Langkah 6](../README.md#langkah-6-deploy-dan-verifikasi-di-sepolia).
