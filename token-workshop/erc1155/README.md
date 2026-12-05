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
forge test          # 6 test
```

## Jalankan lokal dengan UI

```bash
# terminal 1
anvil

# terminal 2, dari folder erc1155/
forge script script/DeployItems.s.sol --rpc-url localhost --broadcast \
  --unlocked --sender 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266
cd web
npm install
npm run use:local
npm run dev         # http://localhost:4155
```

Tanpa `ITEMS_URI`, script memakai `http://localhost:4155/metadata/{id}.json`, yaitu metadata contoh yang disajikan `npm run dev`.

## Yang ada di UI

| Tile | Fungsi contract |
| --- | --- |
| Item di contract ini | `uri(id)` dengan `{id}` diganti hex 64 digit, `balanceOfBatch` |
| Peran | `hasRole`, `grantRole` dan `revokeRole` untuk `MINTER_ROLE` (khusus admin) |
| Mint satu jenis | `mint(to, id, amount)`, khusus `MINTER_ROLE` |
| Mint batch | `mintBatch(to, ids, amounts)` |
| Kirim item | `safeTransferFrom(from, to, id, amount, data)` |
| Riwayat event | Log `TransferSingle`, `TransferBatch`, `RoleGranted`, `RoleRevoked` |

## Deploy ke Sepolia

Unggah metadata ke IPFS dengan nama file hex 64 digit (lihat `web/public/metadata/`), lalu:

```bash
cp .env.example .env    # isi ETHERSCAN_API_KEY
ITEMS_URI="ipfs://CID/{id}.json" forge script script/DeployItems.s.sol --rpc-url sepolia \
  --account deployer --skip-simulation --broadcast --verify --verifier etherscan
cd web && npm run use:sepolia && npm run dev
```

Penjelasan lengkap: [README utama, Langkah 6](../README.md#langkah-6-deploy-dan-verifikasi-di-sepolia).
