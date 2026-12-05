import { ImageOff, Send, ShieldCheck, ShieldOff } from "lucide-react";
import { useState } from "react";
import type { Address, Hex } from "viem";
import { abi } from "./abi";
import { contractAddress, fromBlock, isLocal } from "./lib/chain";
import { asAddress, parseWhole, sameAddress, shortAddress } from "./lib/format";
import { erc1155Uri, useMetadata } from "./lib/metadata";
import { useRead, useWallet } from "./lib/wallet";
import { AddressText, Code, ContractGate, Field, Notice, PageHeader, Practice, TextInput, Tile, TxForm } from "./ui/components";
import { Shell } from "./ui/Shell";
import { chip, field } from "./ui/styles";

const DEPLOY = isLocal
  ? "forge script script/DeployItems.s.sol --rpc-url localhost \\\n  --broadcast --unlocked --sender 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266"
  : "ITEMS_URI=ipfs://CID/{id}.json forge script script/DeployItems.s.sol --rpc-url sepolia \\\n  --account deployer --skip-simulation --broadcast --verify --verifier etherscan";

export function App() {
  return (
    <Shell standard="erc1155">
      <ContractGate deployCommand={DEPLOY}>
        <ItemsPage address={contractAddress!} />
      </ContractGate>
    </Shell>
  );
}

type Info = { ticket: bigint; badge: bigint; minterRole: Hex; adminRole: Hex; uri: string };
type Item = { id: bigint; label: string };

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

  const roles = useRead(async () => {
    if (!account || !info.data) return undefined;
    const [admin, minter] = await Promise.all([
      publicClient.readContract({ ...c, functionName: "hasRole", args: [info.data.adminRole, account] }),
      publicClient.readContract({ ...c, functionName: "hasRole", args: [info.data.minterRole, account] }),
    ]);
    return { admin, minter };
  }, [account, info.data?.minterRole]);

  const i = info.data;
  if (!i) return <p className="text-sm text-(--dash-ash)">{info.error ?? "Membaca contract…"}</p>;
  const items: Item[] = [
    { id: i.ticket, label: "TICKET" },
    { id: i.badge, label: "BADGE" },
  ];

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
        <ItemsTile address={address} items={items} uri={i.uri} />
        <RolesTile address={address} info={i} roles={roles.data} />
        <MintTile address={address} items={items} isMinter={!!roles.data?.minter} />
        <BatchMintTile address={address} items={items} />
        <TransferTile address={address} items={items} />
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

function useBalances(address: Address, items: Item[]) {
  const { publicClient, account } = useWallet();
  return useRead(async () => {
    if (!account) return undefined;
    const ids = items.map((it) => it.id);
    const values = await publicClient.readContract({ address, abi, functionName: "balanceOfBatch", args: [ids.map(() => account), ids] });
    return new Map(ids.map((id, k) => [id, values[k]]));
  }, [account, address, items.length]);
}

function ItemsTile({ address, items, uri }: { address: Address; items: Item[]; uri: string }) {
  const balances = useBalances(address, items);
  const { account } = useWallet();
  return (
    <Tile title="Item di contract ini" className="lg:col-span-2" action={<span className="font-mono text-xs text-(--dash-ash)">balanceOfBatch</span>}>
      <ul className="grid gap-4 sm:grid-cols-2">
        {items.map((it) => (
          <ItemCard key={it.id.toString()} item={it} uri={erc1155Uri(uri, it.id)} balance={account ? balances.data?.get(it.id) : undefined} />
        ))}
      </ul>
    </Tile>
  );
}

function ItemCard({ item, uri, balance }: { item: Item; uri: string; balance?: bigint }) {
  const meta = useMetadata(uri);
  return (
    <li className="grid grid-cols-[7rem_1fr] border border-(--dash-line-solid) bg-(--dash-bg)">
      <div className="aspect-square bg-(--dash-tint)">
        {meta.image ? (
          <img src={meta.image} alt={meta.data?.name ?? item.label} className="size-full object-cover" />
        ) : (
          <div className="flex size-full items-center justify-center text-(--dash-ash)">
            <ImageOff className="size-5" aria-hidden />
          </div>
        )}
      </div>
      <div className="grid min-w-0 content-start gap-1 p-3">
        <p className="font-mono text-xs text-(--dash-ash)">
          ID {item.id.toString()} · {item.label}
        </p>
        <p className="truncate text-sm font-semibold">{meta.data?.name ?? item.label}</p>
        <p className="text-xs leading-5 text-(--dash-ash)">{meta.error ?? meta.data?.description ?? "Memuat metadata…"}</p>
        <p className="mt-1 text-sm">
          <span className="text-(--dash-ash)">Saldo kamu: </span>
          <strong className="tabular-nums">{balance === undefined ? "—" : balance.toString()}</strong>
        </p>
      </div>
    </li>
  );
}

