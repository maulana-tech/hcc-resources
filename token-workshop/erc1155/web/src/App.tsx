import { ShieldCheck, ShieldOff } from "lucide-react";
import { useState } from "react";
import type { Address, Hex } from "viem";
import { abi } from "./abi";
import { contractAddress, fromBlock, isLocal } from "./lib/chain";
import { readAddress, readAmount, sameAddress, shortAddress } from "./lib/format";
import { erc1155Uri, useMetadata } from "./lib/metadata";
import { useRead, useWallet } from "./lib/wallet";
import {
  AddressField,
  AddressText,
  AmountField,
  ChoiceCards,
  Code,
  ContractGate,
  EventLog,
  type EventRow,
  Field,
  firstBlocker,
  knownName,
  MetaThumb,
  Notice,
  PageHeader,
  Practice,
  StatusPill,
  Tile,
  TxForm,
} from "./ui/components";
import { Shell } from "./ui/Shell";

const DEPLOY = isLocal
  ? "forge script script/DeployItems.s.sol --rpc-url localhost \\\n  --broadcast --unlocked --sender 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266"
  : "ITEMS_URI=ipfs://CID/{id}.json forge script script/DeployItems.s.sol --rpc-url sepolia \\\n  --account deployer --skip-simulation --broadcast --verify --verifier etherscan";

const DEV_HINTS = { 0: "admin + minter", 1: "tanpa peran · coba mint (ditolak)", 2: "tanpa peran" };

export function App() {
  return (
    <Shell standard="erc1155" devHints={DEV_HINTS}>
      <ContractGate deployCommand={DEPLOY}>
        <ItemsPage address={contractAddress!} />
      </ContractGate>
    </Shell>
  );
}

type Info = { ticket: bigint; badge: bigint; minterRole: Hex; adminRole: Hex; uri: string };
type Item = { id: bigint; label: string; uri: string };
type Roles = { admin: boolean; minter: boolean };
type Balances = Map<bigint, bigint>;

