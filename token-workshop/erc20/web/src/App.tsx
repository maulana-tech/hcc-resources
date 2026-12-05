import { PlusCircle } from "lucide-react";
import { useState } from "react";
import { type Address, maxUint256 } from "viem";
import { abi } from "./abi";
import { contractAddress, fromBlock, isLocal } from "./lib/chain";
import { formatAmount, readAddress, readAmount, sameAddress, shortAddress } from "./lib/format";
import { useRead, useWallet } from "./lib/wallet";
import {
  AddressField,
  type AddressSuggestion,
  AddressText,
  AmountField,
  Code,
  ContractGate,
  EventLog,
  type EventRow,
  Field,
  firstBlocker,
  knownName,
  Notice,
  PageHeader,
  Practice,
  Segmented,
  Stat,
  Tile,
  TxForm,
} from "./ui/components";
import { Shell } from "./ui/Shell";
import { buttonSecondary, inset } from "./ui/styles";

const DEPLOY = isLocal
  ? "forge script script/DeployToken.s.sol --rpc-url localhost \\\n  --broadcast --unlocked --sender 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266"
  : "forge script script/DeployToken.s.sol --rpc-url sepolia --account deployer \\\n  --skip-simulation --broadcast --verify --verifier etherscan";

const DEV_HINTS = {
  0: "owner · pegang suplai awal",
  1: "bukan owner · coba Mint (ditolak)",
  2: "spender untuk latihan approve",
};

export function App() {
  return (
    <Shell standard="erc20" devHints={DEV_HINTS}>
      <ContractGate deployCommand={DEPLOY}>
        <TokenPage address={contractAddress!} />
      </ContractGate>
    </Shell>
  );
}

type TokenInfo = { name: string; symbol: string; decimals: number; totalSupply: bigint; maxSupply: bigint; owner: Address };

/**
 * useRead yang hanya mengembalikan data milik `key` saat ini.
 * useRead menyimpan data lama selama memuat ulang; tanpa ini, mengganti alamat
 * sempat menampilkan angka milik alamat sebelumnya.
 */
function useReadFor<T>(key: string, read: () => Promise<T>, deps: readonly unknown[]) {
  const r = useRead(async () => ({ key, data: await read() }), [key, ...deps]);
  return r.data?.key === key ? r.data.data : undefined;
}

/** Nama yang mudah dibaca untuk alamat di tampilan (bukan di kolom input). */
const nameOf = (a: Address, account?: Address) => knownName(a, account) ?? shortAddress(a);

const allowanceText = (v: bigint | undefined, token: TokenInfo) =>
  v === undefined ? "…" : v === maxUint256 ? "∞ (unlimited)" : `${formatAmount(v, token.decimals)} ${token.symbol}`;

function TokenPage({ address }: { address: Address }) {
  const { publicClient, account } = useWallet();
  const c = { address, abi } as const;

  const info = useRead<TokenInfo>(async () => {
    const [name, symbol, decimals, totalSupply, maxSupply, owner] = await Promise.all([
      publicClient.readContract({ ...c, functionName: "name" }),
      publicClient.readContract({ ...c, functionName: "symbol" }),
      publicClient.readContract({ ...c, functionName: "decimals" }),
      publicClient.readContract({ ...c, functionName: "totalSupply" }),
      publicClient.readContract({ ...c, functionName: "MAX_SUPPLY" }),
      publicClient.readContract({ ...c, functionName: "owner" }),
    ]);
    return { name, symbol, decimals, totalSupply, maxSupply, owner };
  }, [address]);

  const t = info.data;
  if (!t) return <p className="text-sm text-(--dash-ash)">{info.error ?? "Membaca contract…"}</p>;
  const isOwner = sameAddress(account, t.owner);

  return (
    <>
      <PageHeader eyebrow="ERC-20 · Fungible token" title={`${t.name} (${t.symbol})`}>
        <p className="max-w-2xl text-sm leading-6 text-(--dash-ash)">
          Setiap token setara dan bisa dipecah sampai {t.decimals} desimal, seperti uang. Contract ini mewarisi{" "}
          <Code>ERC20</Code> dan <Code>Ownable</Code> dari OpenZeppelin, dengan batas suplai <Code>MAX_SUPPLY</Code>.
        </p>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <span className="inline-flex items-center gap-2">
            <span className="text-(--dash-ash)">Contract</span> <AddressText value={address} />
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="text-(--dash-ash)">Owner</span> <AddressText value={t.owner} />
          </span>
        </div>
      </PageHeader>

      <div className="ledger lg:grid-cols-3">
        <BalanceTile token={t} address={address} />
        <SupplyTile token={t} />
        <TransferTile token={t} address={address} />
        <ApproveTile token={t} address={address} />
        <SpendTile token={t} address={address} />
        <MintTile token={t} address={address} isOwner={isOwner} />
        <Practice
          className="lg:col-span-2"
          items={[
            {
              try: <>Pakai akun kedua ({isLocal ? "Anvil #1" : "wallet lain"}), lalu coba Mint.</>,
              expect: <>Ditolak dengan <Code>OwnableUnauthorizedAccount</Code>: inilah access control dengan <Code>onlyOwner</Code>.</>,
            },
            {
              try: <>Sebagai owner, approve {isLocal ? "Anvil #2" : "akun kedua"} sebesar 10. Ganti ke akun itu dan transferFrom 4 token.</>,
              expect: <>Berhasil, dan izinnya tersisa 6. Coba pindahkan 7: ditolak dengan <Code>ERC20InsufficientAllowance</Code>.</>,
            },
            {
              try: <>Kembali ke owner, klik “Cabut izin (approve 0)”.</>,
              expect: <>Event <Code>Approval</Code> baru dengan jumlah 0 muncul di riwayat. Begitu cara revoke.cash bekerja.</>,
            },
            {
              try: <>Mint melebihi sisa kuota.</>,
              expect: <>Simulasi gagal dengan <Code>MaxSupplyExceeded</Code> sebelum gas terpakai.</>,
            },
          ]}
        />
        <ActivityTile token={t} address={address} />
      </div>
    </>
  );
}

