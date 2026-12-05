import { ImageOff, Send } from "lucide-react";
import { useMemo, useState } from "react";
import type { Address } from "viem";
import { abi } from "./abi";
import { contractAddress, DEV_ACCOUNTS, fromBlock, isLocal } from "./lib/chain";
import { asAddress, sameAddress, shortAddress } from "./lib/format";
import { useMetadata } from "./lib/metadata";
import { useRead, useWallet } from "./lib/wallet";
import { AddressText, Code, ContractGate, Field, Notice, PageHeader, Practice, Stat, TextInput, Tile, TxForm } from "./ui/components";
import { Shell } from "./ui/Shell";
import { chip, field } from "./ui/styles";

const DEPLOY = isLocal
  ? "forge script script/DeployNFT.s.sol --rpc-url localhost \\\n  --broadcast --unlocked --sender 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266"
  : "forge script script/DeployNFT.s.sol --rpc-url sepolia --account deployer \\\n  --skip-simulation --broadcast --verify --verifier etherscan";

const SAMPLES = [
  { label: "Sertifikat Peserta", path: "/metadata/1.json" },
  { label: "Sertifikat Mentor", path: "/metadata/2.json" },
  { label: "Sertifikat Juara", path: "/metadata/3.json" },
];

export function App() {
  return (
    <Shell standard="erc721">
      <ContractGate deployCommand={DEPLOY}>
        <NftPage address={contractAddress!} />
      </ContractGate>
    </Shell>
  );
}

type Collection = { name: string; symbol: string; minted: bigint; owner: Address };
type Token = { id: bigint; owner: Address; uri: string };

function NftPage({ address }: { address: Address }) {
  const { publicClient, account } = useWallet();
  const c = { address, abi } as const;

  const info = useRead<Collection>(async () => {
    const [name, symbol, minted, owner] = await Promise.all([
      publicClient.readContract({ ...c, functionName: "name" }),
      publicClient.readContract({ ...c, functionName: "symbol" }),
      publicClient.readContract({ ...c, functionName: "nextTokenId" }),
      publicClient.readContract({ ...c, functionName: "owner" }),
    ]);
    return { name, symbol, minted, owner };
  }, [address]);

  // Contract ini tidak memakai ERC721Enumerable, jadi daftar token dibaca per ID: 0 … nextTokenId-1.
  const tokens = useRead<Token[]>(async () => {
    const minted = await publicClient.readContract({ ...c, functionName: "nextTokenId" });
    const first = minted > 60n ? minted - 60n : 0n;
    const ids = Array.from({ length: Number(minted - first) }, (_, i) => first + BigInt(i));
    return Promise.all(
      ids.map(async (id) => ({
        id,
        owner: await publicClient.readContract({ ...c, functionName: "ownerOf", args: [id] }),
        uri: await publicClient.readContract({ ...c, functionName: "tokenURI", args: [id] }),
      })),
    );
  }, [address]);

  const col = info.data;
  if (!col) return <p className="text-sm text-(--dash-ash)">{info.error ?? "Membaca contract…"}</p>;
  const list = tokens.data ?? [];
  const mine = list.filter((t) => sameAddress(t.owner, account));
  const isOwner = sameAddress(account, col.owner);

  return (
    <>
      <PageHeader eyebrow="ERC-721 · NFT unik" title={`${col.name} (${col.symbol})`}>
        <p className="max-w-2xl text-sm leading-6 text-(--dash-ash)">
          Setiap token punya ID sendiri dan tepat satu pemilik (<Code>ownerOf</Code>). Gambarnya tidak disimpan di blockchain:
          contract hanya menyimpan <Code>tokenURI</Code> yang menunjuk ke file metadata JSON.
        </p>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <span className="inline-flex items-center gap-2">
            <span className="text-(--dash-ash)">Contract</span> <AddressText value={address} />
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="text-(--dash-ash)">Owner contract</span> <AddressText value={col.owner} />
          </span>
        </div>
      </PageHeader>

      <div className="ledger lg:grid-cols-3">
        <Tile title="Koleksi">
          <div className="grid grid-cols-2 gap-4">
            <Stat label="Sudah dicetak" value={col.minted.toString()} sub="nextTokenId()" />
            <Stat label="Milik kamu" value={account ? mine.length : "—"} sub="balanceOf(kamu)" />
          </div>
        </Tile>
        <MintTile address={address} isOwner={isOwner} nextId={col.minted} />
        <TransferTile address={address} mine={mine} />
        <Gallery tokens={list} loading={tokens.loading} />
        <ApprovalTile address={address} mine={mine} />
        <Practice
          className="lg:col-span-2"
          items={[
            {
              try: <>Sebagai owner contract, mint sertifikat ke {isLocal ? "Anvil #1" : "akun kedua"}.</>,
              expect: <>ID bertambah 0, 1, 2… dan galeri menampilkan pemilik barunya. Event <Code>Transfer</Code> dari alamat 0x0 muncul.</>,
            },
            {
              try: <>Ganti ke {isLocal ? "Anvil #1" : "akun kedua"} lalu coba mint.</>,
              expect: <>Ditolak dengan <Code>OwnableUnauthorizedAccount</Code>. Hanya owner contract yang boleh mencetak.</>,
            },
            {
              try: <>Sebagai pemegang NFT, kirim NFT ke akun lain.</>,
              expect: <>Pemilik di galeri berubah. NFT tidak bisa dipecah: yang pindah selalu satu token utuh.</>,
            },
            {
              try: <>Dari akun yang bukan pemilik, coba kirim NFT orang lain lewat tab izin.</>,
              expect: <>Ditolak dengan <Code>ERC721InsufficientApproval</Code>, kecuali pemilik sudah memberi <Code>approve</Code>.</>,
            },
          ]}
        />
        <ActivityTile address={address} />
      </div>
    </>
  );
}