function ItemsPage({ address }: { address: Address }) {
  const { publicClient, account } = useWallet();
  const c = { address, abi } as const;

  const info = useRead<Info>(async () => {
    const [ticket, badge, minterRole, adminRole] = await Promise.all([
      publicClient.readContract({ ...c, functionName: "TICKET" }),
      publicClient.readContract({ ...c, functionName: "BADGE" }),
      publicClient.readContract({ ...c, functionName: "MINTER_ROLE" }),
      publicClient.readContract({ ...c, functionName: "DEFAULT_ADMIN_ROLE" }),
    ]);
    const uri = await publicClient.readContract({ ...c, functionName: "uri", args: [ticket] });
    return { ticket, badge, minterRole, adminRole, uri };
  }, [address]);

  // Hasil baca menyimpan akunnya, supaya saat ganti akun data akun lama tidak sempat tampil.
  const roles = useRead(async () => {
    if (!account || !info.data) return undefined;
    const [admin, minter] = await Promise.all([
      publicClient.readContract({ ...c, functionName: "hasRole", args: [info.data.adminRole, account] }),
      publicClient.readContract({ ...c, functionName: "hasRole", args: [info.data.minterRole, account] }),
    ]);
    return { account, admin, minter };
  }, [account, info.data?.minterRole]);

  const balances = useRead(async () => {
    if (!account || !info.data) return undefined;
    const ids = [info.data.ticket, info.data.badge];
    const values = await publicClient.readContract({ ...c, functionName: "balanceOfBatch", args: [ids.map(() => account), ids] });
    return { account, map: new Map(ids.map((id, k) => [id, values[k]])) as Balances };
  }, [account, address, info.data?.ticket]);

  const i = info.data;
  if (!i) return <p className="text-sm text-(--dash-ash)">{info.error ?? "Membaca contract…"}</p>;
  const items: Item[] = [
    { id: i.ticket, label: "TICKET", uri: erc1155Uri(i.uri, i.ticket) },
    { id: i.badge, label: "BADGE", uri: erc1155Uri(i.uri, i.badge) },
  ];
  const myRoles: Roles | undefined = account && sameAddress(roles.data?.account, account) ? roles.data : undefined;
  const myBalances = account && sameAddress(balances.data?.account, account) ? balances.data?.map : undefined;
  const notMinter = myRoles?.minter === false;

  return (
    <>
      <PageHeader eyebrow="ERC-1155 · Multi-token" title="Workshop Items">
        <p className="max-w-2xl text-sm leading-6 text-(--dash-ash)">
          Satu contract menyimpan banyak jenis token sekaligus. Setiap ID punya saldo sendiri: <Code>balanceOf(akun, id)</Code>. Hak
          mencetak diatur dengan <Code>AccessControl</Code>: hanya pemegang <Code>MINTER_ROLE</Code> yang boleh mint.
        </p>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <span className="inline-flex items-center gap-2">
            <span className="text-(--dash-ash)">Contract</span> <AddressText value={address} />
          </span>
          <span className="inline-flex min-w-0 items-center gap-2">
            <span className="text-(--dash-ash)">uri()</span> <span className="truncate font-mono text-xs">{i.uri}</span>
          </span>
        </div>
      </PageHeader>

      <div className="ledger lg:grid-cols-3">
        <ItemsTile items={items} balances={myBalances} error={balances.data ? undefined : balances.error} />
        <RolesTile address={address} info={i} roles={myRoles} />
        <MintTile address={address} items={items} balances={myBalances} notMinter={notMinter} />
        <BatchMintTile address={address} items={items} notMinter={notMinter} />
        <TransferTile address={address} items={items} balances={myBalances} />
        <Practice
          className="lg:col-span-3"
          items={[
            {
              try: <>Sebagai admin, mint batch: 10 TICKET dan 1 BADGE ke akunmu.</>,
              expect: <>Satu transaksi, satu event <Code>TransferBatch</Code>, dua saldo bertambah sekaligus. Lebih hemat gas dari dua kali mint.</>,
            },
            {
              try: <>Ganti ke {isLocal ? "Anvil #1" : "akun kedua"} lalu coba mint.</>,
              expect: <>Ditolak dengan <Code>AccessControlUnauthorizedAccount</Code> karena akun itu tidak punya <Code>MINTER_ROLE</Code>.</>,
            },
            {
              try: <>Kembali ke admin, grant <Code>MINTER_ROLE</Code> ke {isLocal ? "Anvil #1" : "akun kedua"}, lalu ulangi mint dari akun itu.</>,
              expect: <>Sekarang berhasil. Revoke perannya, dan mint kembali ditolak. Bandingkan dengan <Code>onlyOwner</Code> di ERC-20.</>,
            },
            {
              try: <>Kirim 3 dari 10 TICKET ke akun lain.</>,
              expect: <>Saldo terpecah 7 dan 3: TICKET bersifat fungible. BADGE dengan jumlah 1 berperilaku seperti NFT.</>,
            },
          ]}
        />
        <ActivityTile address={address} info={i} />
      </div>
    </>
  );
}

/** Nama item dari metadata, atau label contract kalau metadata belum terbaca. */
function ItemName({ item }: { item: Item }) {
  const meta = useMetadata(item.uri);
  return <>{meta.data?.name ?? item.label}</>;
}

function ItemsTile({ items, balances, error }: { items: Item[]; balances?: Balances; error?: string }) {
  const { account } = useWallet();
  return (
    <Tile title="Item di contract ini" className="lg:col-span-2" action={<span className="font-mono text-xs text-(--dash-ash)">balanceOfBatch</span>}>
      <ul className="grid gap-4 sm:grid-cols-2">
        {items.map((it) => (
          <ItemCard key={it.id.toString()} item={it} connected={!!account} balance={balances?.get(it.id)} error={error} />
        ))}
      </ul>
    </Tile>
  );
}