function RolesTile({ address, info, roles }: { address: Address; info: Info; roles?: { admin: boolean; minter: boolean } }) {
  const { send, account, publicClient } = useWallet();
  const [who, setWho] = useState("");
  const target = asAddress(who);
  const targetIsMinter = useRead(
    async () => (target ? publicClient.readContract({ address, abi, functionName: "hasRole", args: [info.minterRole, target] }) : undefined),
    [target, address],
  );

  const Badge = ({ on, label }: { on?: boolean; label: string }) => (
    <span className={`${chip} ${on ? "border-(--dash-fg) bg-(--dash-fg) text-(--dash-surface)" : ""}`}>
      {on ? <ShieldCheck className="size-3" aria-hidden /> : <ShieldOff className="size-3" aria-hidden />}
      {label}
    </span>
  );

  return (
    <Tile title="Peran (AccessControl)">
      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
        <span className="text-(--dash-ash)">Akunmu:</span>
        {account ? (
          <>
            <Badge on={roles?.admin} label="DEFAULT_ADMIN_ROLE" />
            <Badge on={roles?.minter} label="MINTER_ROLE" />
          </>
        ) : (
          <span className="text-(--dash-ash)">belum terhubung</span>
        )}
      </div>
      <TxForm
        submitLabel={targetIsMinter.data ? "Revoke minter" : "Grant minter"}
        secondary
        disabled={!target}
        footer={<Code>{targetIsMinter.data ? "revokeRole" : "grantRole"}(MINTER_ROLE, akun)</Code>}
        onSubmit={() =>
          send({
            label: `${targetIsMinter.data ? "Cabut" : "Beri"} MINTER_ROLE ${targetIsMinter.data ? "dari" : "ke"} ${shortAddress(who)}`,
            address,
            abi,
            functionName: targetIsMinter.data ? "revokeRole" : "grantRole",
            args: [info.minterRole, target!],
          })
        }
      >
        <Field label="Akun" hint={target ? `hasRole(MINTER_ROLE): ${targetIsMinter.data === undefined ? "…" : targetIsMinter.data ? "ya" : "tidak"}` : "Hanya DEFAULT_ADMIN_ROLE yang boleh memberi atau mencabut peran."}>
          {(id) => <TextInput id={id} value={who} onChange={(e) => setWho(e.target.value)} placeholder="0x…" />}
        </Field>
      </TxForm>
    </Tile>
  );
}

function ItemSelect({ id, items, value, onChange }: { id: string; items: Item[]; value: string; onChange: (v: string) => void }) {
  return (
    <select id={id} className={field} value={value} onChange={(e) => onChange(e.target.value)}>
      {items.map((it) => (
        <option key={it.id.toString()} value={it.id.toString()}>
          {it.id.toString()} · {it.label}
        </option>
      ))}
    </select>
  );
}

