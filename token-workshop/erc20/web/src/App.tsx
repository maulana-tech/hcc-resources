import { ArrowDownLeft, ArrowUpRight, PlusCircle } from "lucide-react";
import { useState } from "react";
import { type Address, maxUint256 } from "viem";
import { abi } from "./abi";
import { contractAddress, fromBlock, isLocal } from "./lib/chain";
import { asAddress, formatAmount, parseAmount, sameAddress, shortAddress } from "./lib/format";
import { useRead, useWallet } from "./lib/wallet";
import { AddressText, Code, ContractGate, Field, Notice, PageHeader, Practice, Stat, TextInput, Tile, TxForm } from "./ui/components";
import { Shell } from "./ui/Shell";
import { buttonSecondary } from "./ui/styles";

const DEPLOY = isLocal
  ? "forge script script/DeployToken.s.sol --rpc-url localhost \\\n  --broadcast --unlocked --sender 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266"
  : "forge script script/DeployToken.s.sol --rpc-url sepolia --account deployer \\\n  --skip-simulation --broadcast --verify --verifier etherscan";

export function App() {
  return (
    <Shell standard="erc20">
      <ContractGate deployCommand={DEPLOY}>
        <TokenPage address={contractAddress!} />
      </ContractGate>
    </Shell>
  );
}

type TokenInfo = { name: string; symbol: string; decimals: number; totalSupply: bigint; maxSupply: bigint; owner: Address };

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
  const { send } = useWallet();
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");
  const toAddr = asAddress(to);
  const value = parseAmount(amount, token.decimals);

  return (
    <Tile title="Kirim token" action={<ArrowUpRight className="size-4 text-(--dash-ash)" aria-hidden />}>
      <TxForm
        submitLabel="Kirim"
        disabled={!toAddr || value === undefined}
        footer={<Code>transfer(to, amount)</Code>}
        onSubmit={async () => {
          if (!toAddr || value === undefined) return;
          const ok = await send({
            label: `Kirim ${amount} ${token.symbol} ke ${shortAddress(toAddr)}`,
            address,
            abi,
            functionName: "transfer",
            args: [toAddr, value],
          });
          if (ok) setAmount("");
        }}
      >
        <Field label="Alamat penerima">{(id) => <TextInput id={id} value={to} onChange={(e) => setTo(e.target.value)} placeholder="0x…" />}</Field>
        <Field label={`Jumlah (${token.symbol})`}>
          {(id) => <TextInput id={id} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="10" inputMode="decimal" />}
        </Field>
      </TxForm>
    </Tile>
  );
}

function ApproveTile({ token, address }: { token: TokenInfo; address: Address }) {
  const { send, account, publicClient } = useWallet();
  const [spender, setSpender] = useState("");
  const [amount, setAmount] = useState("");
  const [unlimited, setUnlimited] = useState(false);
  const spenderAddr = asAddress(spender);
  const value = unlimited ? maxUint256 : parseAmount(amount, token.decimals);

  const allowance = useRead(
    async () =>
      account && spenderAddr ? publicClient.readContract({ address, abi, functionName: "allowance", args: [account, spenderAddr] }) : undefined,
    [account, spenderAddr, address],
  );

  const approve = (v: bigint, label: string) =>
    spenderAddr ? send({ label, address, abi, functionName: "approve", args: [spenderAddr, v] }) : Promise.resolve(false);

  return (
    <Tile title="Beri izin (approve)">
      <TxForm
        submitLabel="Approve"
        disabled={!spenderAddr || value === undefined}
        footer={<Code>approve(spender, amount)</Code>}
        onSubmit={() =>
          approve(value!, unlimited ? `Izin UNLIMITED untuk ${shortAddress(spender)}` : `Izinkan ${shortAddress(spender)} memakai ${amount} ${token.symbol}`)
        }
      >
        <Field label="Spender (yang diberi izin)">
          {(id) => <TextInput id={id} value={spender} onChange={(e) => setSpender(e.target.value)} placeholder="0x…" />}
        </Field>
        <Field label={`Batas izin (${token.symbol})`}>
          {(id) => (
            <TextInput id={id} value={unlimited ? "∞" : amount} disabled={unlimited} onChange={(e) => setAmount(e.target.value)} placeholder="10" inputMode="decimal" />
          )}
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={unlimited} onChange={(e) => setUnlimited(e.target.checked)} /> Izin unlimited (type(uint256).max)
        </label>
        {unlimited ? <Notice tone="warn">Izin unlimited tidak pernah berkurang. Kalau spender diretas, seluruh saldomu bisa dikuras.</Notice> : null}
        {spenderAddr && account ? (
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span>
              <span className="text-(--dash-ash)">allowance sekarang: </span>
              <strong className="tabular-nums">
                {allowance.data === undefined ? "…" : allowance.data === maxUint256 ? "∞ (unlimited)" : `${formatAmount(allowance.data, token.decimals)} ${token.symbol}`}
              </strong>
            </span>
            {allowance.data ? (
              <button type="button" className="cursor-pointer text-xs font-semibold text-(--err) underline-offset-2 hover:underline" onClick={() => void approve(0n, `Cabut izin ${shortAddress(spender)}`)}>
                Cabut izin (approve 0)
              </button>
            ) : null}
          </div>
        ) : null}
      </TxForm>
    </Tile>
  );
}