function BalanceTile({ token, address }: { token: TokenInfo; address: Address }) {
  const { publicClient, account, connection } = useWallet();
  const balance = useRead(
    async () => (account ? publicClient.readContract({ address, abi, functionName: "balanceOf", args: [account] }) : undefined),
    [account, address],
  );

  const addToWallet = () =>
    window.ethereum?.request({
      method: "wallet_watchAsset",
      params: { type: "ERC20", options: { address, symbol: token.symbol, decimals: token.decimals } },
    });

  return (
    <Tile
      title="Saldo kamu"
      className="lg:col-span-2"
      action={
        connection?.kind === "injected" ? (
          <button type="button" className={buttonSecondary} onClick={() => void addToWallet()}>
            <PlusCircle aria-hidden /> Tambah ke wallet
          </button>
        ) : null
      }
    >
      {account ? (
        <>
          <p className="big-number" aria-live="polite">
            {balance.data === undefined ? "—" : formatAmount(balance.data, token.decimals)}{" "}
            <span className="text-[0.45em] text-(--dash-ash)">{token.symbol}</span>
          </p>
          <p className="mt-3 font-mono text-xs text-(--dash-ash)">
            balanceOf({shortAddress(account)}) → {balance.data?.toString() ?? "…"}
          </p>
          <p className="mt-1 text-xs text-(--dash-ash)">Angka mentah di contract: dibagi 10^{token.decimals} untuk ditampilkan.</p>
        </>
      ) : (
        <>
          <p className="big-number text-(--dash-fg)/25">••• {token.symbol}</p>
          <p className="mt-3 max-w-md text-sm leading-6 text-(--dash-ash)">
            Hubungkan wallet untuk melihat saldo. {isLocal ? "Di Anvil, pilih “Anvil #0 · deployer” yang memegang suplai awal." : null}
          </p>
        </>
      )}
    </Tile>
  );
}

function SupplyTile({ token }: { token: TokenInfo }) {
  const pct = Number((token.totalSupply * 10_000n) / token.maxSupply) / 100;
  return (
    <Tile title="Suplai">
      <div className="grid gap-4">
        <Stat label="totalSupply()" value={`${formatAmount(token.totalSupply, token.decimals)} ${token.symbol}`} />
        <div>
          <div className="h-2 overflow-hidden bg-(--dash-tint)" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full bg-(--signal)" style={{ width: `${Math.min(pct, 100)}%` }} />
          </div>
          <p className="mt-1.5 text-xs text-(--dash-ash)">{pct.toLocaleString("id-ID")}% dari batas</p>
        </div>
        <Stat label="MAX_SUPPLY" value={`${formatAmount(token.maxSupply, token.decimals)} ${token.symbol}`} />
      </div>
    </Tile>
  );
}

