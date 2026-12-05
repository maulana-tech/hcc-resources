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
- [Ringkasan cepat: menjalankan semuanya](#ringkasan-cepat-menjalankan-semuanya)
- [Langkah 0: Persiapan di rumah](#langkah-0-persiapan-di-rumah)
  - [Instal tool: Windows](#windows) · [macOS](#macos) · [Linux](#linux-ubuntu-dan-debian)
- [Langkah 1: Clone, compile, dan pasang dependensi](#langkah-1-clone-compile-dan-pasang-dependensi)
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
| 0–10 | Pembukaan dan cek setup | [Langkah 0](#langkah-0-persiapan-di-rumah), [Langkah 1](#langkah-1-clone-compile-dan-pasang-dependensi) |
| 10–40 | Standar token dan tooling | [Langkah 2](#langkah-2-memahami-contract) |
| 40–65 | OpenZeppelin · Praktik 1: token dan NFT | [Langkah 2](#langkah-2-memahami-contract), [Langkah 7](#langkah-7-coba-lewat-ui-lokal-dengan-anvil) |
| 70–95 | Testing · Praktik 2: unit test | [Langkah 3](#langkah-3-unit-test-otomatis) |
| 95–150 | Keamanan: reentrancy dan access control | [Langkah 4](#langkah-4-keamanan-smart-contract), [Langkah 5](#langkah-5-web3-security) |
| 150–175 | Deploy (bahan lanjutan) | [Langkah 6](#langkah-6-deploy-dan-verifikasi-di-sepolia) |

---

## Isi repo

```text
token-workshop/
├── .gitattributes                # akhir baris LF di semua OS
├── .vscode/extensions.json       # rekomendasi ekstensi VS Code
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

Setiap folder token adalah project Foundry sendiri (`foundry.toml` masing-masing) yang memakai `lib/` bersama. Semua perintah `forge` dijalankan **dari dalam folder token**, misalnya `(cd erc20 && forge build)` dari folder `token-workshop/`.

Versi yang dipakai: **Solidity 0.8.28**, **OpenZeppelin Contracts v5.7.0**, EVM `cancun`. UI memakai Vite, React, TypeScript, Tailwind CSS v4, dan [viem](https://viem.sh). Desainnya diadaptasi dari dashboard [Zua](https://github.com/maulana-tech/zua).

---

## Ringkasan cepat: menjalankan semuanya

Untuk yang tool-nya sudah terpasang ([Langkah 0](#langkah-0-persiapan-di-rumah)). Penjelasan lengkap tiap perintah ada di [Langkah 1](#langkah-1-clone-compile-dan-pasang-dependensi) dan [Langkah 7](#langkah-7-coba-lewat-ui-lokal-dengan-anvil). Di Windows, jalankan semuanya di **Git Bash**.

**Sekali saja:** clone ke folder rumah, compile, dan pasang dependensi UI.

```bash
cd ~
git clone --recurse-submodules https://github.com/maulana-tech/hcc-resources.git
cd hcc-resources/token-workshop
(cd erc20 && forge build)
(cd erc721 && forge build)
(cd erc1155 && forge build)
(cd erc20/web && npm install)
(cd erc721/web && npm install)
(cd erc1155/web && npm install)
```

**Terminal 1:** blockchain lokal. Biarkan tetap berjalan.

```bash
anvil
```

**Terminal 2:** buka terminal baru dan masuk ke folder `token-workshop/` di clone-mu. Baris `cd` pertama hanya contoh: sesuaikan dengan lokasi clone-mu. Lalu deploy ketiga contract dan jalankan UI ERC-20.

```bash
cd ~/hcc-resources/token-workshop
(cd erc20 && forge script script/DeployToken.s.sol --rpc-url localhost --broadcast --unlocked --sender 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266)
(cd erc721 && forge script script/DeployNFT.s.sol --rpc-url localhost --broadcast --unlocked --sender 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266)
(cd erc1155 && forge script script/DeployItems.s.sol --rpc-url localhost --broadcast --unlocked --sender 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266)
cd erc20/web
npm run use:local
npm run dev
```

**Terminal 3 dan 4:** buka terminal baru untuk masing-masing, masuk ke folder clone-mu (sesuaikan baris `cd` pertama dengan lokasi clone-mu), lalu jalankan UI ERC-721 dan ERC-1155.

```bash
cd ~/hcc-resources/token-workshop
cd erc721/web
npm run use:local
npm run dev
```

```bash
cd ~/hcc-resources/token-workshop
cd erc1155/web
npm run use:local
npm run dev
```

Buka <http://localhost:4020>, <http://localhost:4721>, dan <http://localhost:4155>, lalu klik **Hubungkan** dan pilih **Anvil #0 · deployer**. Hentikan server dengan `Ctrl+C`.

---

## Langkah 0: Persiapan di rumah

Selesaikan sebelum hari-H. Unduhan, faucet, dan `npm install` bisa memakan waktu, dan Wi-Fi tempat workshop belum tentu cepat.

### 0.1 Tool yang dibutuhkan

| Tool | Versi | Untuk apa |
| --- | --- | --- |
| [Git](https://git-scm.com) | versi terbaru | Clone repo beserta library (submodule) |
| [Node.js](https://nodejs.org) + npm | **22.12 atau lebih baru**, disarankan LTS terbaru | Menjalankan UI web (`package.json` di folder `web/` mensyaratkan Node 22.12+) |
| [Foundry](https://getfoundry.sh) (`forge`, `cast`, `anvil`) | **1.8 atau lebih baru** | Compile, test, deploy, blockchain lokal |
| [VS Code](https://code.visualstudio.com) + ekstensi Solidity | versi terbaru | Editor kode |
| [MetaMask](https://metamask.io/download) | versi terbaru | Wallet browser untuk Sepolia (tidak wajib untuk Anvil) |
| [uv](https://docs.astral.sh/uv/) + [Slither](https://github.com/crytic/slither) | Slither butuh Python 3.10+, dipasang otomatis oleh uv | Analisis statis di Langkah 5 |

Pilih bagian sesuai sistem operasimu: [Windows](#windows), [macOS](#macos), atau [Linux](#linux-ubuntu-dan-debian). Setelah itu lanjut ke [0.2 Cek instalasi](#02-cek-instalasi).

> **Cara menyalin perintah:** salin per baris atau per blok ke terminal, lalu tekan Enter. Kata yang ditulis HURUF_BESAR seperti `ALAMAT_CONTRACT` adalah isian yang harus kamu ganti sendiri.

#### Windows

Untuk Windows 10 (versi 2004 ke atas) dan Windows 11.

> **Aturan terminal di Windows:** instalasi di bawah memakai **PowerShell**. Semua perintah workshop setelahnya (Langkah 1 sampai 7) dijalankan di **Git Bash**, karena memakai sintaks bash seperti `\` di akhir baris, `$(...)`, dan `cp`. Git Bash ikut terpasang bersama Git.
>
> Pakai Git Bash di dalam **terminal VS Code** (disarankan): `Ctrl+Shift+P` → **Terminal: Select Default Profile** → **Git Bash**, lalu buka terminal baru. Bisa juga di **Windows Terminal**, tapi profil Git Bash hanya muncul di sana kalau opsi **Add a Git Bash Profile to Windows Terminal** dicentang saat instalasi Git. Opsi itu tidak tercentang secara bawaan dan tidak dipasang oleh `winget`. Hindari jendela "Git Bash" bawaan: prompt password keystore Foundry kadang macet di sana.
>
> Perintah `winget` di bawah menyertakan `--accept-source-agreements --accept-package-agreements` supaya tidak berhenti di pertanyaan persetujuan saat winget pertama kali dipakai. Kalau winget tetap bertanya `Do you agree to all the source agreements terms?`, ketik `Y` lalu Enter.

**1. Git.** Unduh installer dari <https://git-scm.com/install/windows> lalu jalankan dengan pilihan bawaan. Atau lewat PowerShell:

```powershell
winget install --id Git.Git -e --source winget --accept-source-agreements --accept-package-agreements
```

Tutup PowerShell, buka lagi, lalu atur Git agar file tetap berakhiran baris LF dan path panjang didukung. Lakukan **sebelum** clone:

```powershell
git config --global core.autocrlf input
git config --global core.longpaths true
```

**2. Node.js.** Unduh installer `.msi` versi **LTS** dari <https://nodejs.org/en/download> dan jalankan dengan pilihan bawaan. Atau:

```powershell
winget install --id OpenJS.NodeJS.LTS -e --source winget --accept-source-agreements --accept-package-agreements
```

**3. Foundry.** Jalankan blok ini di PowerShell. Isinya sama dengan [panduan resmi Foundry](https://getfoundry.sh/introduction/installation): mengunduh `foundryup`, menambahkannya ke PATH, lalu memasang `forge`, `cast`, `anvil`, dan `chisel`.

```powershell
$bin = "$env:USERPROFILE\.foundry\bin"
New-Item -ItemType Directory -Force -Path $bin | Out-Null
Invoke-WebRequest https://github.com/foundry-rs/foundryup/releases/latest/download/foundryup_win32_amd64.exe -OutFile "$bin\foundryup.exe"
[Environment]::SetEnvironmentVariable('Path', "$bin;" + [Environment]::GetEnvironmentVariable('Path', 'User'), 'User')
$env:Path = "$bin;$env:Path"
foundryup
```

Terminal yang dibuka **setelah** ini, termasuk Git Bash, akan mengenali `forge`. Kalau VS Code sudah terbuka selama instalasi, tutup **semua** jendela VS Code lalu buka lagi: terminal di dalam VS Code memakai PATH lama sampai VS Code dijalankan ulang. Ini juga berlaku untuk `git`, `node`, `npm`, `uv`, dan `slither`.

**4. uv dan Slither.**

```powershell
powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
```

Tutup dan buka lagi terminal, lalu:

```powershell
uv tool install --python 3.13 slither-analyzer
```

Kalau `slither` belum dikenali, jalankan `uv tool update-shell` lalu buka terminal baru.

**5. VS Code.** Unduh **User Installer** dari <https://code.visualstudio.com/download>. Biarkan opsi **Add to PATH** tercentang. Atau:

```powershell
winget install -e --id Microsoft.VisualStudioCode --accept-source-agreements --accept-package-agreements
```

**6. MetaMask.** Lihat [0.4 MetaMask](#04-metamask).

> **Tips Windows:** Git Bash terbuka di folder rumahmu (`~`, yaitu `C:\Users\NAMAMU`), yang tidak disinkronkan OneDrive. Clone di sana (Langkah 1.1 memakai `cd ~`). Jangan clone di `Documents`, `Desktop`, atau folder OneDrive lain, karena OneDrive bisa mengunci file saat `npm install` atau `forge build`.

<details>
<summary><strong>Alternatif: memakai WSL2 (Ubuntu di dalam Windows)</strong></summary>

WSL2 menjalankan Linux di dalam Windows. Pilih cara ini kalau kamu lebih nyaman dengan Linux. Jangan dicampur dengan instalasi Windows di atas: semua tool harus dipasang **di dalam** Ubuntu.

1. Buka PowerShell sebagai Administrator, jalankan `wsl --install`, lalu restart komputer. Saat Ubuntu pertama kali dibuka, buat username dan password Linux.
2. Di terminal Ubuntu, ikuti langkah 1–4 bagian [Linux](#linux-ubuntu-dan-debian) (Git, Node.js, Foundry, uv dan Slither). **Lewati langkah 5 dan 6**: pakai VS Code versi Windows (langkah 6 di bawah) dan MetaMask di browser Windows.
3. Clone repo ke folder rumah Linux (`cd ~`), bukan ke `/mnt/c/...`. Folder Windows jauh lebih lambat dari dalam WSL.
4. Pastikan `which node npm forge` menunjukkan path `/home/...`. Kalau muncul `/mnt/c/...`, berarti yang terpakai masih Node atau Foundry versi Windows.
5. Buka UI di browser Windows seperti biasa (`http://localhost:4020`). WSL2 biasanya meneruskan `localhost` secara otomatis. Kalau tidak bisa dibuka: cari IP WSL dengan `hostname -I`, jalankan `anvil --host 0.0.0.0`, lalu tambahkan `VITE_RPC_URL=http://IP_WSL:8545` ke `web/.env.local`. Setelah itu jalankan `npm run dev -- --host` dan buka `http://IP_WSL:4020`. UI berjalan di browser Windows, jadi tanpa `VITE_RPC_URL` ia tetap mencari Anvil di `127.0.0.1` milik Windows. Hapus baris `VITE_RPC_URL` itu kalau sudah tidak dipakai.
6. Di VS Code (versi Windows), pasang ekstensi **WSL**, lalu jalankan `code .` dari terminal Ubuntu di dalam folder repo.

</details>

#### macOS

Berlaku untuk Mac Intel maupun Apple Silicon (M1 sampai M4). Terminal bawaan macOS biasanya memakai **zsh**. Cek dengan `echo $SHELL`: kalau hasilnya `/bin/bash` (sering terjadi di akun lama yang dipindahkan dari macOS Mojave atau lebih tua), ganti `~/.zshrc` dengan `~/.bash_profile` di semua perintah di bawah, atau pindah ke zsh dengan `chsh -s /bin/zsh` lalu buka terminal baru.

**1. Git.** Pasang Xcode Command Line Tools. Akan muncul jendela instalasi, tunggu sampai selesai:

```bash
xcode-select --install
```

Kalau muncul pesan `already installed`, berarti sudah terpasang. Kalau `git` menampilkan `xcrun: error: invalid active developer path`, jalankan lagi `xcode-select --install` (biasa terjadi setelah update macOS).

**2. Node.js.** Unduh installer `.pkg` versi **LTS** dari <https://nodejs.org/en/download> lalu jalankan. Satu installer berlaku untuk Intel dan Apple Silicon. Kalau sudah memakai Homebrew, `brew install node` juga bisa. Pilih salah satu cara saja, jangan dicampur.

**3. Foundry.**

```bash
curl -L https://foundry.paradigm.xyz | bash
```

Installer terbaru **tidak** menambahkan Foundry ke PATH secara otomatis. Tambahkan sendiri, lalu pasang Foundry:

```bash
echo 'export PATH="$HOME/.foundry/bin:$PATH"' >> ~/.zshrc
source ~/.zshrc
foundryup
```

**4. uv dan Slither.**

```bash
curl -LsSf https://astral.sh/uv/install.sh | sh
```

Buka terminal baru, lalu:

```bash
uv tool install --python 3.13 slither-analyzer
```

`--python 3.13` penting: Python bawaan macOS adalah 3.9, terlalu tua untuk Slither. uv mengunduh Python 3.13 sendiri tanpa mengganggu Python sistem. Kalau `slither` belum dikenali, jalankan `uv tool update-shell` lalu buka terminal baru.

**5. VS Code.** Unduh dari <https://code.visualstudio.com/download>, buka file `.dmg`, lalu seret **Visual Studio Code** ke folder **Applications**. Untuk memakai perintah `code` dari terminal: buka VS Code, tekan `Cmd+Shift+P`, ketik `shell command`, lalu pilih **Shell Command: Install 'code' … in PATH** (nama lengkapnya berbeda antarversi VS Code). Kalau diminta password Mac, masukkan. Setelah itu buka terminal baru.

**6. MetaMask.** Lihat [0.4 MetaMask](#04-metamask).

#### Linux (Ubuntu dan Debian)

Diuji untuk Ubuntu 24.04. Distro lain ada catatannya di akhir bagian ini.

Perintah di bawah memakai bash, shell bawaan Ubuntu. Kalau memakai zsh, ganti setiap `~/.bashrc` dengan `~/.zshrc`.

Di Debian, kalau `sudo` menolak dengan `is not in the sudoers file`, jalankan `su -` (masukkan password root), lalu `usermod -aG sudo NAMA_USER_KAMU`, keluar, dan login ulang.

**1. Git dan curl.** Ubuntu Desktop belum menyertakan keduanya.

```bash
sudo apt update
sudo apt install -y git curl
```

**2. Node.js lewat nvm.** Jangan pakai `sudo apt install nodejs`: Ubuntu 24.04 memberi Node 18, yang terlalu tua untuk Vite 8.

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.41.0/install.sh | bash
source ~/.bashrc
nvm install --lts
nvm alias default 'lts/*'
```

**3. Foundry.**

```bash
curl -L https://foundry.paradigm.xyz | bash
```

Installer terbaru **tidak** menambahkan Foundry ke PATH secara otomatis. Tambahkan sendiri, lalu pasang Foundry:

```bash
echo 'export PATH="$HOME/.foundry/bin:$PATH"' >> ~/.bashrc
source ~/.bashrc
foundryup
```

**4. uv dan Slither.** Jangan pakai `pip install`: Ubuntu 23.04 ke atas menolaknya dengan error `externally-managed-environment`.

```bash
curl -LsSf https://astral.sh/uv/install.sh | sh
```

Buka terminal baru, lalu:

```bash
uv tool install --python 3.13 slither-analyzer
```

Kalau `slither` belum dikenali, jalankan `uv tool update-shell` lalu buka terminal baru.

**5. VS Code.** Unduh paket `.deb` dari <https://code.visualstudio.com/download>, lalu pindah ke folder unduhan dan pasang. Di Ubuntu berbahasa Indonesia, folder unduhan bernama `~/Unduhan`, jadi ganti baris pertama dengan `cd ~/Unduhan`.

```bash
cd ~/Downloads
sudo apt install ./code_*.deb
```

Pesan `N: Download is performed unsandboxed as root ...` boleh diabaikan. Atau lewat Snap: `sudo snap install --classic code`.

**6. MetaMask.** Lihat [0.4 MetaMask](#04-metamask). Di Linux, MetaMask berjalan di Chrome, Chromium, Brave, Edge, dan Firefox.

**Distro lain:**

| Distro | Git dan curl | Node.js | VS Code |
| --- | --- | --- | --- |
| Fedora | `sudo dnf install -y git curl` | nvm seperti di atas | Unduh paket `.rpm` dari <https://code.visualstudio.com/download>, lalu dari folder unduhan `sudo dnf install ./code-*.rpm` |
| Arch / Manjaro | `sudo pacman -Syu --needed git curl` | `sudo pacman -S --needed nodejs npm`, atau nvm | `sudo pacman -S code`, atau `visual-studio-code-bin` dari AUR |

Langkah Foundry, uv, dan Slither sama dengan Ubuntu.

### 0.2 Cek instalasi

Buka **terminal baru** (Git Bash di Windows), lalu jalankan:

```bash
git --version
node --version
npm --version
forge --version
cast --version
anvil --version
slither --version
```

Semua perintah harus menampilkan nomor versi. `node --version` harus menunjukkan `v22.12.0` atau lebih baru. Kalau ada yang menampilkan `command not found`, lihat [Kalau error](#kalau-error).

### 0.3 VS Code dan ekstensi Solidity

Pasang dua ekstensi yang direkomendasikan [dokumentasi Foundry](https://getfoundry.sh/config/editors):

```bash
code --install-extension NomicFoundation.hardhat-solidity
code --install-extension tamasfe.even-better-toml
```

Saat membuka folder `token-workshop` di VS Code, ekstensi ini juga muncul sebagai rekomendasi. Pakai **satu** ekstensi Solidity saja: kalau ada ekstensi Solidity lain yang terpasang, nonaktifkan supaya tidak bentrok.

### 0.4 MetaMask

MetaMask dibutuhkan untuk memakai UI di Sepolia. Untuk Anvil (lokal), UI sudah menyediakan akun dev bawaan, jadi bagian ini boleh dilewati kalau kamu hanya mencoba lokal.

1. Pasang dari <https://metamask.io/download> di Chrome, Edge, Brave, atau Firefox. Jangan memasang dari sumber lain.
2. Buat wallet baru, lalu buat akun **khusus testnet**, misalnya beri nama "Workshop Testnet". Jangan pakai akun yang menyimpan aset asli.
3. Tampilkan jaringan testnet: menu kanan atas → **Networks** → aktifkan **Show test networks**, lalu pilih **Sepolia**.

### 0.5 Wallet deployer untuk Foundry

Foundry men-deploy dengan akun bernama `deployer` yang disimpan **terenkripsi** di keystore (`~/.foundry/keystores`). Supaya akun MetaMask dan `deployer` adalah alamat yang **sama**, impor akun MetaMask testnet tadi ke Foundry:

1. Di MetaMask: menu akun → **Account details** → **Private key**, masukkan password MetaMask, lalu salin kuncinya.
2. Di terminal:

   ```bash
   cast wallet import deployer --interactive
   ```

   Tempel kunci saat diminta (tidak tampil di layar dan tidak tersimpan di riwayat terminal), lalu buat password keystore. Ingat password ini.
3. Cocokkan alamatnya dengan alamat akun di MetaMask:

   ```bash
   cast wallet address --account deployer
   ```

   Catat alamat ini. Perintah lain yang memakai `$(cast wallet address --account deployer)` juga akan meminta password keystore. Kalau prompt macet (misalnya saat memakai `winpty`, yang tidak bisa dipakai di dalam `$(...)`), ganti seluruh `$(...)` dengan alamat yang kamu catat, misalnya `cast balance 0xALAMAT_DEPLOYER --rpc-url https://ethereum-sepolia-rpc.publicnode.com --ether`.

Dengan begitu, faucet cukup mengisi satu alamat, dan akun MetaMask-mu otomatis menjadi owner contract yang kamu deploy.

> **Aturan aman:** cara ini hanya untuk akun testnet. Jangan pernah menempel private key wallet berisi aset asli ke terminal, file, atau chat. Setelah impor, tutup jendela private key di MetaMask.

Lebih suka membuat wallet baru langsung di Foundry? Jalankan `cast wallet new deployer`. Setelah itu impor ke MetaMask: klik pemilih akun di atas → **Add wallet** → **Import an account** → di **Select Type** pilih **JSON File**. Pilih file `deployer` di folder `.foundry/keystores` (folder tersembunyi di folder rumahmu), lalu masukkan password keystore Foundry (bukan password MetaMask).

### 0.6 Sepolia ETH

Isi alamat `deployer` dengan sekitar **0,05 Sepolia ETH** (perkiraan, tergantung harga gas). Syarat faucet bisa berubah ([rangkuman per Oktober 2026](https://eco.com/support/en/articles/17593744-best-sepolia-faucets-2026-where-to-get-free-sepolia-eth)):

| Faucet | Syarat singkat |
| --- | --- |
| [QuickNode](https://faucet.quicknode.com/ethereum/sepolia) | Wallet baru bisa, sekali per 12 jam |
| [Google Cloud](https://cloud.google.com/application/web3/faucet/ethereum/sepolia) | Akun Google, kadang diminta saldo mainnet |
| [PoW Faucet](https://sepolia-faucet.pk910.de/) | Menambang di browser, tanpa akun |

Cek saldonya:

```bash
cast balance $(cast wallet address --account deployer) --rpc-url https://ethereum-sepolia-rpc.publicnode.com --ether
```

Sepolia ETH tidak punya nilai. Siapa pun yang menjualnya adalah penipu.

### 0.7 API key Etherscan

Buat API key di <https://etherscan.io/apidashboard>. Dipakai untuk verifikasi contract di Langkah 6.

### ✅ Checklist Langkah 0

- [ ] Semua perintah di [0.2](#02-cek-instalasi) menampilkan versi, dan Node minimal `v22.12.0`
- [ ] VS Code dengan ekstensi Solidity terpasang
- [ ] `cast wallet address --account deployer` sama dengan alamat akun MetaMask testnet
- [ ] Saldo Sepolia ETH sekitar 0,05
- [ ] Punya API key Etherscan
- [ ] [Langkah 1](#langkah-1-clone-compile-dan-pasang-dependensi) sudah dijalankan di rumah: repo ter-clone, `forge build` berhasil, dan `npm install` selesai di ketiga folder `web/`

---

## Langkah 1: Clone, compile, dan pasang dependensi

**Tujuan:** `forge build` berhasil di ketiga folder dan dependensi UI sudah terpasang. Kerjakan di rumah (lihat checklist Langkah 0).

> **Windows:** mulai dari sini, semua perintah dijalankan di **Git Bash**.

### 1.1 Clone repo beserta library

Workshop ini ada di folder `token-workshop/` dalam repo [`maulana-tech/hcc-resources`](https://github.com/maulana-tech/hcc-resources). Clone dari folder rumahmu (`cd ~`), supaya path-nya sama dengan contoh di README ini: `~/hcc-resources/token-workshop`.

```bash
cd ~
git clone --recurse-submodules https://github.com/maulana-tech/hcc-resources.git
cd hcc-resources/token-workshop
```

Internet lambat? Tambahkan `--depth 1 --shallow-submodules` setelah `--recurse-submodules` supaya riwayat Git tidak ikut diunduh.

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

Dari folder `token-workshop/`:

```bash
(cd erc20 && forge build)
(cd erc721 && forge build)
(cd erc1155 && forge build)
```

Tanda kurung membuat terminal kembali ke `token-workshop/` setelah setiap perintah, berhasil ataupun gagal. Build pertama mengunduh compiler Solidity 0.8.28, jadi butuh internet.

Hasil yang diharapkan di setiap folder: `Compiler run successful!`

> Kalau muncul `Source "@openzeppelin/..." not found`, berarti `lib/` belum terisi. Ulangi 1.1.

### 1.4 Pasang dependensi UI

Setiap folder token punya UI di subfolder `web/`. Pasang dependensinya sekali saja (sekitar 1–2 menit per folder):

```bash
(cd erc20/web && npm install)
(cd erc721/web && npm install)
(cd erc1155/web && npm install)
```

Peringatan `npm warn` lain boleh diabaikan, **kecuali** `npm warn EBADENGINE` atau `Unsupported engine`: artinya versi Node-mu terlalu tua. Ulangi bagian Node.js di Langkah 0.

### ✅ Checklist Langkah 1

- [ ] `forge build` berhasil di `erc20/`, `erc721/`, dan `erc1155/`
- [ ] `npm install` selesai di ketiga folder `web/`

---

## Langkah 2: Memahami contract

**Tujuan:** tahu fungsi setiap bagian contract dan perbedaan ketiga standar.

> **Folder awal:** mulai dari sini sampai Langkah 6, setiap blok perintah dijalankan dari folder `token-workshop/`. Tanda kurung, misalnya `(cd erc20 && forge build)`, membuat terminal kembali ke `token-workshop/` setelah perintah selesai, jadi setiap blok bisa dijalankan tanpa memikirkan blok sebelumnya.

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
(cd erc20 && forge build)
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
(cd erc20 && forge test --match-contract WorkshopTokenTest)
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

| Perintah | Fungsinya |
| --- | --- |
| `forge test` | Semua test di folder ini |
| `forge test -vvvv` | Detail jejak panggilan, berguna saat test gagal |
| `forge test --match-test test_RevertWhen` | Hanya test yang namanya cocok |
| `forge coverage` | Baris mana yang sudah diuji |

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
(cd erc20 && forge test --match-contract SafeVaultTest -vv)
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
(cd erc1155 && forge test --match-contract WorkshopItemsTest)
```

Test ini membuktikan admin bisa `mintBatch`, orang tanpa `MINTER_ROLE` ditolak, peran bisa diberikan dengan `grantRole`, dan dicabut lagi dengan `revokeRole`. Di UI ERC-1155, alur yang sama bisa dicoba dengan berganti akun: tile **Peran (AccessControl)** punya tombol **Beri MINTER_ROLE** dan **Cabut MINTER_ROLE**.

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
(cd erc20 && forge test --match-contract SafeVaultInvariantTest)
```

Hasil yang diharapkan: `[PASS]` dengan 3.200 panggilan acak (64 putaran × 50 langkah) dan 0 revert.

Cara kerjanya di [`erc20/test/SafeVaultInvariant.t.sol`](erc20/test/SafeVaultInvariant.t.sol):

- `VaultHandler` membatasi aksi acak (deposit dan withdraw) agar masuk akal, dan mencatat `ghostBalance`, yaitu berapa ETH yang **seharusnya** ada di vault.
- `invariant_VaultHoldsExactlyWhatItOwes` memeriksa saldo vault sama dengan `ghostBalance` dan sama dengan jumlah saldo semua user.

### 5.2 Analisis statis dengan Slither

```bash
(cd erc20 && forge build && slither . --filter-paths "lib|test|script")
```

Akan muncul temuan `low-level-calls` di `SafeVault.withdraw()`. Temuan belum tentu bug, jadi nilai satu per satu:

- Apakah hasil panggilan diperiksa? **Ya**, `if (!ok) revert TransferFailed();`.
- Apakah state diubah sebelum panggilan? **Ya**, saldo dinolkan lebih dulu.
- Keputusan: **diterima**, dan alasannya dicatat.

> Slither yang bersih tidak berarti contract aman. Kesalahan logika bisnis tetap perlu test dan review manusia.

### 5.3 Izin token (approval)

[`erc20/test/Allowance.t.sol`](erc20/test/Allowance.t.sol) membuktikan cara kerja `approve`, `allowance`, dan cabut izin, termasuk kenapa izin "unlimited" berbahaya.

```bash
(cd erc20 && forge test --match-contract AllowanceTest -vv)
```

Di UI ERC-20, tile **Beri izin (approve)** dan **Pakai izin (transferFrom)** memperagakan alur yang sama dengan dua akun. Pilihan **Unlimited ∞** di tile **Beri izin (approve)** menunjukkan izin tanpa batas, dan tombol **Cabut izin (approve 0)** mencabutnya. Di UI ERC-721, tile **Izin NFT (approve)** dengan pilihan **Semua NFT (operator)** memperagakan `setApprovalForAll`, izin yang paling sering disalahgunakan phishing NFT.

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

> Mau mencoba UI dulu tanpa Sepolia, faucet, dan MetaMask? Lompat ke [Langkah 7](#langkah-7-coba-lewat-ui-lokal-dengan-anvil).

Contoh di bawah memakai `erc20/` dan dijalankan dari folder `token-workshop/`. Untuk folder lain, ganti `cd erc20` serta nama script dan contract-nya sesuai tabel di 6.3.

### 6.1 Siapkan `.env`

```bash
(cd erc20 && cp .env.example .env)
```

Buka `erc20/.env` di editor, misalnya dengan `code erc20/.env`. Ganti `isi_api_key_kamu` dengan API key Etherscan dari Langkah 0.7:

```bash
SEPOLIA_RPC_URL=https://ethereum-sepolia-rpc.publicnode.com
ETHERSCAN_API_KEY=isi_api_key_kamu
```

File `.env` sudah masuk `.gitignore`, jadi tidak ikut ter-commit. Setiap folder token butuh `.env` sendiri. Setelah `erc20/.env` terisi, salin ke dua folder lain:

```bash
cp erc20/.env erc721/.env
cp erc20/.env erc1155/.env
```

### 6.2 Cek saldo deployer

Password keystore akan diminta (lihat catatan di [0.5](#05-wallet-deployer-untuk-foundry) kalau prompt macet):

```bash
(cd erc20 && cast balance $(cast wallet address --account deployer) --rpc-url sepolia --ether)
```

### 6.3 Deploy dan verifikasi

`vm.readCallers()` di script deploy mengambil alamat wallet dari `--account`, jadi pemilik contract adalah wallet `deployer`.

```bash
(cd erc20 && forge script script/DeployToken.s.sol --rpc-url sepolia --account deployer \
  --skip-simulation --broadcast --verify --verifier etherscan)
```

Masukkan password keystore saat diminta.

**Kenapa `--skip-simulation`:** upgrade Glamsterdam [aktif di Sepolia sejak 6 Oktober 2026](https://blog.ethereum.org/en/2026/10/16/glamsterdam-hoodi-announcement) dan menaikkan biaya gas deploy. Simulasi lokal yang memakai aturan lama bisa memberi batas gas terlalu kecil. Opsi ini membuat estimasi dihitung oleh node Sepolia.

Catat alamat contract dari output (`WorkshopToken: 0x...`), lalu buka di Etherscan. Tab **Contract** yang bertanda centang berarti terverifikasi.

| Folder | Script | Contract | Catatan |
| --- | --- | --- | --- |
| `erc20/` | `script/DeployToken.s.sol` | `src/WorkshopToken.sol:WorkshopToken` | |
| `erc721/` | `script/DeployNFT.s.sol` | `src/WorkshopNFT.sol:WorkshopNFT` | Saat mint di Sepolia, pakai URI IPFS milikmu (lihat 6.5) |
| `erc1155/` | `script/DeployItems.s.sol` | `src/WorkshopItems.sol:WorkshopItems` | Opsional: isi `ITEMS_URI` di `erc1155/.env` |

**Soal `ITEMS_URI` (ERC-1155):** tanpa `ITEMS_URI`, contract memakai `http://localhost:4155/metadata/{id}.json`. Gambar item hanya tampil di komputermu saat `npm run dev` berjalan, dan itu cukup untuk demo pribadi. File metadata contoh menulis gambarnya sebagai path lokal (`"image": "/items/ticket.svg"`), jadi tidak bisa diunggah apa adanya. Supaya gambar tampil untuk semua orang:

1. Unggah gambar `erc1155/web/public/items/ticket.svg` dan `badge.svg` ke IPFS, misalnya lewat [Pinata](https://pinata.cloud) atau [Filebase](https://filebase.com), lalu catat CID-nya.
2. Di salinan file `erc1155/web/public/metadata/*.json` (nama file hex 64 digit), ganti nilai `image` menjadi `ipfs://CID_GAMBAR/ticket.svg` (ID 1) dan `ipfs://CID_GAMBAR/badge.svg` (ID 2).
3. Unggah folder metadata itu ke IPFS dan catat CID-nya.
4. Tambahkan baris berikut ke `erc1155/.env` sebelum deploy:

```bash
ITEMS_URI=ipfs://CID_METADATA/{id}.json
```

### 6.4 Kalau verifikasi gagal

Deploy sudah berhasil, jadi tidak perlu deploy ulang. Perintah di bawah juga meminta password keystore. Untuk `erc20/` dan `erc721/` (constructor-nya `(address)`):

```bash
(cd erc20 && forge verify-contract ALAMAT_CONTRACT src/WorkshopToken.sol:WorkshopToken \
  --chain sepolia --verifier etherscan --watch \
  --constructor-args $(cast abi-encode "constructor(address)" $(cast wallet address --account deployer)))
```

Untuk `erc721/`, ganti `cd erc20` dengan `cd erc721` dan `src/WorkshopToken.sol:WorkshopToken` dengan `src/WorkshopNFT.sol:WorkshopNFT`.

Untuk `erc1155/` (constructor-nya `(address,string)`), sertakan URI yang dipakai saat deploy. Kalau tidak mengisi `ITEMS_URI`, URI-nya `http://localhost:4155/metadata/{id}.json`:

```bash
(cd erc1155 && forge verify-contract ALAMAT_CONTRACT src/WorkshopItems.sol:WorkshopItems \
  --chain sepolia --verifier etherscan --watch \
  --constructor-args $(cast abi-encode "constructor(address,string)" $(cast wallet address --account deployer) "URI_SAAT_DEPLOY"))
```

### 6.5 Hubungkan UI ke Sepolia

Ganti `erc20` dengan folder token yang barusan di-deploy:

```bash
(cd erc20/web && npm install && npm run use:sepolia && npm run dev)
```

`npm run use:sepolia` membaca hasil deploy di `../broadcast/` lalu menulis alamat contract ke `web/.env.local`. Setelah itu:

1. Buka alamat UI yang muncul di terminal (misalnya <http://localhost:4020>).
2. Klik **Hubungkan** → **Wallet browser (MetaMask, dll.)**, lalu setujui di MetaMask.
3. Kalau MetaMask masih di jaringan lain, UI menampilkan tombol **Ganti jaringan ke Sepolia**. Klik, lalu setujui di MetaMask.
4. Karena akun MetaMask sama dengan `deployer` (Langkah 0.5), saldo token dan fungsi owner langsung bisa dipakai.

Hal yang perlu diketahui:

- **`use:local` dan `use:sepolia` saling menimpa**, kecuali baris `VITE_RPC_URL` (lihat di bawah). Satu folder UI hanya menunjuk satu jaringan. Untuk pindah jaringan, jalankan perintah yang sesuai lalu jalankan ulang `npm run dev`.
- **ERC-721 di Sepolia:** metadata contoh di UI beralamat `localhost`, jadi hanya terbuka di komputermu dan tersimpan permanen di blockchain publik. Saat mint, pilih **URI sendiri** lalu isi kolom **URI metadata** dengan `ipfs://...`. Sebelum mengunggah JSON ke IPFS, ganti `image` (misalnya `/nft/1.svg`) menjadi `ipfs://CID_GAMBAR/1.svg`, seperti contoh di [`erc721/metadata/1.json`](erc721/metadata/1.json).
- **UI tidak bisa membaca data?** RPC publik bawaan UI mungkin sedang sibuk. Tambahkan `VITE_RPC_URL=https://sepolia.drpc.org` ke `web/.env.local`, lalu jalankan ulang `npm run dev`. Baris ini tetap dipertahankan saat `use:sepolia` **maupun `use:local`** dijalankan lagi. Sebelum kembali ke Anvil, hapus baris `VITE_RPC_URL` dari `web/.env.local`. Kalau tidak, UI lokal tetap membaca Sepolia.

### 6.6 Atau lewat terminal dengan `cast`

Terminal sebelumnya dipakai `npm run dev`, jadi buka terminal baru dan masuk ke folder `token-workshop/` di clone-mu. Perintah ini hanya contoh: sesuaikan dengan lokasi clone-mu.

```bash
cd ~/hcc-resources/token-workshop
```

Alias `sepolia` dibaca dari `foundry.toml` dan `.env` di folder token, jadi setiap perintah di bawah diawali `cd erc20`.

Baca data (gratis):

```bash
(cd erc20 && cast call ALAMAT_TOKEN "name()(string)" --rpc-url sepolia)
```

Kirim 5 token ke teman (butuh gas):

```bash
(cd erc20 && cast send ALAMAT_TOKEN "transfer(address,uint256)" ALAMAT_TEMAN 5ether --rpc-url sepolia --account deployer)
```

Beri izin 10 token, cek, lalu cabut:

```bash
(cd erc20 && cast send ALAMAT_TOKEN "approve(address,uint256)" ALAMAT_SPENDER 10ether --rpc-url sepolia --account deployer)
(cd erc20 && cast call ALAMAT_TOKEN "allowance(address,address)(uint256)" ALAMAT_KAMU ALAMAT_SPENDER --rpc-url sepolia)
(cd erc20 && cast send ALAMAT_TOKEN "approve(address,uint256)" ALAMAT_SPENDER 0 --rpc-url sepolia --account deployer)
```

Cek delegasi EIP-7702 pada alamatmu. Hasil `0x` berarti tidak ada delegasi, awalan `0xef0100` berarti ada:

```bash
(cd erc20 && cast code ALAMAT_KAMU --rpc-url sepolia)
```

### ✅ Checklist Langkah 6

- [ ] `WorkshopToken` terverifikasi di Sepolia Etherscan
- [ ] UI terhubung ke Sepolia lewat MetaMask dan saldo token tampil
- [ ] Berhasil mengirim token ke teman

---

## Langkah 7: Coba lewat UI (lokal dengan Anvil)

**Tujuan:** ketiga contract berjalan di blockchain lokal dan bisa dipakai dari browser, tanpa faucet dan tanpa MetaMask. Ini juga Plan B kalau Sepolia bermasalah saat workshop.

Pastikan Langkah 1 sudah selesai (`forge build` dan `npm install`).

### 7.1 Peta terminal

Beberapa perintah di bawah terus berjalan sampai dihentikan, jadi butuh beberapa terminal sekaligus. Di VS Code, klik **+** di panel terminal untuk membuka terminal baru. Di Windows, pastikan setiap terminal adalah **Git Bash**.

| Terminal | Isi | Port | Tetap berjalan? |
| --- | --- | --- | --- |
| 1 | `anvil` (blockchain lokal) | 8545 | Ya |
| 2 | Deploy ketiga contract, lalu UI ERC-20 | 4020 | Ya, setelah `npm run dev` |
| 3 | UI ERC-721 | 4721 | Ya |
| 4 | UI ERC-1155 | 4155 | Ya |

Cukup mencoba satu standar? Jalankan terminal 1 dan 2 saja. Untuk menghentikan program yang sedang berjalan, tekan `Ctrl+C` di terminalnya.

### 7.2 Terminal 1: jalankan Anvil

```bash
anvil
```

Anvil membuat 10 akun berisi 10.000 ETH palsu. Kuncinya publik dan **hanya** untuk blockchain lokal. Biarkan terminal ini terbuka.

### 7.3 Terminal 2: deploy ketiga contract

Buka terminal baru dan masuk ke folder `token-workshop/` di clone-mu. Perintah `cd` di bawah hanya contoh: sesuaikan dengan lokasi clone-mu.

```bash
cd ~/hcc-resources/token-workshop
```

Deploy ketiganya dengan akun Anvil #0:

```bash
(cd erc20 && forge script script/DeployToken.s.sol --rpc-url localhost --broadcast --unlocked --sender 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266)
(cd erc721 && forge script script/DeployNFT.s.sol --rpc-url localhost --broadcast --unlocked --sender 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266)
(cd erc1155 && forge script script/DeployItems.s.sol --rpc-url localhost --broadcast --unlocked --sender 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266)
```

`--unlocked --sender` meminta Anvil menandatangani transaksi atas nama akun #0, jadi tidak ada private key yang perlu diketik. Setiap deploy diakhiri `ONCHAIN EXECUTION COMPLETE & SUCCESSFUL`.

### 7.4 Terminal 2, 3, dan 4: jalankan UI

Masih di terminal 2, jalankan UI ERC-20:

```bash
cd erc20/web
npm run use:local
npm run dev
```

`npm run use:local` menulis alamat contract hasil deploy ke `web/.env.local`. Terminal ini sekarang dipakai server UI.

Buka terminal 3 (terminal baru) untuk ERC-721, lalu masuk ke folder clone-mu. Baris `cd` pertama hanya contoh: sesuaikan dengan lokasi clone-mu.

```bash
cd ~/hcc-resources/token-workshop
cd erc721/web
npm run use:local
npm run dev
```

Buka terminal 4 (terminal baru) untuk ERC-1155, dengan cara yang sama:

```bash
cd ~/hcc-resources/token-workshop
cd erc1155/web
npm run use:local
npm run dev
```

Lalu buka di browser:

| UI | Alamat |
| --- | --- |
| ERC-20 | <http://localhost:4020> |
| ERC-721 | <http://localhost:4721> |
| ERC-1155 | <http://localhost:4155> |

Rail kiri di setiap UI menautkan ke dua UI lainnya.

> **Urutan aman:** `npm run dev` tetap jalan walaupun contract belum di-deploy. UI akan menampilkan langkah yang perlu dijalankan.

### 7.5 Hubungkan akun

Klik **Hubungkan** di kanan atas. Di grup **Akun latihan (Anvil lokal)**, pilih:

- **Anvil #0 · deployer**: owner dan admin ketiga contract.
- **Anvil #1** atau **Anvil #2**: akun biasa, untuk membuktikan access control menolak mereka.

Untuk berganti akun, buka menu yang sama dan pilih akun lain. Untuk keluar, pilih **Putuskan**.

**Mau pakai MetaMask di Anvil?** Pilih **Wallet browser (MetaMask, dll.)** (hanya muncul kalau ada wallet browser terpasang), lalu klik **Ganti jaringan ke Anvil** supaya MetaMask menambahkan jaringan lokal (chain 31337). Akun MetaMask-mu belum punya ETH di Anvil, jadi isi 1 ETH dulu:

```bash
cast rpc anvil_setBalance ALAMAT_METAMASK 0xDE0B6B3A7640000 --rpc-url http://127.0.0.1:8545
```

### 7.6 Yang bisa dicoba

Setiap UI punya tile **Latihan: coba dan amati** dengan langkah dan hasil yang diharapkan. Ringkasnya:

| UI | Coba | Hasil |
| --- | --- | --- |
| ERC-20 | Dari Anvil #1, klik **Coba mint (akan ditolak)** | Ditolak `OwnableUnauthorizedAccount` |
| ERC-20 | Sebagai owner, **Approve** 10 ke Anvil #2. Dari Anvil #2, **Pindahkan** 4 lalu 7 | 4 berhasil, 7 ditolak `ERC20InsufficientAllowance` |
| ERC-721 | Mint tiga sertifikat (**Peserta**, **Mentor**, **Juara**), lalu kirim satu lewat **Kirim NFT** | **Galeri** menampilkan gambar dan pemilik baru |
| ERC-721 | Dari akun lain, **Pindahkan sebagai operator** NFT orang lain | Ditolak `ERC721InsufficientApproval` |
| ERC-1155 | **Mint batch** 10 TICKET + 1 BADGE | Satu event `TransferBatch`, dua saldo bertambah |
| ERC-1155 | Mint dari Anvil #1, klik **Beri MINTER_ROLE** dari Anvil #0, lalu ulangi | Ditolak, lalu berhasil setelah peran diberikan |

Setiap transaksi disimulasikan dulu. Kalau contract akan menolak, UI menampilkan nama error dan penjelasannya **sebelum** gas terpakai.

### 7.7 Menjalankan ulang

Anvil dimulai dari nol setiap kali dijalankan ulang, jadi contract yang lama hilang. Setelah `anvil` dijalankan ulang:

1. Di terminal 2, hentikan server UI dengan `Ctrl+C`.
2. Masih di terminal 2, ulangi 7.3 (`cd` ke folder `token-workshop/`, lalu deploy), kemudian ulangi bagian terminal 2 di 7.4 (`cd erc20/web`, `npm run use:local`, `npm run dev`).
3. Di terminal 3 dan 4, hentikan server dengan `Ctrl+C`, lalu jalankan `npm run use:local` dan `npm run dev` lagi. Terminal ini masih berada di folder `web/` masing-masing.
4. Kalau memakai MetaMask, hapus data aktivitas lama (lihat baris MetaMask di [Kalau error](#kalau-error)).

---

## Kalau error

**Instalasi dan terminal**

| Gejala | Yang dicoba |
| --- | --- |
| `forge: command not found` atau `foundryup: command not found` | macOS/Linux: cek dulu `grep foundry ~/.zshrc` (zsh) atau `grep foundry ~/.bashrc` (bash). Kalau kosong, jalankan `echo 'export PATH="$HOME/.foundry/bin:$PATH"' >> ~/.zshrc` (atau `~/.bashrc` untuk bash). Buka terminal baru, lalu jalankan `foundryup` sampai selesai. Windows: lihat baris berikutnya |
| Windows: `'forge' is not recognized` atau `forge: command not found` | Terminal atau VS Code dibuka sebelum instalasi selesai. Tutup semua terminal **dan semua jendela VS Code**, lalu buka lagi. Cek dengan `ls ~/.foundry/bin` di Git Bash: harus ada `forge.exe`. Kalau tidak ada, atau ada tapi tetap tidak dikenali, jalankan ulang blok Foundry di PowerShell (Langkah 0, Windows nomor 3) |
| Mac: `xcrun: error: invalid active developer path` | Command Line Tools rusak setelah update macOS. Jalankan `xcode-select --install`, tunggu selesai, lalu buka terminal baru |
| `node: command not found`, atau versi Node di bawah 22.12 | Ulangi bagian Node.js di Langkah 0. Di Ubuntu, jangan memakai `apt install nodejs` |
| `npm install` menampilkan `EBADENGINE` | Node terlalu tua. Perbarui ke LTS, hapus folder `node_modules`, lalu `npm install` lagi |
| `slither: command not found` | Jalankan `uv tool update-shell`, lalu buka terminal baru |
| `pip` menolak dengan `externally-managed-environment` | Jangan pakai `pip`. Pasang lewat `uv tool install --python 3.13 slither-analyzer` |
| Windows: mengetik `python` membuka Microsoft Store | Tidak masalah: uv tidak butuh Python sistem. Kalau ingin mematikannya: Start → **Manage app execution aliases** → matikan alias Python |
| Windows: perintah dengan `\` di akhir baris atau `$(...)` gagal | Kamu memakai PowerShell atau Command Prompt. Buka **Git Bash** |
| Windows: `npm.ps1 cannot be loaded because running scripts is disabled` | Kamu sedang di PowerShell. Buka **Git Bash** (lihat aturan terminal di [Langkah 0, Windows](#windows)) |
| Windows: prompt password keystore macet | Pakai Git Bash di terminal VS Code atau Windows Terminal. Alternatif: awali perintah dengan `winpty`, misalnya `winpty cast wallet address --account deployer`. `winpty` tidak bisa dipakai di dalam `$(...)`: ganti `$(cast wallet address --account deployer)` dengan alamat deployer yang kamu catat di Langkah 0.5 |
| Mac: `zsh: command not found: #` | Ada komentar ikut tersalin. Abaikan, atau jalankan `echo 'setopt interactivecomments' >> ~/.zshrc` lalu buka terminal baru |

**Compile, test, dan deploy**

| Gejala | Yang dicoba |
| --- | --- |
| `Source "@openzeppelin/..." not found` | Isi `lib/` (Langkah 1.1). Pastikan perintah dijalankan dari dalam folder token |
| `SEPOLIA_RPC_URL` tidak ditemukan | Pastikan `.env` ada di folder token yang sedang dipakai (Langkah 6.1) |
| `insufficient funds` | Cek saldo, ambil lagi dari faucet |
| `out of gas` atau gas terlalu kecil | Pastikan ada `--skip-simulation`. Tambahkan `--gas-estimate-multiplier 200` |
| RPC timeout atau ditolak | Ganti `SEPOLIA_RPC_URL` di `.env` ke `https://sepolia.drpc.org` |
| Verifikasi gagal | Tunggu sebentar lalu `forge verify-contract` (Langkah 6.4). Alternatif: `--verifier sourcify` |
| Verifikasi gagal dengan `Invalid API Key` | `ETHERSCAN_API_KEY` di `.env` masih `isi_api_key_kamu` |
| `OwnableUnauthorizedAccount` | Kamu memanggil dengan wallet yang bukan pemilik |
| Slither gagal menganalisis | Pastikan `forge build` berhasil lebih dulu, dan `forge` dikenali di terminal yang sama |

**UI dan MetaMask**

| Gejala | Yang dicoba |
| --- | --- |
| UI: "Alamat contract belum diatur" | Jalankan `npm run use:local` atau `use:sepolia`, lalu jalankan ulang `npm run dev` |
| UI: "Tidak ada contract di …" | Anvil dijalankan ulang: ikuti Langkah 7.7. Atau `web/.env.local` masih berisi `VITE_RPC_URL` Sepolia: hapus barisnya, lalu jalankan ulang `npm run dev` |
| UI: `vite: not found` atau `command not found` | `npm install` belum dijalankan di folder `web/` itu |
| UI: `Port 4020 is already in use` (atau 4721, 4155) | `npm run dev` untuk folder yang sama sudah berjalan di terminal lain. Pakai yang itu, atau hentikan dengan `Ctrl+C` |
| Windows: `listen EACCES: permission denied` saat `npm run dev` | Port dipesan Windows (Hyper-V, WSL, atau Docker). Cek di PowerShell: `netsh interface ipv4 show excludedportrange protocol=tcp`. Jalankan dengan port lain, misalnya `npm run dev -- --port 5173`, atau restart komputer (rentang port yang dipesan bisa berubah) |
| `anvil`: `Address already in use` | Anvil lain masih berjalan. Cari prosesnya: macOS/Linux `lsof -nP -iTCP:8545 -sTCP:LISTEN` lalu `kill PID`. Windows (Git Bash): `netstat -ano \| findstr :8545` lalu `taskkill //PID PID //F` (garis miring dobel di Git Bash). Di PowerShell: `Stop-Process -Id PID -Force` |
| UI di Sepolia tidak bisa membaca data | Tambahkan `VITE_RPC_URL=https://sepolia.drpc.org` ke `web/.env.local`, lalu jalankan ulang `npm run dev`. Hapus lagi baris itu sebelum kembali ke Anvil (Langkah 6.5) |
| WSL: UI atau Anvil tidak bisa dibuka dari browser Windows | Ikuti nomor 5 di bagian WSL (Langkah 0): `anvil --host 0.0.0.0`, tambahkan `VITE_RPC_URL=http://IP_WSL:8545` ke `web/.env.local`, lalu `npm run dev -- --host` dan buka `http://IP_WSL:4020` |
| MetaMask: `nonce too high` atau transaksi macet setelah Anvil di-restart | Saat jaringan Anvil terpilih: Settings → **Developer tools** → **Delete activity and nonce data**. Di versi lama: Settings → Advanced → **Clear activity tab data** |
| MetaMask tidak menampilkan Sepolia | Menu → Networks → aktifkan **Show test networks** |

---

## Latihan lanjutan

- [ ] Tambahkan `ERC20Burnable` ke token, tulis test-nya, lalu tambahkan tile **Burn** di `erc20/web/src/App.tsx`.
- [ ] Unggah gambar ke IPFS, ganti `image` di metadata menjadi `ipfs://CID_GAMBAR/...`, unggah metadata-nya, lalu mint NFT dengan URI asli lewat pilihan **URI sendiri** di UI ERC-721.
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