function SpendTile({ token, address }: { token: TokenInfo; address: Address }) {
  const { send, account, publicClient } = useWallet();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");
  const fromAddr = asAddress(from);
  const toAddr = asAddress(to);
  const value = parseAmount(amount, token.decimals);

  const allowance = useRead(
    async () => (account && fromAddr ? publicClient.readContract({ address, abi, functionName: "allowance", args: [fromAddr, account] }) : undefined),
    [account, fromAddr, address],
  );

  return (
    <Tile title="Pakai izin (transferFrom)" action={<ArrowDownLeft className="size-4 text-(--dash-ash)" aria-hidden />}>
      <p className="mb-3 text-sm leading-6 text-(--dash-ash)">Sebagai spender, pindahkan token milik orang yang sudah memberi izin kepadamu.</p>
      <TxForm
        submitLabel="Pindahkan"
        disabled={!fromAddr || !toAddr || value === undefined}
        footer={<Code>transferFrom(from, to, amount)</Code>}
        onSubmit={async () => {
          if (!fromAddr || !toAddr || value === undefined) return;
          const ok = await send({
            label: `transferFrom ${amount} ${token.symbol} dari ${shortAddress(fromAddr)}`,
            address,
            abi,
            functionName: "transferFrom",
            args: [fromAddr, toAddr, value],
          });
          if (ok) setAmount("");
        }}
      >
        <Field
          label="Dari (pemilik token)"
          hint={
            fromAddr && account
              ? `Izin untukmu: ${allowance.data === undefined ? "…" : allowance.data === maxUint256 ? "∞" : `${formatAmount(allowance.data, token.decimals)} ${token.symbol}`}`
              : undefined
          }
        >
          {(id) => <TextInput id={id} value={from} onChange={(e) => setFrom(e.target.value)} placeholder="0x…" />}
        </Field>
        <Field label="Ke">{(id) => <TextInput id={id} value={to} onChange={(e) => setTo(e.target.value)} placeholder="0x…" />}</Field>
        <Field label={`Jumlah (${token.symbol})`}>
          {(id) => <TextInput id={id} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="5" inputMode="decimal" />}
        </Field>
      </TxForm>
    </Tile>
  );
}