function TransferTile({ token, address }: { token: TokenInfo; address: Address }) {
  const { send, account, publicClient } = useWallet();
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");
  const toAddr = readAddress(to).address;
  const value = readAmount(amount, token.decimals).value;
  const balance = useReadFor(
    account ?? "",
    async () => (account ? publicClient.readContract({ address, abi, functionName: "balanceOf", args: [account] }) : undefined),
    [address],
  );

  return (
    <Tile title="Kirim token">
      <TxForm
        submitLabel="Kirim"
        call="transfer(to, amount)"
        blocker={firstBlocker([
          [!to, "Isi alamat penerima"],
          [!toAddr, "Alamat penerima belum valid"],
          [!amount, "Isi jumlah"],
          [value === undefined, "Jumlah belum valid"],
        ])}
        onSubmit={async () => {
          if (!toAddr || value === undefined) return;
          const ok = await send({
            label: `Kirim ${formatAmount(value, token.decimals)} ${token.symbol} ke ${nameOf(toAddr, account)}`,
            address,
            abi,
            functionName: "transfer",
            args: [toAddr, value],
          });
          if (ok) setAmount("");
        }}
      >
        <AddressField label="Alamat penerima" value={to} onChange={setTo} warnSelf />
        <AmountField
          label="Jumlah yang dikirim"
          value={amount}
          onChange={setAmount}
          unit={token.symbol}
          decimals={token.decimals}
          max={balance}
          maxLabel="Saldo"
          overMaxWarning={
            <>
              Melebihi saldo: transaksi akan ditolak (<Code>ERC20InsufficientBalance</Code>)
            </>
          }
        />
      </TxForm>
    </Tile>
  );
}

type ApproveMode = "amount" | "unlimited";

function ApproveTile({ token, address }: { token: TokenInfo; address: Address }) {
  const { send, account, publicClient } = useWallet();
  const [spender, setSpender] = useState("");
  const [amount, setAmount] = useState("");
  const [mode, setMode] = useState<ApproveMode>("amount");
  const spenderAddr = readAddress(spender).address;
  const unlimited = mode === "unlimited";
  const value = unlimited ? maxUint256 : readAmount(amount, token.decimals).value;

  const allowance = useReadFor(
    `${account}-${spenderAddr}`,
    async () =>
      account && spenderAddr ? publicClient.readContract({ address, abi, functionName: "allowance", args: [account, spenderAddr] }) : undefined,
    [address],
  );

  const approve = (v: bigint, label: string) =>
    spenderAddr ? send({ label, address, abi, functionName: "approve", args: [spenderAddr, v] }) : Promise.resolve(false);

  return (
    <Tile title="Beri izin (approve)">
      <TxForm
        submitLabel="Approve"
        call="approve(spender, amount)"
        blocker={firstBlocker([
          [!spender, "Isi alamat spender"],
          [!spenderAddr, "Alamat spender belum valid"],
          [!unlimited && !amount, "Isi batas izin"],
          [value === undefined, "Batas izin belum valid"],
        ])}
        onSubmit={() =>
          approve(
            value!,
            unlimited
              ? `Izin UNLIMITED untuk ${nameOf(spenderAddr!, account)}`
              : `Izinkan ${nameOf(spenderAddr!, account)} memakai ${formatAmount(value!, token.decimals)} ${token.symbol}`,
          )
        }
      >
        <AddressField label="Spender (yang diberi izin)" value={spender} onChange={setSpender} />
        <Field group label="Jenis izin">
          {(_id, a11y) => (
            <Segmented<ApproveMode>
              aria-labelledby={a11y.labelId}
              value={mode}
              onChange={setMode}
              options={[
                { value: "amount", label: "Jumlah tertentu" },
                { value: "unlimited", label: "Unlimited ∞" },
              ]}
            />
          )}
        </Field>
        {unlimited ? (
          <Notice tone="warn">
            Izin unlimited memakai <Code>type(uint256).max</Code> dan tidak pernah berkurang. Kalau spender diretas, seluruh saldomu bisa dikuras.
          </Notice>
        ) : (
          <AmountField label="Batas izin" value={amount} onChange={setAmount} unit={token.symbol} decimals={token.decimals} />
        )}
      </TxForm>
      {spenderAddr && account ? (
        <div className={`${inset} mt-4 grid gap-3 px-3 py-3`}>
          <p className="text-sm">
            <span className="text-(--dash-ash)">Izin sekarang untuk {nameOf(spenderAddr, account)}: </span>
            <strong className="tabular-nums">{allowanceText(allowance, token)}</strong>
          </p>
          <TxForm
            submitLabel="Cabut izin (approve 0)"
            tone="danger"
            call="approve(spender, 0)"
            blocker={firstBlocker([
              [allowance === undefined, "Memeriksa izin…"],
              [allowance === 0n, "Izin sudah 0"],
            ])}
            onSubmit={() => approve(0n, `Cabut izin ${nameOf(spenderAddr, account)}`)}
          />
        </div>
      ) : null}
    </Tile>
  );
}

