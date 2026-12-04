# Token Workshop: Smart Contract Development & Standar Token

Repo pendamping workshop hands-on 180 menit. Slide menjelaskan **kenapa**, sedangkan README ini menjelaskan **bagaimana**, langkah demi langkah.

Di akhir workshop kamu akan:

1. Menulis token **ERC-20** dan NFT **ERC-721** dengan OpenZeppelin.
2. Mengetesnya otomatis dengan Foundry (unit test, fuzz test, invariant test).
3. Memahami serangan reentrancy, access control, dan keamanan Web3.
4. Men-deploy contract terverifikasi ke testnet **Sepolia**.

> ⚠️ Kode di repo ini untuk belajar dan **belum diaudit**. Jangan dipakai untuk dana asli.

---

## Daftar isi

- [Peta langkah dan slide](#peta-langkah-dan-slide)
- [Isi repo](#isi-repo)
- [Langkah 0: Persiapan di rumah](#langkah-0-persiapan-di-rumah)
- [Langkah 1: Clone dan compile](#langkah-1-clone-dan-compile)
- [Langkah 2: Memahami contract token dan NFT](#langkah-2-memahami-contract-token-dan-nft)
- [Langkah 3: Unit test otomatis](#langkah-3-unit-test-otomatis)
- [Langkah 4: Keamanan smart contract](#langkah-4-keamanan-smart-contract)
- [Langkah 5: Web3 security](#langkah-5-web3-security)
- [Langkah 6: Deploy dan verifikasi di Sepolia](#langkah-6-deploy-dan-verifikasi-di-sepolia)
- [Langkah 7: Plan B dengan Anvil](#langkah-7-plan-b-dengan-anvil)
- [Kalau error](#kalau-error)
- [Latihan lanjutan](#latihan-lanjutan)
- [Referensi](#referensi)

---

## Peta langkah dan slide

| Menit | Sesi di slide | Langkah di README |
| --- | --- | --- |
| 0–10 | Pembukaan dan cek setup | [Langkah 0](#langkah-0-persiapan-di-rumah) |
| 10–40 | Konsep dasar, standar token, OpenZeppelin | (teori, tanpa kode) |
| 40–65 | Praktik 1: menulis contract | [Langkah 1](#langkah-1-clone-dan-compile), [Langkah 2](#langkah-2-memahami-contract-token-dan-nft) |
| 70–95 | Praktik 2: unit test | [Langkah 3](#langkah-3-unit-test-otomatis) |
| 95–120 | Keamanan smart contract | [Langkah 4](#langkah-4-keamanan-smart-contract) |
| 120–150 | Web3 security | [Langkah 5](#langkah-5-web3-security) |
| 150–175 | Praktik 3: deploy dan verifikasi | [Langkah 6](#langkah-6-deploy-dan-verifikasi-di-sepolia), [Langkah 7](#langkah-7-plan-b-dengan-anvil) |

---

## Isi repo

```text
token-workshop/
├── src/
│   ├── WorkshopToken.sol        # ERC-20 dengan batas suplai (Ownable)
│   ├── WorkshopNFT.sol          # ERC-721 dengan metadata per token
│   ├── WorkshopItems.sol        # ERC-1155 dengan peran (AccessControl)
│   └── security/
│       └── SafeVault.sol        # Vault ETH yang aman dari reentrancy
├── test/
│   ├── WorkshopToken.t.sol      # 6 unit test + fuzz test
│   ├── WorkshopItems.t.sol      # test access control berbasis peran
│   ├── SafeVault.t.sol          # bukti serangan reentrancy gagal
│   ├── SafeVaultInvariant.t.sol # invariant test
│   └── Allowance.t.sol          # approve / allowance / revoke tanpa jaringan
├── script/
│   ├── DeployToken.s.sol        # deploy WorkshopToken
│   └── DeployNFT.s.sol          # deploy WorkshopNFT
├── solutions/
│   └── WorkshopNFT.t.sol        # contoh jawaban latihan Langkah 3
├── metadata/
│   └── 1.json                   # contoh metadata NFT
├── foundry.toml
└── .env.example
```

Versi yang dipakai: **Solidity 0.8.28**, **OpenZeppelin Contracts v5.7.0**, EVM `cancun`.

---

## Langkah 0: Persiapan di rumah

Selesaikan sebelum hari-H, karena unduhan dan faucet bisa memakan waktu.

### 0.1 Git dan editor

Pasang [Git](https://git-scm.com/downloads) dan editor kode, misalnya VS Code. Pengguna Windows memakai **Git Bash** (ikut terpasang bersama Git) atau **WSL**.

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

- [ ] `forge --version` menampilkan versi
- [ ] `cast wallet address --account deployer` menampilkan alamat
- [ ] Saldo Sepolia ETH sekitar 0,05
- [ ] Punya API key Etherscan
- [ ] `slither --version` menampilkan versi

---

## Langkah 1: Clone dan compile

**Tujuan:** `forge build` berhasil.

### 1.1 Clone repo beserta library

Workshop ini ada di folder `token-workshop/` dalam repo [`maulana-tech/hcc-resources`](https://github.com/maulana-tech/hcc-resources).

```bash
git clone --recurse-submodules https://github.com/maulana-tech/hcc-resources.git
cd hcc-resources/token-workshop
```

Semua perintah di README ini dijalankan dari folder `token-workshop/`.

Kalau sudah terlanjur clone tanpa `--recurse-submodules`, atau folder `lib/` kosong:

```bash
git submodule update --init --recursive
```

Kalau `lib/` masih belum berisi `forge-std` dan `openzeppelin-contracts`, pasang manual:

```bash
forge install foundry-rs/forge-std
forge install OpenZeppelin/openzeppelin-contracts@v5.7.0
```

### 1.2 Pahami `foundry.toml`

| Bagian | Fungsinya |
| --- | --- |
| `solc_version`, `evm_version` | Versi compiler dan EVM yang dipakai |
| `remappings` | Membuat `import "@openzeppelin/contracts/..."` menunjuk ke `lib/openzeppelin-contracts` |
| `[invariant]` | Pengaturan invariant test (Langkah 5) |
| `[rpc_endpoints]`, `[etherscan]` | Membaca `SEPOLIA_RPC_URL` dan `ETHERSCAN_API_KEY` dari `.env` (Langkah 6) |

### 1.3 Compile

```bash
forge build
```

Hasil yang diharapkan: `Compiler run successful!`

> Kalau muncul `Source "@openzeppelin/..." not found`, berarti `lib/` belum terisi. Ulangi 1.1.

---

## Langkah 2: Memahami contract token dan NFT

**Tujuan:** tahu fungsi setiap bagian contract, lalu mengubahnya jadi milikmu.

### 2.1 Token ERC-20: [`src/WorkshopToken.sol`](src/WorkshopToken.sol)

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

**Soal desimal:** ERC-20 menyimpan angka bulat. Dengan 18 desimal, 1 token ditulis `1 ether` di Solidity, yaitu `1` diikuti 18 nol.

### 2.2 NFT ERC-721: [`src/WorkshopNFT.sol`](src/WorkshopNFT.sol)

| Bagian | Artinya |
| --- | --- |
| `ERC721URIStorage` | ERC-721 yang bisa menyimpan URI metadata per token |
| `nextTokenId++` | Memberi ID berurutan: 0, 1, 2, … |
| `_safeMint` | Mencetak NFT dan memastikan penerima (kalau contract) bisa menerima NFT |
| `_setTokenURI` | Menyimpan alamat file metadata |

### 2.3 Metadata NFT

Gambar NFT biasanya **tidak** disimpan di blockchain. Contract hanya menyimpan URI ke file JSON, misalnya di IPFS. Contohnya ada di [`metadata/1.json`](metadata/1.json):

```json
{
  "name": "Sertifikat Workshop #1",
  "description": "Contoh metadata NFT.",
  "image": "ipfs://GANTI_DENGAN_CID_GAMBAR",
  "attributes": [{ "trait_type": "Peran", "value": "Peserta" }]
}
```

Alurnya: `tokenURI(0)` → `ipfs://CID/1.json` → JSON → `image` → gambar.

### 2.4 Tantangan

Ganti nama dan simbol token dengan milikmu di `WorkshopToken.sol`, lalu:

```bash
forge build
```

> Kalau nama **contract** ikut diganti, sesuaikan juga di `test/` dan `script/`.

### ✅ Checklist Langkah 2

- [ ] Paham peran `constructor`, `onlyOwner`, dan `revert`
- [ ] Nama dan simbol token sudah diganti
- [ ] `forge build` tetap berhasil

---

## Langkah 3: Unit test otomatis

**Tujuan:** semua test di `WorkshopToken.t.sol` berstatus `[PASS]`.

Test Foundry ditulis dalam Solidity dan berjalan di mesin lokal tanpa gas sungguhan.

### 3.1 Jalankan test

```bash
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

### 3.4 Perintah berguna

```bash
forge test                              # semua test
forge test -vvvv                        # detail jejak panggilan, berguna saat gagal
forge test --match-test test_RevertWhen # hanya test yang namanya cocok
forge coverage                          # baris mana yang sudah diuji
```

### 3.5 Latihan

Buat `test/WorkshopNFT.t.sol` yang membuktikan:

1. Pemilik bisa mint NFT, dan `ownerOf(0)` adalah penerimanya.
2. Orang lain ditolak saat mint.

Setelah mencoba sendiri, bandingkan dengan [`solutions/WorkshopNFT.t.sol`](solutions/WorkshopNFT.t.sol).

> **Pembanding Hardhat:** [Hardhat](https://hardhat.org) adalah alternatif populer berbasis JavaScript/TypeScript. Pilih Hardhat kalau tim dan frontend-mu sudah di ekosistem itu. Workshop ini memakai Foundry.

### ✅ Checklist Langkah 3

- [ ] Enam test `WorkshopTokenTest` berstatus `[PASS]`
- [ ] `test/WorkshopNFT.t.sol` buatanmu lulus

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

[`src/security/SafeVault.sol`](src/security/SafeVault.sol) memperbaikinya dengan dua lapis:

1. **Checks-Effects-Interactions:** periksa syarat → ubah state (saldo jadi 0) → baru panggil pihak luar.
2. **`nonReentrant`:** kunci yang menolak panggilan masuk ulang. OpenZeppelin menandai versi ini akan diganti `ReentrancyGuardTransient` di v6.

> `_safeMint` dan `safeTransferFrom` pada NFT juga memanggil contract penerima. Perlakukan keduanya sebagai panggilan ke luar.

### 4.2 Buktikan dengan test

[`test/SafeVault.t.sol`](test/SafeVault.t.sol) berisi `ReenteringReceiver`, contract tiruan yang mencoba memanggil `withdraw()` lagi saat menerima ETH.

```bash
forge test --match-contract SafeVaultTest -vv
```

Yang dibuktikan test:

| Assertion | Artinya |
| --- | --- |
| `receiver.tried() == true` | Serangan benar-benar dicoba |
| `secondCallSucceeded() == false` | Panggilan kedua gagal |
| error `ReentrancyGuardReentrantCall()` | Ditolak oleh `nonReentrant` |
| `receiver.balance == 1 ether` | Penyerang hanya dapat uangnya sendiri |
| `vault.balance == 5 ether` | Deposit Alice tetap utuh |

### 4.3 Access control

Tanpa `onlyOwner`, fungsi `mint` bisa dipanggil siapa saja. Pilih model sesuai kebutuhan:

| Model | Cocok untuk | Contoh |
| --- | --- | --- |
| `Ownable` | Satu admin | `function mint(...) external onlyOwner` |
| `AccessControl` | Beberapa peran terpisah | `function mint(...) external onlyRole(MINTER_ROLE)` |

Contoh `AccessControl` ada di [`src/WorkshopItems.sol`](src/WorkshopItems.sol) (ERC-1155). Jalankan test-nya:

```bash
forge test --match-contract WorkshopItemsTest
```

Test ini membuktikan admin bisa `mintBatch`, orang tanpa `MINTER_ROLE` ditolak, dan peran bisa diberikan dengan `grantRole`.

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

Pengaturannya sudah ada di `foundry.toml` (`runs = 64`, `depth = 50`, `fail_on_revert = true`).

```bash
forge test --match-contract SafeVaultInvariantTest
```

Hasil yang diharapkan: `[PASS]` dengan 3.200 panggilan acak (64 putaran × 50 langkah) dan 0 revert.

Cara kerjanya di [`test/SafeVaultInvariant.t.sol`](test/SafeVaultInvariant.t.sol):

- `VaultHandler` membatasi aksi acak (deposit dan withdraw) agar masuk akal, dan mencatat `ghostBalance`, yaitu berapa ETH yang **seharusnya** ada di vault.
- `invariant_VaultHoldsExactlyWhatItOwes` memeriksa saldo vault sama dengan `ghostBalance` dan sama dengan jumlah saldo semua user.

### 5.2 Analisis statis dengan Slither

```bash
forge build
slither . --filter-paths "lib|test|script"
```

Akan muncul temuan `low-level-calls` di `SafeVault.withdraw()`. Temuan belum tentu bug, jadi nilai satu per satu:

- Apakah hasil panggilan diperiksa? **Ya**, `if (!ok) revert TransferFailed();`.
- Apakah state diubah sebelum panggilan? **Ya**, saldo dinolkan lebih dulu.
- Keputusan: **diterima**, dan alasannya dicatat.

> Slither yang bersih tidak berarti contract aman. Kesalahan logika bisnis tetap perlu test dan review manusia.

### 5.3 Izin token (approval), tanpa jaringan

[`test/Allowance.t.sol`](test/Allowance.t.sol) membuktikan cara kerja `approve`, `allowance`, dan cabut izin, termasuk kenapa izin "unlimited" berbahaya.

```bash
forge test --match-contract AllowanceTest -vv
```

Versi di jaringan Sepolia ada di [Langkah 6.6](#66-demo-izin-token-di-sepolia).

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

**Tujuan:** contract-mu tampil di [Sepolia Etherscan](https://sepolia.etherscan.io) dengan source code terverifikasi.

### 6.1 Siapkan `.env`

```bash
cp .env.example .env
```

Lalu isi `ETHERSCAN_API_KEY` di `.env`. File ini sudah masuk `.gitignore`.

```bash
SEPOLIA_RPC_URL=https://ethereum-sepolia-rpc.publicnode.com
ETHERSCAN_API_KEY=isi_api_key_kamu
```

### 6.2 Cek saldo deployer

```bash
cast balance $(cast wallet address --account deployer) --rpc-url sepolia --ether
```

### 6.3 Deploy dan verifikasi token

Script-nya ada di [`script/DeployToken.s.sol`](script/DeployToken.s.sol). `vm.readCallers()` mengambil alamat wallet dari `--account`, jadi pemilik token adalah wallet `deployer`.

```bash
forge script script/DeployToken.s.sol --rpc-url sepolia --account deployer \
  --skip-simulation --broadcast --verify --verifier etherscan
```

Masukkan password keystore saat diminta.

**Kenapa `--skip-simulation`:** upgrade Glamsterdam [aktif di Sepolia sejak 6 Oktober 2026](https://blog.ethereum.org/en/2026/10/16/glamsterdam-hoodi-announcement) dan menaikkan biaya gas deploy. Simulasi lokal yang memakai aturan lama bisa memberi batas gas terlalu kecil. Opsi ini membuat estimasi dihitung oleh node Sepolia.

Catat alamat contract dari output (`WorkshopToken: 0x...`), lalu buka di Etherscan. Tab **Contract** yang bertanda centang berarti terverifikasi.

### 6.4 Kalau verifikasi gagal

Deploy sudah berhasil, jadi tidak perlu deploy ulang:

```bash
forge verify-contract ALAMAT_CONTRACT src/WorkshopToken.sol:WorkshopToken \
  --chain sepolia --verifier etherscan --watch \
  --constructor-args $(cast abi-encode "constructor(address)" $(cast wallet address --account deployer))
```

### 6.5 Coba berinteraksi

```bash
# baca data (gratis)
cast call ALAMAT_TOKEN "name()(string)" --rpc-url sepolia

# kirim 5 token ke teman (butuh gas)
cast send ALAMAT_TOKEN "transfer(address,uint256)" ALAMAT_TEMAN 5ether \
  --rpc-url sepolia --account deployer
```

### 6.6 Demo izin token di Sepolia

```bash
# beri izin 10 token
cast send ALAMAT_TOKEN "approve(address,uint256)" ALAMAT_SPENDER 10ether \
  --rpc-url sepolia --account deployer

# cek sisa izin
cast call ALAMAT_TOKEN "allowance(address,address)(uint256)" ALAMAT_KAMU ALAMAT_SPENDER --rpc-url sepolia

# cabut izin
cast send ALAMAT_TOKEN "approve(address,uint256)" ALAMAT_SPENDER 0 \
  --rpc-url sepolia --account deployer

# cek delegasi 7702: "0x" berarti tidak ada, awalan 0xef0100 berarti ada
cast code ALAMAT_KAMU --rpc-url sepolia
```

### 6.7 Deploy NFT dan mint

```bash
forge script script/DeployNFT.s.sol --rpc-url sepolia --account deployer \
  --skip-simulation --broadcast --verify --verifier etherscan

cast send ALAMAT_NFT "safeMint(address,string)" ALAMAT_KAMU "ipfs://CID/1.json" \
  --rpc-url sepolia --account deployer

cast call ALAMAT_NFT "ownerOf(uint256)(address)" 0 --rpc-url sepolia
```

### ✅ Checklist Langkah 6

- [ ] `WorkshopToken` terverifikasi di Sepolia Etherscan
- [ ] Berhasil mengirim token ke teman
- [ ] `WorkshopNFT` ter-deploy dan NFT #0 sudah di-mint

---

## Langkah 7: Plan B dengan Anvil

Kalau Sepolia bermasalah, latih alur yang sama di blockchain lokal.

1. Jalankan Anvil di terminal kedua:

   ```bash
   anvil
   ```

2. Ubah `SEPOLIA_RPC_URL` di `.env` menjadi `http://127.0.0.1:8545`.

3. Isi saldo wallet `deployer` (1 ETH), lalu deploy:

   ```bash
   cast rpc anvil_setBalance $(cast wallet address --account deployer) 0xDE0B6B3A7640000 --rpc-url sepolia
   forge script script/DeployToken.s.sol --rpc-url sepolia --account deployer --skip-simulation --broadcast
   ```

Verifikasi tidak tersedia di Anvil. **Kembalikan URL Sepolia** di `.env` setelah selesai.

---

## Kalau error

| Gejala | Yang dicoba |
| --- | --- |
| `forge: command not found` | Buka ulang terminal, jalankan `foundryup` |
| `Source "@openzeppelin/..." not found` | Isi `lib/` (Langkah 1.1) dan cek `remappings` |
| `SEPOLIA_RPC_URL` tidak ditemukan | Pastikan `.env` ada di folder project |
| `insufficient funds` | Cek saldo, ambil lagi dari faucet |
| `out of gas` atau gas terlalu kecil | Pastikan ada `--skip-simulation`. Tambahkan `--gas-estimate-multiplier 200` |
| RPC timeout atau ditolak | Ganti ke `https://sepolia.drpc.org` |
| Verifikasi gagal | Tunggu sebentar lalu `forge verify-contract`. Alternatif: `--verifier sourcify` |
| `OwnableUnauthorizedAccount` | Kamu memanggil dengan wallet yang bukan pemilik |

Untuk Slither: kalau `pip` menolak memasang, pakai `uv tool install slither-analyzer`. Kalau analisis gagal, pastikan `forge build` berhasil lebih dulu.

---

## Latihan lanjutan

- [ ] Tulis script deploy untuk `WorkshopItems` dan mint dua jenis item sekaligus.
- [ ] Tambahkan `ERC20Burnable` ke token, lalu tulis test-nya.
- [ ] Beri `MINTER_ROLE` ke teman, uji, lalu cabut dengan `revokeRole`.
- [ ] Unggah gambar dan metadata ke IPFS, lalu mint NFT dengan URI asli.

---

## Referensi

- [Dokumentasi Foundry](https://www.getfoundry.sh/introduction/getting-started)
- [OpenZeppelin Contracts](https://github.com/OpenZeppelin/openzeppelin-contracts)
- Standar [ERC-20](https://eips.ethereum.org/EIPS/eip-20), [ERC-721](https://eips.ethereum.org/EIPS/eip-721), [ERC-1155](https://eips.ethereum.org/EIPS/eip-1155)
- [Verifikasi dengan Foundry di Etherscan](https://docs.etherscan.io/contract-verification/verify-with-foundry.md)
- [Jaringan testnet Ethereum](https://ethereum.org/developers/docs/networks/)

Kode di repo ini untuk belajar dan belum diaudit. Jangan dipakai untuk dana asli.