function Gallery({ tokens, loading }: { tokens: Token[]; loading: boolean }) {
  const { account } = useWallet();
  const [onlyMine, setOnlyMine] = useState(false);
  const shown = onlyMine ? tokens.filter((t) => sameAddress(t.owner, account)) : tokens;

  return (
    <Tile
      title="Galeri"
      className="lg:col-span-3"
      action={
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={onlyMine} onChange={(e) => setOnlyMine(e.target.checked)} disabled={!account} /> Milik saya saja
        </label>
      }
    >
      {shown.length ? (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {[...shown].reverse().map((t) => (
            <NftCard key={t.id.toString()} token={t} />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-(--dash-ash)">{loading ? "Membaca token…" : onlyMine ? "Kamu belum punya NFT di koleksi ini." : "Belum ada NFT. Mint yang pertama!"}</p>
      )}
    </Tile>
  );
}

function NftCard({ token }: { token: Token }) {
  const { account } = useWallet();
  const meta = useMetadata(token.uri);
  const yours = sameAddress(token.owner, account);
  return (
    <li className="grid content-start border border-(--dash-line-solid) bg-(--dash-bg)">
      <div className="relative aspect-square bg-(--dash-tint)">
        {meta.image ? (
          <img src={meta.image} alt={meta.data?.name ?? `Token #${token.id}`} className="size-full object-cover" />
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-2 p-3 text-center text-xs text-(--dash-ash)">
            <ImageOff className="size-5" aria-hidden />
            {meta.error ?? "Memuat metadata…"}
          </div>
        )}
        <span className="absolute top-2 left-2 bg-(--dash-surface) px-2 py-0.5 font-mono text-xs font-semibold">#{token.id.toString()}</span>
        {yours ? <span className={`${chip} absolute top-2 right-2 border-(--dash-fg) bg-(--dash-fg) text-(--dash-surface)`}>Milik kamu</span> : null}
      </div>
      <div className="grid gap-1 p-3">
        <p className="truncate text-sm font-semibold">{meta.data?.name ?? `Token #${token.id}`}</p>
        <p className="font-mono text-xs text-(--dash-ash)">ownerOf → {yours ? "kamu" : shortAddress(token.owner)}</p>
        <p className="truncate font-mono text-[11px] text-(--dash-ash)" title={token.uri}>
          tokenURI → {token.uri}
        </p>
      </div>
    </li>
  );
}

function MintTile({ address, isOwner, nextId }: { address: Address; isOwner: boolean; nextId: bigint }) {
  const { send, account } = useWallet();
  const [to, setTo] = useState("");
  const [sample, setSample] = useState(0);
  const [custom, setCustom] = useState("");
  const toAddr = asAddress(to) ?? (to === "" ? account : undefined);
  const uri = custom.trim() || `${window.location.origin}${SAMPLES[sample].path}`;

  return (
    <Tile title="Mint (khusus owner)">
      {account && !isOwner ? (
        <div className="mb-3">
          <Notice tone="warn">
            Akun ini bukan owner contract, jadi <Code>safeMint</Code> akan ditolak (<Code>onlyOwner</Code>). Silakan dicoba.
          </Notice>
        </div>
      ) : null}
      <TxForm
        submitLabel={`Mint #${nextId}`}
        disabled={!toAddr || !uri}
        footer={<Code>safeMint(to, uri)</Code>}
        onSubmit={async () => {
          if (!toAddr) return;
          const ok = await send({ label: `Mint NFT #${nextId} ke ${shortAddress(toAddr)}`, address, abi, functionName: "safeMint", args: [toAddr, uri] });
          if (ok) setCustom("");
        }}
      >
        <Field label="Penerima" hint="Kosongkan untuk mint ke akunmu sendiri.">
          {(id) => <TextInput id={id} value={to} onChange={(e) => setTo(e.target.value)} placeholder={account ?? "0x…"} />}
        </Field>
        <Field label="Metadata contoh" hint={<span className="break-all">URI: {uri}</span>}>
          {(id) => (
            <select id={id} className={field} value={sample} onChange={(e) => setSample(Number(e.target.value))} disabled={!!custom.trim()}>
              {SAMPLES.map((s, i) => (
                <option key={s.path} value={i}>
                  {s.label}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Atau URI sendiri" hint="Misalnya ipfs://CID/1.json setelah mengunggah ke IPFS.">
          {(id) => <TextInput id={id} value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="ipfs://…" />}
        </Field>
      </TxForm>
    </Tile>
  );
}

function TransferTile({ address, mine }: { address: Address; mine: Token[] }) {
  const { send, account } = useWallet();
  const [tokenId, setTokenId] = useState("");
  const [to, setTo] = useState("");
  const toAddr = asAddress(to);
  const selected = mine.find((t) => t.id.toString() === tokenId) ?? mine[0];

  return (
    <Tile title="Kirim NFT" action={<Send className="size-4 text-(--dash-ash)" aria-hidden />}>
      <TxForm
        submitLabel="Kirim"
        disabled={!selected || !toAddr}
        footer={<Code>safeTransferFrom(from, to, id)</Code>}
        onSubmit={async () => {
          if (!selected || !toAddr || !account) return;
          const ok = await send({
            label: `Kirim NFT #${selected.id} ke ${shortAddress(toAddr)}`,
            address,
            abi,
            functionName: "safeTransferFrom",
            args: [account, toAddr, selected.id],
          });
          if (ok) setTokenId("");
        }}
      >
        <Field label="NFT milikmu" hint={account && !mine.length ? "Kamu belum punya NFT di koleksi ini." : undefined}>
          {(id) => (
            <select id={id} className={field} value={selected?.id.toString() ?? ""} onChange={(e) => setTokenId(e.target.value)} disabled={!mine.length}>
              {mine.map((t) => (
                <option key={t.id.toString()} value={t.id.toString()}>
                  Token #{t.id.toString()}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Alamat penerima">{(id) => <TextInput id={id} value={to} onChange={(e) => setTo(e.target.value)} placeholder="0x…" />}</Field>
      </TxForm>
    </Tile>
  );
}

function ApprovalTile({ address, mine }: { address: Address; mine: Token[] }) {
  const { send, account, publicClient } = useWallet();
  const [operator, setOperator] = useState("");
  const [fromAddr, setFromAddr] = useState("");
  const [tokenId, setTokenId] = useState("");
  const [to, setTo] = useState("");
  const op = asAddress(operator);

  const approvedAll = useRead(
    async () => (account && op ? publicClient.readContract({ address, abi, functionName: "isApprovedForAll", args: [account, op] }) : undefined),
    [account, op, address],
  );
  const suggestions = useMemo(() => DEV_ACCOUNTS.filter((d) => !sameAddress(d.address, account)), [account]);

  return (
    <Tile title="Izin NFT (approve)">
      <div className="grid gap-5">
        <TxForm
          submitLabel={approvedAll.data ? "Cabut izin semua" : "Izinkan semua NFT"}
          secondary
          disabled={!op}
          footer={<Code>setApprovalForAll(operator, bool)</Code>}
          onSubmit={() =>
            send({
              label: approvedAll.data ? `Cabut izin operator ${shortAddress(operator)}` : `Izinkan ${shortAddress(operator)} memindahkan SEMUA NFT-mu`,
              address,
              abi,
              functionName: "setApprovalForAll",
              args: [op!, !approvedAll.data],
            })
          }
        >
          <Field
            label="Operator"
            hint={op && account ? `isApprovedForAll: ${approvedAll.data === undefined ? "…" : approvedAll.data ? "ya" : "tidak"}` : isLocal ? `Contoh: ${suggestions[0]?.label}` : undefined}
          >
            {(id) => <TextInput id={id} value={operator} onChange={(e) => setOperator(e.target.value)} placeholder="0x…" />}
          </Field>
          {mine.length && op && !approvedAll.data ? (
            <Notice tone="warn">Izin ini berlaku untuk semua NFT-mu di koleksi ini, termasuk yang nanti kamu terima. Phishing NFT biasanya meminta izin ini.</Notice>
          ) : null}
        </TxForm>

        <div className="border-t border-(--dash-line) pt-4">
          <p className="mb-3 text-sm leading-6 text-(--dash-ash)">Sebagai operator, pindahkan NFT milik orang lain yang sudah memberi izin.</p>
          <TxForm
            submitLabel="Pindahkan"
            secondary
            disabled={!asAddress(fromAddr) || !asAddress(to) || !/^\d+$/.test(tokenId)}
            footer={<Code>transferFrom(from, to, id)</Code>}
            onSubmit={() =>
              send({
                label: `transferFrom NFT #${tokenId}`,
                address,
                abi,
                functionName: "transferFrom",
                args: [asAddress(fromAddr)!, asAddress(to)!, BigInt(tokenId)],
              })
            }
          >
            <div className="grid grid-cols-[1fr_6rem] gap-3">
              <Field label="Dari (pemilik)">{(id) => <TextInput id={id} value={fromAddr} onChange={(e) => setFromAddr(e.target.value)} placeholder="0x…" />}</Field>
              <Field label="ID token">{(id) => <TextInput id={id} value={tokenId} onChange={(e) => setTokenId(e.target.value)} placeholder="0" inputMode="numeric" />}</Field>
            </div>
            <Field label="Ke">{(id) => <TextInput id={id} value={to} onChange={(e) => setTo(e.target.value)} placeholder="0x…" />}</Field>
          </TxForm>
        </div>
      </div>
    </Tile>
  );
}

type Activity = { key: string; kind: string; block: bigint; from: Address; to: Address; detail: string };

function ActivityTile({ address }: { address: Address }) {
  const { publicClient, account } = useWallet();
  const activity = useRead<Activity[]>(async () => {
    const [transfers, approvals, operators] = await Promise.all([
      publicClient.getContractEvents({ address, abi, eventName: "Transfer", fromBlock }),
      publicClient.getContractEvents({ address, abi, eventName: "Approval", fromBlock }),
      publicClient.getContractEvents({ address, abi, eventName: "ApprovalForAll", fromBlock }),
    ]);
    const rows: Activity[] = [
      ...transfers.map((l) => ({ key: `${l.transactionHash}-${l.logIndex}`, kind: "Transfer", block: l.blockNumber, from: l.args.from!, to: l.args.to!, detail: `#${l.args.tokenId}` })),
      ...approvals.map((l) => ({ key: `${l.transactionHash}-${l.logIndex}`, kind: "Approval", block: l.blockNumber, from: l.args.owner!, to: l.args.approved!, detail: `#${l.args.tokenId}` })),
      ...operators.map((l) => ({ key: `${l.transactionHash}-${l.logIndex}`, kind: "ApprovalForAll", block: l.blockNumber, from: l.args.owner!, to: l.args.operator!, detail: l.args.approved ? "diizinkan" : "dicabut" })),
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
                <th className="py-2 pr-4 font-semibold">Ke / operator</th>
                <th className="py-2 text-right font-semibold">Token</th>
              </tr>
            </thead>
            <tbody>
              {activity.data.map((r) => (
                <tr key={r.key} className="border-b border-(--dash-line) last:border-0">
                  <td className="py-2.5 pr-4 font-mono text-xs text-(--dash-ash)">{r.block.toString()}</td>
                  <td className="py-2.5 pr-4">
                    <span className={`font-semibold ${r.kind === "Transfer" ? "" : "text-(--signal-ink)"}`}>{r.kind}</span>
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-xs">{label(r.from)}</td>
                  <td className="py-2.5 pr-4 font-mono text-xs">{label(r.to)}</td>
                  <td className="py-2.5 text-right font-mono text-xs">{r.detail}</td>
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