function SpendTile({ token, address }: { token: TokenInfo; address: Address }) {
  const { send, account, publicClient } = useWallet();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");
  const fromAddr = readAddress(from).address;
  const toAddr = readAddress(to).address;
  const value = readAmount(amount, token.decimals).value;

  const allowance = useReadFor(
    `${fromAddr}-${account}`,
    async () => (account && fromAddr ? publicClient.readContract({ address, abi, functionName: "allowance", args: [fromAddr, account] }) : undefined),
    [address],
  );

  // Siapa saja yang izinnya ke akun ini masih di atas 0. Pemilik dicari dari event Approval,
  // lalu sisa izinnya dibaca ulang dengan allowance(): transferFrom mengurangi izin tanpa event Approval baru.
  const grants = useReadFor(
    account ?? "",
    async () => {
      if (!account) return [];
      const logs = await publicClient.getContractEvents({ address, abi, eventName: "Approval", args: { spender: account }, fromBlock });
      const owners = [...new Set(logs.map((l) => l.args.owner).filter((o): o is Address => !!o))];
      const current = await Promise.all(
        owners.map(async (owner) => ({
          owner,
          value: await publicClient.readContract({ address, abi, functionName: "allowance", args: [owner, account] }),
        })),
      );
      return current.filter((g) => g.value > 0n);
    },
    [address],
  );

  const suggestions: AddressSuggestion[] = (grants ?? []).map((g) => ({
    label: nameOf(g.owner, account),
    address: g.owner,
    sub: `izin ${allowanceText(g.value, token)}`,
  }));

  const fromHint = !account
    ? undefined
    : grants === undefined
      ? "Mencari siapa yang memberi izin ke akun ini…"
      : grants.length === 0
        ? "Belum ada yang memberi izin ke akun ini. Minta owner approve dulu di tile sebelah."
        : `Sudah memberi izin ke akun ini: ${grants.map((g) => `${nameOf(g.owner, account)} (${allowanceText(g.value, token)})`).join(", ")}`;

  const unlimited = allowance === maxUint256;

  return (
    <Tile title="Pakai izin (transferFrom)">
      <p className="mb-3 text-sm leading-6 text-(--dash-ash)">Sebagai spender, pindahkan token milik orang yang sudah memberi izin kepadamu.</p>
      <TxForm
        submitLabel="Pindahkan"
        call="transferFrom(from, to, amount)"
        blocker={firstBlocker([
          [!from, "Isi alamat pemilik token"],
          [!fromAddr, "Alamat pemilik belum valid"],
          [!to, "Isi alamat penerima"],
          [!toAddr, "Alamat penerima belum valid"],
          [!amount, "Isi jumlah"],
          [value === undefined, "Jumlah belum valid"],
        ])}
        onSubmit={async () => {
          if (!fromAddr || !toAddr || value === undefined) return;
          const ok = await send({
            label: `transferFrom ${formatAmount(value, token.decimals)} ${token.symbol} dari ${nameOf(fromAddr, account)}`,
            address,
            abi,
            functionName: "transferFrom",
            args: [fromAddr, toAddr, value],
          });
          if (ok) setAmount("");
        }}
      >
        <AddressField label="Dari (pemilik token)" value={from} onChange={setFrom} suggestions={suggestions} hint={fromHint} />
        <AddressField label="Ke (penerima)" value={to} onChange={setTo} />
        <AmountField
          label="Jumlah yang dipindahkan"
          value={amount}
          onChange={setAmount}
          unit={token.symbol}
          decimals={token.decimals}
          max={unlimited ? undefined : allowance}
          maxLabel="Izin untukmu"
          hint={unlimited ? "Izin untukmu: ∞ (unlimited)" : undefined}
          overMaxWarning={
            <>
              Melebihi izin: akan ditolak dengan <Code>ERC20InsufficientAllowance</Code>
            </>
          }
        />
      </TxForm>
    </Tile>
  );
}

