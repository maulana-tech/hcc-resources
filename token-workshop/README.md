# Token Workshop: Smart Contract Development & Standar Token

Repo pendamping workshop hands-on 180 menit. Slide menjelaskan **kenapa**, README ini menjelaskan **bagaimana**, langkah demi langkah.

Repo dibagi menjadi tiga folder, satu untuk setiap standar token. Setiap folder berisi contract, test, script deploy, dan **antarmuka web** untuk mencoba contract-nya langsung dari browser.

| Folder | Standar | Contract | Konsep keamanan | UI lokal |
| --- | --- | --- | --- | --- |
| [`erc20/`](erc20/) | ERC-20, fungible | `WorkshopToken` | `Ownable`, approve/allowance, reentrancy (`SafeVault`) | <http://localhost:4020> |
| [`erc721/`](erc721/) | ERC-721, NFT unik | `WorkshopNFT` | `Ownable`, `approve` dan `setApprovalForAll` | <http://localhost:4721> |
| [`erc1155/`](erc1155/) | ERC-1155, multi-token | `WorkshopItems` | `AccessControl` dengan `MINTER_ROLE` | <http://localhost:4155> |

Di akhir workshop kamu akan:

1. Memahami dan menulis token **ERC-20**, **ERC-721**, dan **ERC-1155** dengan OpenZeppelin.
2. Mengetesnya otomatis dengan Foundry (unit test, fuzz test, invariant test).
3. Memahami reentrancy, access control, izin token, dan keamanan Web3.
4. Men-deploy contract terverifikasi ke testnet **Sepolia**, lalu memakainya lewat UI.

> ⚠️ Kode di repo ini untuk belajar dan **belum diaudit**. Jangan dipakai untuk dana asli.

---

## Daftar isi