function MintTile({ token, address, isOwner }: { token: TokenInfo; address: Address; isOwner: boolean }) {
  const { send, account } = useWallet();
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");
  const toAddr = asAddress(to) ?? (to === "" ? account : undefined);
  const value = parseAmount(amount, token.decimals);
  const left = token.maxSupply - token.totalSupply;

  return (
    <Tile title="Mint (khusus owner)">
      {account && !isOwner ? (
        <div className="mb-3">
          <Notice tone="warn">
            Akun ini bukan owner. Silakan coba: transaksi akan ditolak dengan <Code>OwnableUnauthorizedAccount</Code>, karena{" "}
            <Code>mint</Code> memakai <Code>onlyOwner</Code>.
          </Notice>
        </div>
      ) : null}
      <TxForm
        submitLabel="Mint"
        disabled={!toAddr || value === undefined}
        footer={<Code>mint(to, amount)</Code>}
        onSubmit={async () => {
          if (!toAddr || value === undefined) return;
          const ok = await send({ label: `Mint ${amount} ${token.symbol}`, address, abi, functionName: "mint", args: [toAddr, value] });
          if (ok) setAmount("");
        }}
      >
        <Field label="Penerima" hint="Kosongkan untuk mint ke akunmu sendiri.">
          {(id) => <TextInput id={id} value={to} onChange={(e) => setTo(e.target.value)} placeholder={account ?? "0x…"} />}
        </Field>
        <Field label={`Jumlah (${token.symbol})`} hint={`Sisa kuota: ${formatAmount(left, token.decimals)} ${token.symbol}. Lebih dari itu → MaxSupplyExceeded.`}>
          {(id) => <TextInput id={id} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="1000" inputMode="decimal" />}
        </Field>
      </TxForm>
    </Tile>
  );
}

type Activity = { key: string; kind: "Transfer" | "Approval"; block: bigint; from: Address; to: Address; value: bigint };

function ActivityTile({ token, address }: { token: TokenInfo; address: Address }) {
  const { publicClient, account } = useWallet();
  const activity = useRead<Activity[]>(async () => {
    const [transfers, approvals] = await Promise.all([
      publicClient.getContractEvents({ address, abi, eventName: "Transfer", fromBlock }),
      publicClient.getContractEvents({ address, abi, eventName: "Approval", fromBlock }),
    ]);
    const rows: Activity[] = [
      ...transfers.map((l) => ({ key: `${l.transactionHash}-${l.logIndex}`, kind: "Transfer" as const, block: l.blockNumber, from: l.args.from!, to: l.args.to!, value: l.args.value! })),
      ...approvals.map((l) => ({ key: `${l.transactionHash}-${l.logIndex}`, kind: "Approval" as const, block: l.blockNumber, from: l.args.owner!, to: l.args.spender!, value: l.args.value! })),
    ];
    return rows.sort((a, b) => Number(b.block - a.block)).slice(0, 12);
  }, [address]);

  const zero = "0x0000000000000000000000000000000000000000";
  const label = (a: Address) => (a === zero ? "0x0 (mint)" : sameAddress(a, account) ? "kamu" : shortAddress(a));

  return (
    <Tile title="Riwayat event" className="lg:col-span-3">
      {activity.data?.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead className="text-xs text-(--dash-ash)">
              <tr className="border-b border-(--dash-line)">
                <th className="py-2 pr-4 font-semibold">Blok</th>
                <th className="py-2 pr-4 font-semibold">Event</th>
                <th className="py-2 pr-4 font-semibold">Dari / owner</th>
                <th className="py-2 pr-4 font-semibold">Ke / spender</th>
                <th className="py-2 text-right font-semibold">Jumlah</th>
              </tr>
            </thead>
            <tbody>
              {activity.data.map((r) => (
                <tr key={r.key} className="border-b border-(--dash-line) last:border-0">
                  <td className="py-2.5 pr-4 font-mono text-xs text-(--dash-ash)">{r.block.toString()}</td>
                  <td className="py-2.5 pr-4">
                    <span className={`font-semibold ${r.kind === "Approval" ? "text-(--signal-ink)" : ""}`}>{r.kind}</span>
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-xs">{label(r.from)}</td>
                  <td className="py-2.5 pr-4 font-mono text-xs">{label(r.to)}</td>
                  <td className="py-2.5 text-right tabular-nums">
                    {r.kind === "Approval" && r.value === maxUint256 ? "∞" : formatAmount(r.value, token.decimals)} {token.symbol}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-sm text-(--dash-ash)">{activity.error ?? (activity.loading ? "Membaca event…" : "Belum ada event.")}</p>
      )}
      <p className="mt-3 text-xs text-(--dash-ash)">
        Dibaca dari log <Code>Transfer</Code> dan <Code>Approval</Code> yang dipancarkan contract, mulai blok {fromBlock.toString()}.
      </p>
    </Tile>
  );
}