function MintTile({ token, address, isOwner }: { token: TokenInfo; address: Address; isOwner: boolean }) {
  const { send, account } = useWallet();
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");
  const toAddr = to === "" ? account : readAddress(to).address;
  const value = readAmount(amount, token.decimals).value;
  const left = token.maxSupply - token.totalSupply;
  const willRevert = !!account && !isOwner;

  return (
    <Tile title="Mint (khusus owner)">
      {willRevert ? (
        <div className="mb-3">
          <Notice tone="warn">
            Akun ini bukan owner. Silakan coba: transaksi akan ditolak dengan <Code>OwnableUnauthorizedAccount</Code>, karena{" "}
            <Code>mint</Code> memakai <Code>onlyOwner</Code>.
          </Notice>
        </div>
      ) : null}
      <TxForm
        submitLabel={willRevert ? "Coba mint (akan ditolak)" : "Mint"}
        tone={willRevert ? "secondary" : "primary"}
        call="mint(to, amount)"
        blocker={firstBlocker([
          [!toAddr, "Alamat penerima belum valid"],
          [!amount, "Isi jumlah"],
          [value === undefined, "Jumlah belum valid"],
        ])}
        onSubmit={async () => {
          if (!toAddr || value === undefined) return;
          const ok = await send({
            label: `Mint ${formatAmount(value, token.decimals)} ${token.symbol} ke ${nameOf(toAddr, account)}`,
            address,
            abi,
            functionName: "mint",
            args: [toAddr, value],
          });
          if (ok) setAmount("");
        }}
      >
        <AddressField label="Penerima mint" value={to} onChange={setTo} emptyIsSelf />
        <AmountField
          label="Jumlah yang di-mint"
          value={amount}
          onChange={setAmount}
          unit={token.symbol}
          decimals={token.decimals}
          max={left}
          maxLabel="Sisa kuota"
          overMaxWarning={
            <>
              Melebihi sisa kuota → <Code>MaxSupplyExceeded</Code>
            </>
          }
        />
      </TxForm>
    </Tile>
  );
}

const ZERO = "0x0000000000000000000000000000000000000000";

function ActivityTile({ token, address }: { token: TokenInfo; address: Address }) {
  const { publicClient, account } = useWallet();
  const activity = useRead(async () => {
    const [transfers, approvals] = await Promise.all([
      publicClient.getContractEvents({ address, abi, eventName: "Transfer", fromBlock }),
      publicClient.getContractEvents({ address, abi, eventName: "Approval", fromBlock }),
    ]);
    const rows = [
      ...transfers.map((l) => ({ key: `${l.transactionHash}-${l.logIndex}`, kind: "Transfer" as const, block: l.blockNumber, index: l.logIndex, from: l.args.from!, to: l.args.to!, value: l.args.value! })),
      ...approvals.map((l) => ({ key: `${l.transactionHash}-${l.logIndex}`, kind: "Approval" as const, block: l.blockNumber, index: l.logIndex, from: l.args.owner!, to: l.args.spender!, value: l.args.value! })),
    ];
    return rows.sort((a, b) => Number(b.block - a.block) || b.index - a.index).slice(0, 12);
  }, [address]);

  const label = (a: Address) => (a === ZERO ? "0x0 (mint)" : sameAddress(a, account) ? "kamu" : nameOf(a));

  const rows: EventRow[] | undefined = activity.data?.map((r) => ({
    key: r.key,
    block: r.block,
    kind: r.kind,
    tone: r.kind === "Approval" ? "signal" : "default",
    from: <span title={r.from}>{label(r.from)}</span>,
    to: <span title={r.to}>{label(r.to)}</span>,
    detail: `${r.kind === "Approval" && r.value === maxUint256 ? "∞" : formatAmount(r.value, token.decimals)} ${token.symbol}`,
  }));

  return (
    <Tile title="Riwayat event" className="lg:col-span-3">
      <EventLog
        rows={rows}
        loading={activity.loading}
        error={activity.error}
        columns={{ from: "Dari / owner", to: "Ke / spender", detail: "Jumlah" }}
        empty="Belum ada event."
        footnote={
          <>
            Dibaca dari log <Code>Transfer</Code> dan <Code>Approval</Code> yang dipancarkan contract, mulai blok {fromBlock.toString()}.
          </>
        }
      />
    </Tile>
  );
}