function ItemCard({ item, connected, balance, error }: { item: Item; connected: boolean; balance?: bigint; error?: string }) {
  const meta = useMetadata(item.uri);
  return (
    <li className="grid grid-cols-[7rem_1fr] border border-(--dash-line-solid) bg-(--dash-bg)">
      <div className="aspect-square bg-(--dash-tint)">
        <MetaThumb uri={item.uri} alt={meta.data?.name ?? item.label} />
      </div>
      <div className="grid min-w-0 content-start gap-1 p-3">
        <p className="font-mono text-xs text-(--dash-ash)">
          ID {item.id.toString()} · {item.label}
        </p>
        <p className="truncate text-sm font-semibold">{meta.data?.name ?? item.label}</p>
        <p className="text-xs leading-5 text-(--dash-ash)">{meta.error ?? meta.data?.description ?? "Memuat metadata…"}</p>
        <p className="mt-1 text-sm">
          <span className="text-(--dash-ash)">Saldo kamu: </span>
          {!connected ? (
            <span className="text-(--dash-ash)">hubungkan wallet</span>
          ) : balance === undefined && error ? (
            <span className="text-(--err)" title={error}>
              gagal dibaca
            </span>
          ) : (
            <strong className="tabular-nums">{balance === undefined ? "…" : balance.toString()}</strong>
          )}
        </p>
      </div>
    </li>
  );
}

/** Kartu pilihan item (gambar, nama, ID, saldo) untuk tile Mint dan Kirim. */
function ItemPicker({ items, value, onChange, balances }: { items: Item[]; value: string; onChange: (v: string) => void; balances?: Balances }) {
  return (
    <Field group label="Item">
      {(_id, a11y) => (
        <ChoiceCards
          aria-labelledby={a11y.labelId}
          columns={2}
          value={value}
          onChange={onChange}
          options={items.map((it) => {
            const balance = balances?.get(it.id);
            return {
              value: it.id.toString(),
              media: (
                <span className="block size-10">
                  <MetaThumb uri={it.uri} alt="" />
                </span>
              ),
              label: <ItemName item={it} />,
              sub: `ID ${it.id} · ${it.label}`,
              aside: balance === undefined ? undefined : `Saldo ${balance}`,
            };
          })}
        />
      )}
    </Field>
  );
}

function RoleRow({ label, on, connected }: { label: string; on?: boolean; connected: boolean }) {
  return (
    <>
      <dt className="text-(--dash-ash)">{label}</dt>
      <dd className="font-semibold">
        {!connected ? (
          <span className="font-normal text-(--dash-ash)">hubungkan wallet</span>
        ) : on === undefined ? (
          <span className="text-(--dash-ash)">…</span>
        ) : on ? (
          <span className="inline-flex items-center gap-1.5 text-(--ok)">
            <ShieldCheck className="size-4" aria-hidden /> Ya
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-(--dash-ash)">
            <ShieldOff className="size-4" aria-hidden /> Tidak
          </span>
        )}
      </dd>
    </>
  );
}