function MintTile({ address, items, isMinter }: { address: Address; items: Item[]; isMinter: boolean }) {
  const { send, account } = useWallet();
  const [to, setTo] = useState("");
  const [itemId, setItemId] = useState(items[0].id.toString());
  const [amount, setAmount] = useState("");
  const toAddr = asAddress(to) ?? (to === "" ? account : undefined);
  const value = parseWhole(amount);
  const label = items.find((it) => it.id.toString() === itemId)?.label;

  return (
    <Tile title="Mint satu jenis">
      {account && !isMinter ? (
        <div className="mb-3">
          <Notice tone="warn">
            Akun ini tidak punya <Code>MINTER_ROLE</Code>. Silakan coba: transaksi akan ditolak dengan <Code>AccessControlUnauthorizedAccount</Code>.
          </Notice>
        </div>
      ) : null}
      <TxForm
        submitLabel="Mint"
        disabled={!toAddr || !value}
        footer={<Code>mint(to, id, amount)</Code>}
        onSubmit={async () => {
          if (!toAddr || !value) return;
          const ok = await send({ label: `Mint ${value} ${label}`, address, abi, functionName: "mint", args: [toAddr, BigInt(itemId), value] });
          if (ok) setAmount("");
        }}
      >
        <Field label="Penerima" hint="Kosongkan untuk mint ke akunmu sendiri.">
          {(id) => <TextInput id={id} value={to} onChange={(e) => setTo(e.target.value)} placeholder={account ?? "0x…"} />}
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Item">{(id) => <ItemSelect id={id} items={items} value={itemId} onChange={setItemId} />}</Field>
          <Field label="Jumlah">{(id) => <TextInput id={id} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="5" inputMode="numeric" />}</Field>
        </div>
      </TxForm>
    </Tile>
  );
}

function BatchMintTile({ address, items }: { address: Address; items: Item[] }) {
  const { send, account } = useWallet();
  const [to, setTo] = useState("");
  const [amounts, setAmounts] = useState<string[]>(items.map((_, k) => (k === 0 ? "10" : "1")));
  const toAddr = asAddress(to) ?? (to === "" ? account : undefined);
  const parsed = amounts.map(parseWhole);
  const valid = parsed.every((v) => v !== undefined) && parsed.some((v) => v! > 0n);

  return (
    <Tile title="Mint batch">
      <TxForm
        submitLabel="Mint batch"
        disabled={!toAddr || !valid}
        footer={<Code>mintBatch(to, ids[], amounts[])</Code>}
        onSubmit={() =>
          send({
            label: `Mint batch: ${items.map((it, k) => `${amounts[k]} ${it.label}`).join(", ")}`,
            address,
            abi,
            functionName: "mintBatch",
            args: [toAddr!, items.map((it) => it.id), parsed.map((v) => v!)],
          })
        }
      >
        <Field label="Penerima" hint="Kosongkan untuk mint ke akunmu sendiri.">
          {(id) => <TextInput id={id} value={to} onChange={(e) => setTo(e.target.value)} placeholder={account ?? "0x…"} />}
        </Field>
        <div className="grid grid-cols-2 gap-3">
          {items.map((it, k) => (
            <Field key={it.id.toString()} label={`Jumlah ${it.label}`}>
              {(id) => (
                <TextInput
                  id={id}
                  value={amounts[k]}
                  onChange={(e) => setAmounts((a) => a.map((v, j) => (j === k ? e.target.value : v)))}
                  inputMode="numeric"
                />
              )}
            </Field>
          ))}
        </div>
      </TxForm>
    </Tile>
  );
}

function TransferTile({ address, items }: { address: Address; items: Item[] }) {
  const { send, account } = useWallet();
  const balances = useBalances(address, items);
  const [itemId, setItemId] = useState(items[0].id.toString());
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");
  const toAddr = asAddress(to);
  const value = parseWhole(amount);
  const owned = balances.data?.get(BigInt(itemId));
  const label = items.find((it) => it.id.toString() === itemId)?.label;

  return (
    <Tile title="Kirim item" action={<Send className="size-4 text-(--dash-ash)" aria-hidden />}>
      <TxForm
        submitLabel="Kirim"
        disabled={!toAddr || !value}
        footer={<Code>safeTransferFrom(from, to, id, amount, data)</Code>}
        onSubmit={async () => {
          if (!toAddr || !value || !account) return;
          const ok = await send({
            label: `Kirim ${value} ${label} ke ${shortAddress(toAddr)}`,
            address,
            abi,
            functionName: "safeTransferFrom",
            args: [account, toAddr, BigInt(itemId), value, "0x"],
          });
          if (ok) setAmount("");
        }}
      >
        <div className="grid grid-cols-2 gap-3">
          <Field label="Item" hint={account ? `Saldo: ${owned?.toString() ?? "…"}` : undefined}>
            {(id) => <ItemSelect id={id} items={items} value={itemId} onChange={setItemId} />}
          </Field>
          <Field label="Jumlah">{(id) => <TextInput id={id} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="3" inputMode="numeric" />}</Field>
        </div>
        <Field label="Alamat penerima">{(id) => <TextInput id={id} value={to} onChange={(e) => setTo(e.target.value)} placeholder="0x…" />}</Field>
      </TxForm>
    </Tile>
  );
}