- [Peta langkah dan slide](#peta-langkah-dan-slide)
- [Isi repo](#isi-repo)
- [Langkah 0: Persiapan di rumah](#langkah-0-persiapan-di-rumah)
- [Langkah 1: Clone dan compile](#langkah-1-clone-dan-compile)
- [Langkah 2: Memahami contract](#langkah-2-memahami-contract)
- [Langkah 3: Unit test otomatis](#langkah-3-unit-test-otomatis)
- [Langkah 4: Keamanan smart contract](#langkah-4-keamanan-smart-contract)
- [Langkah 5: Web3 security](#langkah-5-web3-security)
- [Langkah 6: Deploy dan verifikasi di Sepolia](#langkah-6-deploy-dan-verifikasi-di-sepolia)
- [Langkah 7: Coba lewat UI (lokal dengan Anvil)](#langkah-7-coba-lewat-ui-lokal-dengan-anvil)
- [Kalau error](#kalau-error)
- [Latihan lanjutan](#latihan-lanjutan)
- [Referensi](#referensi)

---

## Peta langkah dan slide

| Menit | Sesi di slide | Langkah di README |
| --- | --- | --- |
| 0–10 | Pembukaan dan cek setup | [Langkah 0](#langkah-0-persiapan-di-rumah), [Langkah 1](#langkah-1-clone-dan-compile) |
| 10–40 | Standar token dan tooling | [Langkah 2](#langkah-2-memahami-contract) |
| 40–65 | OpenZeppelin · Praktik 1: token dan NFT | [Langkah 2](#langkah-2-memahami-contract), [Langkah 7](#langkah-7-coba-lewat-ui-lokal-dengan-anvil) |
| 70–95 | Testing · Praktik 2: unit test | [Langkah 3](#langkah-3-unit-test-otomatis) |
| 95–150 | Keamanan: reentrancy dan access control | [Langkah 4](#langkah-4-keamanan-smart-contract), [Langkah 5](#langkah-5-web3-security) |
| 150–175 | Deploy (bahan lanjutan) | [Langkah 6](#langkah-6-deploy-dan-verifikasi-di-sepolia) |

---

## Isi repo

```text
token-workshop/
├── lib/                          # library bersama (git submodule)
│   ├── forge-std/
│   └── openzeppelin-contracts/   # v5.7.0
├── erc20/
│   ├── src/WorkshopToken.sol     # ERC-20 dengan batas suplai (Ownable)
│   ├── src/security/SafeVault.sol# vault ETH yang aman dari reentrancy
│   ├── test/                     # token, allowance, reentrancy, invariant
│   ├── script/DeployToken.s.sol
│   └── web/                      # UI: saldo, kirim, approve, transferFrom, mint
├── erc721/
│   ├── src/WorkshopNFT.sol       # ERC-721 dengan metadata per token
│   ├── test/WorkshopNFT.t.sol
│   ├── script/DeployNFT.s.sol
│   ├── metadata/1.json           # contoh metadata untuk IPFS
│   └── web/                      # UI: galeri, mint, kirim, approve
└── erc1155/
    ├── src/WorkshopItems.sol     # ERC-1155 dengan peran (AccessControl)
    ├── test/WorkshopItems.t.sol
    ├── script/DeployItems.s.sol
    └── web/                      # UI: item, peran, mint, mint batch, kirim
```

Setiap folder token adalah project Foundry sendiri (`foundry.toml` masing-masing) yang memakai `lib/` bersama. Semua perintah `forge` dijalankan **dari dalam folder token**, misalnya `cd erc20`.

Versi yang dipakai: **Solidity 0.8.28**, **OpenZeppelin Contracts v5.7.0**, EVM `cancun`. UI memakai Vite, React, TypeScript, Tailwind CSS v4, dan [viem](https://viem.sh). Desainnya diadaptasi dari dashboard [Zua](https://github.com/maulana-tech/zua).

---

## Langkah 0: Persiapan di rumah

Selesaikan sebelum hari-H, karena unduhan dan faucet bisa memakan waktu.

### 0.1 Git, editor, dan Node.js

- [Git](https://git-scm.com/downloads) dan editor kode, misalnya VS Code. Pengguna Windows memakai **Git Bash** (ikut terpasang bersama Git) atau **WSL**.
- [Node.js](https://nodejs.org) **22 atau lebih baru** untuk menjalankan UI. Cek dengan `node --version`.

### 0.2 Foundry

```bash
curl -L https://foundry.paradigm.xyz | bash
# tutup dan buka lagi terminal, lalu:
foundryup
forge --version
```

Panduan resmi: <https://www.getfoundry.sh/introduction/installation>

### 0.3 Wallet khusus testnet

Wallet disimpan **terenkripsi** di keystore Foundry. Private key tidak pernah ditulis ke file atau terminal.

```bash
mkdir -p ~/.foundry/keystores
cast wallet new ~/.foundry/keystores deployer   # buat password, ingat baik-baik
cast wallet address --account deployer          # tampilkan alamat wallet
```

> **Aturan aman:** wallet ini hanya untuk testnet. Jangan pernah memasukkan private key wallet berisi dana asli ke terminal, file, atau chat.

Untuk memakai UI di Sepolia, pasang juga wallet browser seperti [MetaMask](https://metamask.io). Di Anvil (lokal), UI menyediakan akun dev bawaan, jadi MetaMask tidak wajib.

### 0.4 Sepolia ETH

Isi wallet `deployer` dengan sekitar **0,05 Sepolia ETH** (perkiraan, tergantung harga gas). Syarat faucet bisa berubah ([rangkuman per Oktober 2026](https://eco.com/support/en/articles/17593744-best-sepolia-faucets-2026-where-to-get-free-sepolia-eth)):

| Faucet | Syarat singkat |
| --- | --- |
| [QuickNode](https://faucet.quicknode.com/ethereum/sepolia) | Wallet baru bisa, sekali per 12 jam |
| [Google Cloud](https://cloud.google.com/application/web3/faucet/ethereum/sepolia) | Akun Google, kadang diminta saldo mainnet |
| [PoW Faucet](https://sepolia-faucet.pk910.de/) | Menambang di browser, tanpa akun |

### 0.5 API key Etherscan

Buat API key di <https://etherscan.io/apidashboard>. Dipakai untuk verifikasi contract di Langkah 6.

### 0.6 Slither (untuk Langkah 5)

Butuh Python 3.10 ke atas.

```bash
python3 -m pip install slither-analyzer   # atau: uv tool install slither-analyzer
slither --version
```

### ✅ Checklist Langkah 0

- [ ] `forge --version` dan `node --version` (22+) menampilkan versi
- [ ] `cast wallet address --account deployer` menampilkan alamat
- [ ] Saldo Sepolia ETH sekitar 0,05
- [ ] Punya API key Etherscan
- [ ] `slither --version` menampilkan versi

---

## Langkah 1: Clone dan compile

**Tujuan:** `forge build` berhasil di ketiga folder.

### 1.1 Clone repo beserta library

Workshop ini ada di folder `token-workshop/` dalam repo [`maulana-tech/hcc-resources`](https://github.com/maulana-tech/hcc-resources).

```bash
git clone --recurse-submodules https://github.com/maulana-tech/hcc-resources.git
cd hcc-resources/token-workshop
```

Kalau sudah terlanjur clone tanpa `--recurse-submodules`, atau folder `lib/` kosong:

```bash
git submodule update --init --recursive
```

### 1.2 Pahami `foundry.toml`

Setiap folder token punya `foundry.toml` sendiri dengan isi yang hampir sama:

| Bagian | Fungsinya |
| --- | --- |
| `libs = ["../lib"]` | Library diambil dari folder `lib/` bersama, satu tingkat di atas |
| `remappings` | Membuat `import "@openzeppelin/contracts/..."` menunjuk ke `../lib/openzeppelin-contracts` |
| `solc_version`, `evm_version` | Versi compiler dan EVM yang dipakai |
| `[invariant]` (hanya `erc20/`) | Pengaturan invariant test (Langkah 5) |
| `[rpc_endpoints]` | `localhost` untuk Anvil, `sepolia` dibaca dari `.env` |
| `[etherscan]` | Membaca `ETHERSCAN_API_KEY` dari `.env` (Langkah 6) |

### 1.3 Compile

```bash
cd erc20   && forge build && cd ..
cd erc721  && forge build && cd ..
cd erc1155 && forge build && cd ..
```

Hasil yang diharapkan di setiap folder: `Compiler run successful!`

> Kalau muncul `Source "@openzeppelin/..." not found`, berarti `lib/` belum terisi. Ulangi 1.1.

---

## Langkah 2: Memahami contract

**Tujuan:** tahu fungsi setiap bagian contract dan perbedaan ketiga standar.

| | ERC-20 | ERC-721 | ERC-1155 |
| --- | --- | --- | --- |
| Isi | Satu jenis token, semua setara | Banyak token, tiap ID unik | Banyak jenis token dalam satu contract |
| Saldo | `balanceOf(akun)` | `ownerOf(id)`, `balanceOf(akun)` | `balanceOf(akun, id)` |
| Bisa dipecah? | Ya (18 desimal) | Tidak | Tergantung ID |
| Contoh | Mata uang, poin | Sertifikat, karya seni | Tiket dan badge game |

### 2.1 Token ERC-20: [`erc20/src/WorkshopToken.sol`](erc20/src/WorkshopToken.sol)

```solidity
contract WorkshopToken is ERC20, Ownable {
    uint256 public constant MAX_SUPPLY = 1_000_000 ether;
    ...
    constructor(address initialOwner) ERC20("Workshop Token", "WST") Ownable(initialOwner) {
        _mint(initialOwner, 100_000 ether);
    }

    function mint(address to, uint256 amount) external onlyOwner { ... }
}
```

| Bagian | Artinya |
| --- | --- |
| `is ERC20, Ownable` | Mewarisi implementasi standar dari OpenZeppelin |
| `constructor` | Berjalan **sekali** saat deploy: memberi nama, menetapkan pemilik, mencetak suplai awal 100.000 token |
| `MAX_SUPPLY` | Batas total token yang boleh beredar (1 juta) |
| `onlyOwner` | Menolak pemanggil selain pemilik |
| `error` + `revert` | Membatalkan **seluruh** transaksi dengan alasan yang jelas |

**Soal desimal:** ERC-20 menyimpan angka bulat. Dengan 18 desimal, 1 token ditulis `1 ether` di Solidity, yaitu `1` diikuti 18 nol. UI menampilkan keduanya: angka yang mudah dibaca dan angka mentah dari `balanceOf`.

### 2.2 NFT ERC-721: [`erc721/src/WorkshopNFT.sol`](erc721/src/WorkshopNFT.sol)

| Bagian | Artinya |
| --- | --- |
| `ERC721URIStorage` | ERC-721 yang bisa menyimpan URI metadata per token |
| `nextTokenId++` | Memberi ID berurutan: 0, 1, 2, … |
| `_safeMint` | Mencetak NFT dan memastikan penerima (kalau contract) bisa menerima NFT |
| `_setTokenURI` | Menyimpan alamat file metadata |

### 2.3 Metadata NFT

Gambar NFT biasanya **tidak** disimpan di blockchain. Contract hanya menyimpan URI ke file JSON, misalnya di IPFS. Contohnya ada di [`erc721/metadata/1.json`](erc721/metadata/1.json):

```json
{
  "name": "Sertifikat Workshop #1",
  "description": "Contoh metadata NFT.",
  "image": "ipfs://GANTI_DENGAN_CID_GAMBAR",
  "attributes": [{ "trait_type": "Peran", "value": "Peserta" }]
}
```

Alurnya: `tokenURI(0)` → `ipfs://CID/1.json` → JSON → `image` → gambar. Untuk demo lokal, UI sudah menyediakan tiga metadata dan gambar sertifikat di `erc721/web/public/`.

### 2.4 Multi-token ERC-1155: [`erc1155/src/WorkshopItems.sol`](erc1155/src/WorkshopItems.sol)

| Bagian | Artinya |
| --- | --- |
| `TICKET = 1`, `BADGE = 2` | Dua jenis item di satu contract. Tiket dicetak banyak, badge langka |
| `AccessControl`, `MINTER_ROLE` | Hak mencetak diberikan per peran, bukan ke satu owner |
| `mintBatch` | Mencetak beberapa jenis sekaligus dalam satu transaksi |
| `uri` dengan `{id}` | Satu template URI untuk semua item. `{id}` diganti ID dalam hex 64 digit |
| `supportsInterface` | Wajib di-override karena `ERC1155` dan `AccessControl` sama-sama punya |

### 2.5 Tantangan

Ganti nama dan simbol token dengan milikmu di `erc20/src/WorkshopToken.sol`, lalu:

```bash
cd erc20
forge build
```

> Kalau nama **contract** ikut diganti, sesuaikan juga di `test/`, `script/`, dan `web/workshop.config.json`.

### ✅ Checklist Langkah 2

- [ ] Paham peran `constructor`, `onlyOwner`, dan `revert`
- [ ] Bisa menjelaskan beda ERC-20, ERC-721, dan ERC-1155
- [ ] Nama dan simbol token sudah diganti, `forge build` tetap berhasil

---

## Langkah 3: Unit test otomatis

**Tujuan:** semua test berstatus `[PASS]`.

Test Foundry ditulis dalam Solidity dan berjalan di mesin lokal tanpa gas sungguhan.

### 3.1 Jalankan test

```bash
cd erc20
forge test --match-contract WorkshopTokenTest
```

Hasil yang diharapkan, enam test lulus:

```text
[PASS] test_InitialSupplyGoesToOwner()
[PASS] test_Transfer()
[PASS] test_OwnerCanMint()
[PASS] test_RevertWhen_NonOwnerMints()
[PASS] test_RevertWhen_MintExceedsMaxSupply()
[PASS] testFuzz_Transfer(uint256)
```

Semua test di ketiga folder (24 test):

```bash
(cd erc20 && forge test) && (cd erc721 && forge test) && (cd erc1155 && forge test)
```

### 3.2 Apa yang dites

| Test | Yang dibuktikan |
| --- | --- |
| `test_InitialSupplyGoesToOwner` | Suplai awal masuk ke owner |
| `test_Transfer` | Owner bisa mengirim 50 token ke Alice |
| `test_OwnerCanMint` | Owner bisa mint |
| `test_RevertWhen_NonOwnerMints` | Selain owner ditolak dengan `OwnableUnauthorizedAccount` |
| `test_RevertWhen_MintExceedsMaxSupply` | Mint melebihi batas gagal dengan `MaxSupplyExceeded` |
| `testFuzz_Transfer` | Foundry mencoba banyak nilai `amount` acak |

### 3.3 Cheatcode yang dipakai

| Perintah | Fungsinya |
| --- | --- |
| `setUp()` | Dijalankan ulang sebelum setiap test |
| `makeAddr("alice")` | Membuat alamat tiruan |
| `vm.prank(x)` | Panggilan berikutnya dikirim sebagai `x` |
| `vm.expectRevert(...)` | Panggilan berikutnya harus gagal dengan error itu |
| `assertEq`, `assertTrue` | Memeriksa hasil |
| `bound(n, min, max)` | Membatasi input acak pada fuzz test |

> **Jebakan `vm.prank`:** `vm.prank` hanya berlaku untuk **satu** panggilan berikutnya, termasuk panggilan baca seperti `items.TICKET()` di dalam argumen. Ambil nilai seperti itu ke variabel lebih dulu. Contohnya ada di [`erc1155/test/WorkshopItems.t.sol`](erc1155/test/WorkshopItems.t.sol).

### 3.4 Perintah berguna

```bash
forge test                              # semua test di folder ini
forge test -vvvv                        # detail jejak panggilan, berguna saat gagal
forge test --match-test test_RevertWhen # hanya test yang namanya cocok
forge coverage                          # baris mana yang sudah diuji
```

### 3.5 Latihan

[`erc721/test/WorkshopNFT.t.sol`](erc721/test/WorkshopNFT.t.sol) sudah berisi enam test. Tambahkan satu test baru yang membuktikan: **setelah `approve(bob, 0)`, Bob bisa memindahkan NFT #0 milik Alice dengan `transferFrom`.**

> **Pembanding Hardhat:** [Hardhat](https://hardhat.org) adalah alternatif populer berbasis JavaScript/TypeScript. Pilih Hardhat kalau tim dan frontend-mu sudah di ekosistem itu. Workshop ini memakai Foundry.

### ✅ Checklist Langkah 3

- [ ] Enam test `WorkshopTokenTest` berstatus `[PASS]`
- [ ] 24 test di ketiga folder lulus
- [ ] Test `approve` buatanmu di `erc721/` lulus

---

## Langkah 4: Keamanan smart contract

**Tujuan:** membuktikan dengan test bahwa serangan reentrancy gagal, dan memahami access control.

### 4.1 Reentrancy

Saat contract mengirim ETH ke contract lain, kode penerima ikut berjalan. Penerima bisa memanggil fungsi yang sama lagi sebelum eksekusi pertama selesai.

Versi **rentan** (jangan dipakai):

```solidity
function withdraw() external {
    uint256 amount = balanceOf[msg.sender];
    (bool ok,) = msg.sender.call{value: amount}(""); // kirim dulu
    require(ok);
    balanceOf[msg.sender] = 0;                        // catat belakangan
}
```

Pada panggilan kedua saldo belum nol, jadi pemeriksaan masih lolos dan dana bisa terkirim berulang.

[`erc20/src/security/SafeVault.sol`](erc20/src/security/SafeVault.sol) memperbaikinya dengan dua lapis:

1. **Checks-Effects-Interactions:** periksa syarat → ubah state (saldo jadi 0) → baru panggil pihak luar.
2. **`nonReentrant`:** kunci yang menolak panggilan masuk ulang. OpenZeppelin menandai versi ini akan diganti `ReentrancyGuardTransient` di v6.

> `_safeMint` dan `safeTransferFrom` pada ERC-721 dan ERC-1155 juga memanggil contract penerima (`onERC721Received`, `onERC1155Received`). Perlakukan keduanya sebagai panggilan ke luar.

### 4.2 Buktikan dengan test

[`erc20/test/SafeVault.t.sol`](erc20/test/SafeVault.t.sol) berisi `ReenteringReceiver`, contract tiruan yang mencoba memanggil `withdraw()` lagi saat menerima ETH.

```bash
cd erc20
forge test --match-contract SafeVaultTest -vv
```

| Assertion | Artinya |
| --- | --- |
| `receiver.tried() == true` | Serangan benar-benar dicoba |
| `secondCallSucceeded() == false` | Panggilan kedua gagal |
| error `ReentrancyGuardReentrantCall()` | Ditolak oleh `nonReentrant` |
| `receiver.balance == 1 ether` | Penyerang hanya dapat uangnya sendiri |
| `vault.balance == 5 ether` | Deposit Alice tetap utuh |

### 4.3 Access control

Tanpa `onlyOwner`, fungsi `mint` bisa dipanggil siapa saja. Pilih model sesuai kebutuhan:

| Model | Cocok untuk | Contoh di repo |
| --- | --- | --- |
| `Ownable` | Satu admin | `erc20/` dan `erc721/`: `function mint(...) external onlyOwner` |
| `AccessControl` | Beberapa peran terpisah | `erc1155/`: `function mint(...) external onlyRole(MINTER_ROLE)` |

```bash
cd erc1155
forge test --match-contract WorkshopItemsTest
```

Test ini membuktikan admin bisa `mintBatch`, orang tanpa `MINTER_ROLE` ditolak, peran bisa diberikan dengan `grantRole`, dan dicabut lagi dengan `revokeRole`. Di UI ERC-1155, alur yang sama bisa dicoba dengan berganti akun.

### 4.4 Checklist sebelum deploy

- [ ] Setiap fungsi yang mengubah state punya aturan siapa yang boleh memanggil.
- [ ] State diubah sebelum panggilan ke luar.
- [ ] Tidak memakai `tx.origin` untuk otorisasi.
- [ ] Ada test untuk kasus gagal, bukan hanya kasus berhasil.
- [ ] Tidak ada rahasia di kode. Data `private` tetap bisa dibaca dari blockchain.

---

## Langkah 5: Web3 security

**Tujuan:** menjalankan invariant test, analisis statis, dan memahami izin token.

Contract yang aman belum cukup, karena dana juga bisa hilang lewat wallet, kunci, dan cara operasional. Chainalysis mencatat [lebih dari US$3,4 miliar dicuri pada Januari sampai awal Desember 2025](https://www.chainalysis.com/blog/crypto-hacking-stolen-funds-2026/).

### 5.1 Invariant test

Unit test memeriksa skenario yang kamu pikirkan. [Invariant test](https://www.getfoundry.sh/guides/invariant-testing) menjalankan urutan transaksi acak, lalu memastikan satu aturan tetap benar: **saldo vault sama dengan total yang ia catat**.

```bash
cd erc20
forge test --match-contract SafeVaultInvariantTest
```

Hasil yang diharapkan: `[PASS]` dengan 3.200 panggilan acak (64 putaran × 50 langkah) dan 0 revert.

Cara kerjanya di [`erc20/test/SafeVaultInvariant.t.sol`](erc20/test/SafeVaultInvariant.t.sol):

- `VaultHandler` membatasi aksi acak (deposit dan withdraw) agar masuk akal, dan mencatat `ghostBalance`, yaitu berapa ETH yang **seharusnya** ada di vault.
- `invariant_VaultHoldsExactlyWhatItOwes` memeriksa saldo vault sama dengan `ghostBalance` dan sama dengan jumlah saldo semua user.

### 5.2 Analisis statis dengan Slither

```bash
cd erc20
forge build
slither . --filter-paths "lib|test|script"
```

Akan muncul temuan `low-level-calls` di `SafeVault.withdraw()`. Temuan belum tentu bug, jadi nilai satu per satu:

- Apakah hasil panggilan diperiksa? **Ya**, `if (!ok) revert TransferFailed();`.
- Apakah state diubah sebelum panggilan? **Ya**, saldo dinolkan lebih dulu.
- Keputusan: **diterima**, dan alasannya dicatat.

> Slither yang bersih tidak berarti contract aman. Kesalahan logika bisnis tetap perlu test dan review manusia.

### 5.3 Izin token (approval)

[`erc20/test/Allowance.t.sol`](erc20/test/Allowance.t.sol) membuktikan cara kerja `approve`, `allowance`, dan cabut izin, termasuk kenapa izin "unlimited" berbahaya.

```bash
cd erc20
forge test --match-contract AllowanceTest -vv
```

Di UI ERC-20, tile **Beri izin** dan **Pakai izin** memperagakan alur yang sama dengan dua akun. Di UI ERC-721, tile **Izin NFT** memperagakan `setApprovalForAll`, izin yang paling sering disalahgunakan phishing NFT.

### 5.4 Aman memakai wallet

- **Seed phrase dan private key** tidak pernah diketik di situs atau dikirim lewat chat. Siapa pun yang memintanya patut dianggap penipu.
- **Approval** membolehkan pihak lain memindahkan tokenmu sampai jumlah tertentu. Beri secukupnya dan cabut setelah selesai, misalnya lewat [revoke.cash](https://revoke.cash/). Untuk NFT, waspadai `setApprovalForAll`.
- **Tanda tangan tanpa gas** (misalnya `permit`) juga bisa memberi izin. Periksa penerima izin dan jumlahnya.
- **Delegasi [EIP-7702](https://eips.ethereum.org/EIPS/eip-7702)** membuat alamat wallet menjalankan kode contract. Phishing jenis ini bisa menguras seluruh aset, jadi tolak permintaan yang tidak kamu pahami.
- **[Address poisoning](https://arxiv.org/html/2501.16681v3):** penipu mengirim transaksi dari alamat yang awal dan akhirnya mirip. Jangan menyalin alamat dari riwayat. Cocokkan seluruhnya.

### 5.5 OWASP Smart Contract Top 10 (2026)

Pakai [OWASP Smart Contract Top 10](https://scs.owasp.org/sctop10/) sebagai daftar periksa:

| Kode | Risiko | Pertanyaan atau pertahanan |
| --- | --- | --- |
| SC01 | Access control | Siapa boleh memanggil? Uji kasus ditolak |
| SC02 | Business logic | Aturan apa yang harus selalu benar? |
| SC03 | Price oracle manipulation | Jangan percaya harga sesaat dari satu pool |
| SC04 | Flash loan attacks | Anggap pemanggil bisa bermodal sangat besar |
| SC05 | Input validation | Periksa alamat nol dan batas nilai |
| SC06 | Unchecked external calls | Periksa hasil panggilan, pakai `SafeERC20` |
| SC07 | Arithmetic errors | Kalikan sebelum membagi, uji pembulatan |
| SC08 | Reentrancy | Checks-Effects-Interactions, `nonReentrant` |
| SC09 | Integer overflow | Solidity 0.8 memeriksa otomatis. Hati-hati pada `unchecked` dan casting |
| SC10 | Proxy dan upgradeability | Kunci initializer, batasi hak upgrade |

### 5.6 Sebelum membawa ke mainnet

- [ ] Hak admin dipegang multisig, misalnya [Safe](https://safe.global).
- [ ] Pemindahan kepemilikan dua langkah dengan `Ownable2Step`.
- [ ] Ada rencana darurat, misalnya `Pausable`, dan jelas siapa yang menjalankannya.
- [ ] Kunci deploy terpisah dari wallet pribadi dan tidak tersimpan di repo.
- [ ] Kode direview pihak lain atau diaudit.
- [ ] Event penting dipantau dan ada kontak untuk laporan celah.

Latihan legal di lingkungan yang memang disediakan: [Ethernaut](https://ethereum.org/developers/tools/the-ethernaut/) dan [Damn Vulnerable DeFi](https://www.damnvulnerabledefi.xyz). **Jangan menguji contract milik orang lain tanpa izin.**

---

## Langkah 6: Deploy dan verifikasi di Sepolia

**Tujuan:** contract-mu tampil di [Sepolia Etherscan](https://sepolia.etherscan.io) dengan source code terverifikasi, lalu bisa dipakai lewat UI.

Contoh di bawah memakai `erc20/`. Untuk folder lain, ganti nama script dan contract-nya (lihat README tiap folder).

### 6.1 Siapkan `.env`

```bash
cd erc20
cp .env.example .env
```

Lalu isi `ETHERSCAN_API_KEY` di `.env`. File ini sudah masuk `.gitignore`. Setiap folder token butuh `.env` sendiri.

```bash
SEPOLIA_RPC_URL=https://ethereum-sepolia-rpc.publicnode.com
ETHERSCAN_API_KEY=isi_api_key_kamu
```

### 6.2 Cek saldo deployer

```bash
cast balance $(cast wallet address --account deployer) --rpc-url sepolia --ether
```

### 6.3 Deploy dan verifikasi

`vm.readCallers()` di script deploy mengambil alamat wallet dari `--account`, jadi pemilik contract adalah wallet `deployer`.

```bash
forge script script/DeployToken.s.sol --rpc-url sepolia --account deployer \
  --skip-simulation --broadcast --verify --verifier etherscan
```

Masukkan password keystore saat diminta.

**Kenapa `--skip-simulation`:** upgrade Glamsterdam [aktif di Sepolia sejak 6 Oktober 2026](https://blog.ethereum.org/en/2026/10/16/glamsterdam-hoodi-announcement) dan menaikkan biaya gas deploy. Simulasi lokal yang memakai aturan lama bisa memberi batas gas terlalu kecil. Opsi ini membuat estimasi dihitung oleh node Sepolia.

Catat alamat contract dari output (`WorkshopToken: 0x...`), lalu buka di Etherscan. Tab **Contract** yang bertanda centang berarti terverifikasi.

| Folder | Script | Catatan |
| --- | --- | --- |
| `erc20/` | `script/DeployToken.s.sol` | |
| `erc721/` | `script/DeployNFT.s.sol` | Unggah metadata ke IPFS dulu kalau ingin gambar tampil untuk orang lain |
| `erc1155/` | `script/DeployItems.s.sol` | Atur `ITEMS_URI=ipfs://CID/{id}.json` sebelum deploy |

### 6.4 Kalau verifikasi gagal

Deploy sudah berhasil, jadi tidak perlu deploy ulang:

```bash
forge verify-contract ALAMAT_CONTRACT src/WorkshopToken.sol:WorkshopToken \
  --chain sepolia --verifier etherscan --watch \
  --constructor-args $(cast abi-encode "constructor(address)" $(cast wallet address --account deployer))
```

### 6.5 Hubungkan UI ke Sepolia

```bash
cd web
npm install
npm run use:sepolia   # baca ../broadcast lalu tulis web/.env.local
npm run dev
```

Buka UI, klik **Hubungkan → Wallet browser**, lalu setujui pergantian jaringan ke Sepolia di MetaMask. Pastikan akun MetaMask yang dipakai adalah wallet yang sama dengan `deployer` kalau ingin memakai fungsi khusus owner.

### 6.6 Atau lewat terminal dengan `cast`

```bash
# baca data (gratis)
cast call ALAMAT_TOKEN "name()(string)" --rpc-url sepolia

# kirim 5 token ke teman (butuh gas)
cast send ALAMAT_TOKEN "transfer(address,uint256)" ALAMAT_TEMAN 5ether \
  --rpc-url sepolia --account deployer

# beri izin 10 token, cek, lalu cabut
cast send ALAMAT_TOKEN "approve(address,uint256)" ALAMAT_SPENDER 10ether --rpc-url sepolia --account deployer
cast call ALAMAT_TOKEN "allowance(address,address)(uint256)" ALAMAT_KAMU ALAMAT_SPENDER --rpc-url sepolia
cast send ALAMAT_TOKEN "approve(address,uint256)" ALAMAT_SPENDER 0 --rpc-url sepolia --account deployer

# cek delegasi 7702: "0x" berarti tidak ada, awalan 0xef0100 berarti ada
cast code ALAMAT_KAMU --rpc-url sepolia
```

### ✅ Checklist Langkah 6

- [ ] `WorkshopToken` terverifikasi di Sepolia Etherscan
- [ ] UI terhubung ke Sepolia dan saldo deployer tampil
- [ ] Berhasil mengirim token ke teman

---

## Langkah 7: Coba lewat UI (lokal dengan Anvil)

**Tujuan:** ketiga contract berjalan di blockchain lokal dan bisa dipakai dari browser, tanpa faucet dan tanpa MetaMask. Ini juga Plan B kalau Sepolia bermasalah saat workshop.

### 7.1 Jalankan Anvil

Di terminal pertama, biarkan tetap berjalan:

```bash
anvil
```

Anvil membuat 10 akun berisi 10.000 ETH palsu. Kuncinya publik dan **hanya** untuk blockchain lokal.

### 7.2 Deploy ketiga contract

Di terminal kedua, dari folder `token-workshop/`:

```bash
SENDER=0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266   # akun Anvil #0

(cd erc20   && forge script script/DeployToken.s.sol --rpc-url localhost --broadcast --unlocked --sender $SENDER)
(cd erc721  && forge script script/DeployNFT.s.sol   --rpc-url localhost --broadcast --unlocked --sender $SENDER)
(cd erc1155 && forge script script/DeployItems.s.sol --rpc-url localhost --broadcast --unlocked --sender $SENDER)
```

`--unlocked --sender` meminta Anvil menandatangani transaksi atas nama akun #0, jadi tidak ada private key yang perlu diketik.

### 7.3 Jalankan UI

Untuk setiap folder token (bisa di terminal terpisah):

```bash
cd erc20/web        # atau erc721/web, erc1155/web
npm install
npm run use:local   # tulis alamat contract ke web/.env.local
npm run dev
```

| Folder | Alamat |
| --- | --- |
| `erc20/web` | <http://localhost:4020> |
| `erc721/web` | <http://localhost:4721> |
| `erc1155/web` | <http://localhost:4155> |

Rail kiri di setiap UI menautkan ke dua UI lainnya.

### 7.4 Hubungkan akun

Klik **Hubungkan**, lalu pilih:

- **Anvil #0 · deployer**: owner dan admin ketiga contract.
- **Anvil #1** atau **#2**: akun biasa, untuk membuktikan access control menolak mereka.

Mau pakai MetaMask di Anvil? Pilih **Wallet browser**, lalu klik **Ganti jaringan** supaya jaringan Anvil (chain 31337) ditambahkan. Isi saldo akunmu dulu:

```bash
cast rpc anvil_setBalance ALAMAT_METAMASK 0xDE0B6B3A7640000 --rpc-url http://127.0.0.1:8545   # 1 ETH
```

### 7.5 Yang bisa dicoba

Setiap UI punya tile **Latihan: coba dan amati** dengan langkah dan hasil yang diharapkan. Ringkasnya:

| UI | Coba | Hasil |
| --- | --- | --- |
| ERC-20 | Mint dari Anvil #1 | Ditolak `OwnableUnauthorizedAccount` |
| ERC-20 | Approve 10, lalu `transferFrom` 4 dan 7 | 4 berhasil, 7 ditolak `ERC20InsufficientAllowance` |
| ERC-721 | Mint tiga sertifikat, kirim satu | Galeri menampilkan gambar dan pemilik baru |
| ERC-721 | `transferFrom` NFT orang lain | Ditolak `ERC721InsufficientApproval` |
| ERC-1155 | Mint batch 10 TICKET + 1 BADGE | Satu event `TransferBatch`, dua saldo bertambah |
| ERC-1155 | Mint dari Anvil #1, grant `MINTER_ROLE`, ulangi | Ditolak, lalu berhasil setelah peran diberikan |

Setiap transaksi disimulasikan dulu. Kalau contract akan menolak, UI menampilkan nama error dan penjelasannya **sebelum** gas terpakai.

> Anvil dimulai dari nol setiap kali dijalankan ulang. Kalau UI menampilkan "Tidak ada contract di alamat ini", ulangi 7.2 dan `npm run use:local`, lalu jalankan ulang `npm run dev`.

---

## Kalau error

| Gejala | Yang dicoba |
| --- | --- |
| `forge: command not found` | Buka ulang terminal, jalankan `foundryup` |
| `Source "@openzeppelin/..." not found` | Isi `lib/` (Langkah 1.1). Pastikan perintah dijalankan dari dalam folder token |
| `SEPOLIA_RPC_URL` tidak ditemukan | Pastikan `.env` ada di folder token yang sedang dipakai |
| `insufficient funds` | Cek saldo, ambil lagi dari faucet |
| `out of gas` atau gas terlalu kecil | Pastikan ada `--skip-simulation`. Tambahkan `--gas-estimate-multiplier 200` |
| RPC timeout atau ditolak | Ganti ke `https://sepolia.drpc.org` |
| Verifikasi gagal | Tunggu sebentar lalu `forge verify-contract`. Alternatif: `--verifier sourcify` |
| `OwnableUnauthorizedAccount` | Kamu memanggil dengan wallet yang bukan pemilik |
| UI: "Alamat contract belum diatur" | Jalankan `npm run use:local` atau `use:sepolia`, lalu jalankan ulang `npm run dev` |
| UI: "Tidak ada contract di …" | Anvil dijalankan ulang. Deploy lagi (Langkah 7.2) |
| UI: `Port 4020 is already in use` | Hentikan `npm run dev` lain di folder yang sama |
| MetaMask: nonce terlalu tinggi setelah Anvil di-restart | MetaMask → Settings → Advanced → Clear activity tab data |

Untuk Slither: kalau `pip` menolak memasang, pakai `uv tool install slither-analyzer`. Kalau analisis gagal, pastikan `forge build` berhasil lebih dulu.

---

## Latihan lanjutan

- [ ] Tambahkan `ERC20Burnable` ke token, tulis test-nya, lalu tambahkan tile **Burn** di `erc20/web/src/App.tsx`.
- [ ] Unggah gambar dan metadata ke IPFS, lalu mint NFT dengan URI asli lewat kolom "URI sendiri" di UI ERC-721.
- [ ] Tambahkan jenis item ketiga (misalnya `POTION = 3`) di `WorkshopItems`, beserta metadata-nya di `erc1155/web/public/metadata/`.
- [ ] Ganti `Ownable` di `WorkshopToken` dengan `Ownable2Step`, lalu tulis test pemindahan kepemilikan dua langkah.

---

## Referensi

- [Dokumentasi Foundry](https://www.getfoundry.sh/introduction/getting-started)
- [OpenZeppelin Contracts](https://github.com/OpenZeppelin/openzeppelin-contracts)
- Standar [ERC-20](https://eips.ethereum.org/EIPS/eip-20), [ERC-721](https://eips.ethereum.org/EIPS/eip-721), [ERC-1155](https://eips.ethereum.org/EIPS/eip-1155)
- [viem](https://viem.sh): library TypeScript untuk membaca dan mengirim transaksi dari UI
- [Verifikasi dengan Foundry di Etherscan](https://docs.etherscan.io/contract-verification/verify-with-foundry.md)
- [Jaringan testnet Ethereum](https://ethereum.org/developers/docs/networks/)

Kode di repo ini untuk belajar dan belum diaudit. Jangan dipakai untuk dana asli.