function RolesTile({ address, info, roles }: { address: Address; info: Info; roles?: Roles }) {
  const { send, account, publicClient } = useWallet();
  const [who, setWho] = useState("");
  const target = readAddress(who).address;
  const check = useRead(
    async () =>
      target ? { target, isMinter: await publicClient.readContract({ address, abi, functionName: "hasRole", args: [info.minterRole, target] }) } : undefined,
    [target, address],
  );
  // Abaikan hasil untuk alamat sebelumnya selama alamat baru masih dibaca.
  const isMinter = target && check.data?.target === target ? check.data.isMinter : undefined;
  const revoke = isMinter === true;
  const checkFailed = isMinter === undefined && !check.loading && !!check.error;

  return (
    <Tile title="Peran (AccessControl)">
      <div className="grid gap-4">
        <div>
          <p className="mb-2 text-[13px] font-semibold">Akunmu</p>
          <dl aria-label="Peran akunmu" className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-1.5 text-sm">
            <RoleRow label="Admin (DEFAULT_ADMIN_ROLE)" on={roles?.admin} connected={!!account} />
            <RoleRow label="Minter (MINTER_ROLE)" on={roles?.minter} connected={!!account} />
          </dl>
        </div>
        {roles && !roles.admin ? <Notice tone="warn">Akunmu bukan admin: grant/revoke akan ditolak.</Notice> : null}
        <TxForm
          submitLabel={revoke ? "Cabut MINTER_ROLE" : "Beri MINTER_ROLE"}
          tone={revoke ? "danger" : "secondary"}
          blocker={firstBlocker([
            [!who, "Isi alamat akun"],
            [!target, "Alamat akun belum valid"],
            [isMinter === undefined, checkFailed ? "Gagal membaca peran akun. Coba lagi sebentar." : "Memeriksa peran akun…"],
          ])}
          call={`${revoke ? "revokeRole" : "grantRole"}(MINTER_ROLE, akun)`}
          onSubmit={async () => {
            if (!target || isMinter === undefined) return;
            const name = knownName(target, account) ?? shortAddress(target);
            await send({
              label: isMinter ? `Cabut MINTER_ROLE dari ${name}` : `Beri MINTER_ROLE ke ${name}`,
              address,
              abi,
              functionName: isMinter ? "revokeRole" : "grantRole",
              args: [info.minterRole, target],
            });
          }}
        >
          <AddressField label="Akun" value={who} onChange={setWho} hint="Hanya DEFAULT_ADMIN_ROLE yang boleh memberi atau mencabut peran." />
          {target ? (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-(--dash-ash)">hasRole(MINTER_ROLE)</span>
              {isMinter === undefined ? (
                <StatusPill tone={checkFailed ? "warn" : "off"}>{checkFailed ? "Gagal membaca" : "Memeriksa…"}</StatusPill>
              ) : isMinter ? (
                <StatusPill tone="ok">Akun ini: minter</StatusPill>
              ) : (
                <StatusPill tone="off">Akun ini: bukan minter</StatusPill>
              )}
            </div>
          ) : null}
        </TxForm>
      </div>
    </Tile>
  );
}

function NotMinterNotice({ batch }: { batch?: boolean }) {
  return (
    <div className="mb-4">
      <Notice tone="warn">
        Akun ini tidak punya <Code>MINTER_ROLE</Code>. Silakan coba{batch ? " mint batch" : ""}: transaksi akan ditolak dengan{" "}
        <Code>AccessControlUnauthorizedAccount</Code>.
      </Notice>
    </div>
  );
}

function MintTile({ address, items, balances, notMinter }: { address: Address; items: Item[]; balances?: Balances; notMinter: boolean }) {
  const { send, account } = useWallet();
  const [to, setTo] = useState("");
  const [itemId, setItemId] = useState(items[0].id.toString());
  const [amount, setAmount] = useState("");
  const toAddr = to === "" ? account : readAddress(to).address;
  const value = readAmount(amount, 0).value;
  const item = items.find((it) => it.id.toString() === itemId) ?? items[0];

  return (
    <Tile title="Mint satu jenis">
      {notMinter ? <NotMinterNotice /> : null}
      <TxForm
        submitLabel={notMinter ? "Coba mint (akan ditolak)" : "Mint"}
        tone={notMinter ? "secondary" : "primary"}
        blocker={firstBlocker([
          [!toAddr, "Alamat penerima belum valid"],
          [!amount, "Isi jumlah"],
          [value === undefined, "Jumlah harus bilangan bulat ≥ 1"],
        ])}
        call="mint(to, id, amount)"
        onSubmit={async () => {
          if (!toAddr || !value) return;
          const ok = await send({ label: `Mint ${value} ${item.label}`, address, abi, functionName: "mint", args: [toAddr, item.id, value] });
          if (ok) setAmount("");
        }}
      >
        <AddressField label="Penerima" value={to} onChange={setTo} emptyIsSelf />
        <ItemPicker items={items} value={itemId} onChange={setItemId} balances={balances} />
        <AmountField label="Jumlah" value={amount} onChange={setAmount} unit={item.label} decimals={0} />
      </TxForm>
    </Tile>
  );
}