type Activity = { key: string; kind: string; block: bigint; from: string; to: string; detail: string };

function ActivityTile({ address, info }: { address: Address; info: Info }) {
  const { publicClient, account } = useWallet();
  const name = (id: bigint) => (id === info.ticket ? "TICKET" : id === info.badge ? "BADGE" : `ID ${id}`);
  const activity = useRead<Activity[]>(async () => {
    const [singles, batches, granted, revoked] = await Promise.all([
      publicClient.getContractEvents({ address, abi, eventName: "TransferSingle", fromBlock }),
      publicClient.getContractEvents({ address, abi, eventName: "TransferBatch", fromBlock }),
      publicClient.getContractEvents({ address, abi, eventName: "RoleGranted", fromBlock }),
      publicClient.getContractEvents({ address, abi, eventName: "RoleRevoked", fromBlock }),
    ]);
    const roleName = (r?: Hex) => (r === info.minterRole ? "MINTER_ROLE" : r === info.adminRole ? "DEFAULT_ADMIN_ROLE" : String(r).slice(0, 10));
    const rows: Activity[] = [
      ...singles.map((l) => ({ key: `${l.transactionHash}-${l.logIndex}`, kind: "TransferSingle", block: l.blockNumber, from: l.args.from!, to: l.args.to!, detail: `${l.args.value} ${name(l.args.id!)}` })),
      ...batches.map((l) => ({
        key: `${l.transactionHash}-${l.logIndex}`,
        kind: "TransferBatch",
        block: l.blockNumber,
        from: l.args.from!,
        to: l.args.to!,
        detail: (l.args.ids ?? []).map((id, k) => `${l.args.values?.[k]} ${name(id)}`).join(" + "),
      })),
      ...granted.map((l) => ({ key: `${l.transactionHash}-${l.logIndex}`, kind: "RoleGranted", block: l.blockNumber, from: l.args.sender!, to: l.args.account!, detail: roleName(l.args.role) })),
      ...revoked.map((l) => ({ key: `${l.transactionHash}-${l.logIndex}`, kind: "RoleRevoked", block: l.blockNumber, from: l.args.sender!, to: l.args.account!, detail: roleName(l.args.role) })),
    ];
    return rows.sort((a, b) => Number(b.block - a.block)).slice(0, 14);
  }, [address]);

  const zero = "0x0000000000000000000000000000000000000000";
  const label = (a: string) => (a === zero ? "0x0 (mint)" : sameAddress(a, account) ? "kamu" : shortAddress(a));

  return (
    <Tile title="Riwayat event" className="lg:col-span-3">
      {activity.data?.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead className="text-xs text-(--dash-ash)">
              <tr className="border-b border-(--dash-line)">
                <th className="py-2 pr-4 font-semibold">Blok</th>
                <th className="py-2 pr-4 font-semibold">Event</th>
                <th className="py-2 pr-4 font-semibold">Dari / oleh</th>
                <th className="py-2 pr-4 font-semibold">Ke / akun</th>
                <th className="py-2 text-right font-semibold">Isi</th>
              </tr>
            </thead>
            <tbody>
              {activity.data.map((r) => (
                <tr key={r.key} className="border-b border-(--dash-line) last:border-0">
                  <td className="py-2.5 pr-4 font-mono text-xs text-(--dash-ash)">{r.block.toString()}</td>
                  <td className="py-2.5 pr-4">
                    <span className={`font-semibold ${r.kind.startsWith("Role") ? "text-(--signal-ink)" : ""}`}>{r.kind}</span>
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-xs">{label(r.from)}</td>
                  <td className="py-2.5 pr-4 font-mono text-xs">{label(r.to)}</td>
                  <td className="py-2.5 text-right text-xs">{r.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-sm text-(--dash-ash)">{activity.error ?? (activity.loading ? "Membaca event…" : "Belum ada event.")}</p>
      )}
      <p className="mt-3 text-xs text-(--dash-ash)">Dibaca dari log contract mulai blok {fromBlock.toString()}.</p>
    </Tile>
  );
}