function BatchMintTile({ address, items, notMinter }: { address: Address; items: Item[]; notMinter: boolean }) {
  const { send, account } = useWallet();
  const [to, setTo] = useState("");
  const [amounts, setAmounts] = useState<string[]>(items.map((_, k) => (k === 0 ? "10" : "1")));
  const toAddr = to === "" ? account : readAddress(to).address;
  const parsed = amounts.map((a) => readAmount(a, 0));
  // Kolom kosong dilewati: hanya item yang diisi ikut ke mintBatch.
  const picked = items.flatMap((it, k) => (parsed[k].value ? [{ item: it, value: parsed[k].value }] : []));

  return (
    <Tile title="Mint batch">
      {notMinter ? <NotMinterNotice batch /> : null}
      <TxForm
        submitLabel={notMinter ? "Coba mint batch (akan ditolak)" : "Mint batch"}
        tone={notMinter ? "secondary" : "primary"}
        blocker={firstBlocker([
          [!toAddr, "Alamat penerima belum valid"],
          [parsed.some((p) => p.error), "Periksa jumlah yang belum valid"],
          [picked.length === 0, "Isi jumlah minimal satu item"],
        ])}
        call="mintBatch(to, ids[], amounts[])"
        onSubmit={() =>
          send({
            label: `Mint batch: ${picked.map((p) => `${p.value} ${p.item.label}`).join(", ")}`,
            address,
            abi,
            functionName: "mintBatch",
            args: [toAddr!, picked.map((p) => p.item.id), picked.map((p) => p.value)],
          })
        }
      >
        <AddressField label="Penerima" value={to} onChange={setTo} emptyIsSelf />
        {items.map((it, k) => (
          <div key={it.id.toString()} className="grid grid-cols-[2rem_1fr] gap-3">
            <span className="mt-[1.875rem] block size-8 overflow-hidden rounded">
              <MetaThumb uri={it.uri} alt="" />
            </span>
            <AmountField
              label={`Jumlah ${it.label}`}
              value={amounts[k]}
              onChange={(text) => setAmounts((a) => a.map((v, j) => (j === k ? text : v)))}
              unit={it.label}
              decimals={0}
              hint="Kosongkan untuk melewati item ini."
            />
          </div>
        ))}
      </TxForm>
    </Tile>
  );
}

function TransferTile({ address, items, balances }: { address: Address; items: Item[]; balances?: Balances }) {
  const { send, account } = useWallet();
  const [itemId, setItemId] = useState(items[0].id.toString());
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");
  const toAddr = readAddress(to).address;
  const value = readAmount(amount, 0).value;
  const item = items.find((it) => it.id.toString() === itemId) ?? items[0];
  const owned = balances?.get(item.id);

  return (
    <Tile title="Kirim item">
      <TxForm
        submitLabel="Kirim"
        blocker={firstBlocker([
          [!to, "Isi alamat penerima"],
          [!toAddr, "Alamat penerima belum valid"],
          [!amount, "Isi jumlah"],
          [value === undefined, "Jumlah harus bilangan bulat ≥ 1"],
        ])}
        call="safeTransferFrom(from, to, id, amount, data)"
        onSubmit={async () => {
          if (!toAddr || !value || !account) return;
          const ok = await send({
            label: `Kirim ${value} ${item.label} ke ${knownName(toAddr, account) ?? shortAddress(toAddr)}`,
            address,
            abi,
            functionName: "safeTransferFrom",
            args: [account, toAddr, item.id, value, "0x"],
          });
          if (ok) setAmount("");
        }}
      >
        <ItemPicker items={items} value={itemId} onChange={setItemId} balances={balances} />
        <AmountField
          label="Jumlah"
          value={amount}
          onChange={setAmount}
          unit={item.label}
          decimals={0}
          max={owned}
          maxLabel="Saldo"
          overMaxWarning={
            owned === 0n ? `Kamu belum punya ${item.label}: transaksi akan ditolak` : "Melebihi saldo: akan ditolak (ERC1155InsufficientBalance)"
          }
        />
        <AddressField label="Alamat penerima" value={to} onChange={setTo} warnSelf />
      </TxForm>
    </Tile>
  );
}

function ActivityTile({ address, info }: { address: Address; info: Info }) {
  const { publicClient, account } = useWallet();
  const name = (id: bigint) => (id === info.ticket ? "TICKET" : id === info.badge ? "BADGE" : `ID ${id}`);
  const zero = "0x0000000000000000000000000000000000000000";
  const who = (a: string) => (a === zero ? "0x0 (mint)" : sameAddress(a, account) ? "kamu" : (knownName(a) ?? shortAddress(a)));

  const activity = useRead<EventRow[]>(async () => {
    const [singles, batches, granted, revoked] = await Promise.all([
      publicClient.getContractEvents({ address, abi, eventName: "TransferSingle", fromBlock }),
      publicClient.getContractEvents({ address, abi, eventName: "TransferBatch", fromBlock }),
      publicClient.getContractEvents({ address, abi, eventName: "RoleGranted", fromBlock }),
      publicClient.getContractEvents({ address, abi, eventName: "RoleRevoked", fromBlock }),
    ]);
    const roleName = (r?: Hex) => (r === info.minterRole ? "MINTER_ROLE" : r === info.adminRole ? "DEFAULT_ADMIN_ROLE" : String(r).slice(0, 10));
    const rows: (EventRow & { logIndex: number })[] = [
      ...singles.map((l) => ({
        key: `${l.transactionHash}-${l.logIndex}`,
        kind: "TransferSingle",
        block: l.blockNumber,
        logIndex: l.logIndex,
        from: who(l.args.from!),
        to: who(l.args.to!),
        detail: `${l.args.value} ${name(l.args.id!)}`,
      })),
      ...batches.map((l) => ({
        key: `${l.transactionHash}-${l.logIndex}`,
        kind: "TransferBatch",
        block: l.blockNumber,
        logIndex: l.logIndex,
        from: who(l.args.from!),
        to: who(l.args.to!),
        detail: (l.args.ids ?? []).map((id, k) => `${l.args.values?.[k]} ${name(id)}`).join(" + "),
      })),
      ...granted.map((l) => ({
        key: `${l.transactionHash}-${l.logIndex}`,
        kind: "RoleGranted",
        tone: "signal" as const,
        block: l.blockNumber,
        logIndex: l.logIndex,
        from: who(l.args.sender!),
        to: who(l.args.account!),
        detail: roleName(l.args.role),
      })),
      ...revoked.map((l) => ({
        key: `${l.transactionHash}-${l.logIndex}`,
        kind: "RoleRevoked",
        tone: "signal" as const,
        block: l.blockNumber,
        logIndex: l.logIndex,
        from: who(l.args.sender!),
        to: who(l.args.account!),
        detail: roleName(l.args.role),
      })),
    ];
    return rows.sort((a, b) => Number(b.block - a.block) || b.logIndex - a.logIndex).slice(0, 14);
  }, [address, account]);

  return (
    <Tile title="Riwayat event" className="lg:col-span-3">
      <EventLog
        rows={activity.data}
        loading={activity.loading}
        error={activity.error}
        columns={{ from: "Dari / oleh", to: "Ke / akun", detail: "Isi" }}
        empty="Belum ada event."
        footnote={<>Dibaca dari log contract mulai blok {fromBlock.toString()}.</>}
      />
    </Tile>
  );
}
