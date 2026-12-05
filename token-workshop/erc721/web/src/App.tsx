import { Link as LinkIcon } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { type Address, zeroAddress } from "viem";
import { abi } from "./abi";
import { contractAddress, fromBlock, isLocal } from "./lib/chain";
import { readAddress, sameAddress, shortAddress } from "./lib/format";
import { type Metadata, resolveUri, useMetadata } from "./lib/metadata";
import { useRead, useWallet } from "./lib/wallet";
import {
  AddressField,
  AddressText,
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
  OptionSelect,
  PageHeader,
  Practice,
  Segmented,
  type SelectOption,
  Stat,
  StatusPill,
  TextInput,
  Tile,
  TxForm,
} from "./ui/components";
import { Shell } from "./ui/Shell";
import { chip, inset } from "./ui/styles";

const DEPLOY = isLocal
  ? "forge script script/DeployNFT.s.sol --rpc-url localhost \\\n  --broadcast --unlocked --sender 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266"
  : "forge script script/DeployNFT.s.sol --rpc-url sepolia --account deployer \\\n  --skip-simulation --broadcast --verify --verifier etherscan";

const SAMPLES = [
  { value: "0", label: "Peserta", path: "/metadata/1.json" },
  { value: "1", label: "Mentor", path: "/metadata/2.json" },
  { value: "2", label: "Juara", path: "/metadata/3.json" },
] as const;
type Source = (typeof SAMPLES)[number]["value"] | "custom";

const DEV_HINTS = { 0: "owner contract · boleh mint", 1: "peserta · coba mint (ditolak)", 2: "peserta · calon operator" };

export function App() {
  return (
    <Shell standard="erc721" devHints={DEV_HINTS}>
      <ContractGate deployCommand={DEPLOY}>
        <NftPage address={contractAddress!} />
      </ContractGate>
    </Shell>
  );
}

type Collection = { name: string; symbol: string; minted: bigint; owner: Address };
type Token = { id: bigint; owner: Address; uri: string };

/** Nama pendek untuk alamat: "akunmu", "Anvil #1", atau 0x1234…abcd. */
const who = (a: Address, account?: Address) => knownName(a, account) ?? shortAddress(a);

// Nama NFT untuk daftar pilihan. Hook useMetadata hanya untuk satu URI, jadi di sini metadata dibaca per daftar.
const nameCache = new Map<string, Promise<string | undefined>>();
function fetchName(uri: string) {
  const url = resolveUri(uri);
  let pending = nameCache.get(url);
  if (!pending) {
    pending = fetch(url)
      .then((r) => (r.ok ? (r.json() as Promise<Metadata>) : undefined))
      .then((m) => m?.name)
      .catch(() => undefined);
    nameCache.set(url, pending);
  }
  return pending;
}

function useMetaNames(uris: string[]): Record<string, string | undefined> {
  const [names, setNames] = useState<Record<string, string | undefined>>({});
  const key = [...new Set(uris)].sort().join("\n");
  useEffect(() => {
    let alive = true;
    const list = key ? key.split("\n") : [];
    // Tiap nama ditampilkan begitu terbaca, jadi satu URI yang lambat tidak menahan yang lain.
    for (const u of list)
      void fetchName(u).then((name) => {
        if (alive) setNames((prev) => (prev[u] === name ? prev : { ...prev, [u]: name }));
      });
    return () => {
      alive = false;
    };
  }, [key]);
  return names;
}

function useTokenOptions(tokens: Token[], hint: (t: Token, name?: string) => string | undefined): SelectOption<string>[] {
  const names = useMetaNames(tokens.map((t) => t.uri));
  return tokens.map((t) => ({
    value: t.id.toString(),
    label: `#${t.id}`,
    hint: hint(t, names[t.uri]),
    thumb: <MetaThumb uri={t.uri} alt="" />,
  }));
}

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

  // Galeri hanya membaca 60 token terakhir, jadi jumlah milikmu dibaca langsung dari balanceOf.
  const balance = useRead(
    async () => (account ? { account, value: await publicClient.readContract({ ...c, functionName: "balanceOf", args: [account] }) } : undefined),
    [address, account],
  );
  const myBalance = balance.data && sameAddress(balance.data.account, account) ? balance.data.value : undefined;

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
            <Stat label="Milik kamu" value={account ? (myBalance?.toString() ?? "…") : "—"} sub="balanceOf(kamu)" />
          </div>
        </Tile>
        {/* lg: Mint memakai 2 kolom × 2 baris; Koleksi dan Kirim NFT bertumpuk di kolom pertama. */}
        <MintTile address={address} isOwner={isOwner} nextId={col.minted} />
        <TransferTile address={address} mine={mine} />
        <Gallery tokens={list} loading={tokens.loading} />
        <ApprovalTile address={address} tokens={list} mine={mine} />
        <Practice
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
              try: <>Dari akun yang bukan pemilik, coba kirim NFT orang lain lewat tile Izin NFT → Pindahkan sebagai operator.</>,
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
  const [filter, setFilter] = useState<"all" | "mine">("all");
  const mineCount = tokens.filter((t) => sameAddress(t.owner, account)).length;
  const onlyMine = filter === "mine" && !!account;
  const shown = onlyMine ? tokens.filter((t) => sameAddress(t.owner, account)) : tokens;

  return (
    <Tile
      title="Galeri"
      className="lg:col-span-3"
      action={
        <div className="w-72 max-w-full">
          <Segmented
            aria-label="Tampilkan NFT"
            value={onlyMine ? "mine" : "all"}
            onChange={setFilter}
            options={[
              { value: "all", label: `Semua (${tokens.length})` },
              {
                value: "mine",
                label: account ? `Milik kamu (${mineCount})` : "Milik kamu",
                disabled: !account,
                title: account ? undefined : "Hubungkan wallet dulu",
              },
            ]}
          />
        </div>
      }
    >
      {shown.length ? (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {[...shown].reverse().map((t) => (
            <NftCard key={t.id.toString()} token={t} />
          ))}
        </ul>
      ) : (
        <div className={`${inset} px-3 py-4 text-sm text-(--dash-ash)`}>
          {loading ? "Membaca token…" : onlyMine ? "Kamu belum punya NFT di koleksi ini." : "Belum ada NFT. Mint yang pertama!"}
        </div>
      )}
    </Tile>
  );
}

function NftCard({ token }: { token: Token }) {
  const { account } = useWallet();
  const meta = useMetadata(token.uri);
  const yours = sameAddress(token.owner, account);
  const file = token.uri.split(/[/?#]/).filter(Boolean).pop() ?? token.uri;
  return (
    <li className={`grid content-start border border-(--dash-line-solid) bg-(--dash-bg) ${yours ? "ring-2 ring-(--dash-fg)" : ""}`}>
      <div className="aspect-square bg-(--dash-tint)">
        <MetaThumb uri={token.uri} alt={meta.data?.name ?? `Token #${token.id}`} />
      </div>
      <div className="grid gap-1.5 p-3">
        <p className="line-clamp-2 text-sm leading-5 font-semibold">
          #{token.id.toString()} · {meta.data?.name ?? (meta.error ? "Metadata tidak terbaca" : "Memuat…")}
        </p>
        <p className="flex flex-wrap items-center gap-1.5 text-xs text-(--dash-ash)">
          <span className="font-mono">ownerOf</span>
          {yours ? (
            <span className={`${chip} border-(--dash-fg) bg-(--dash-fg) text-(--dash-surface)`}>Milik kamu</span>
          ) : (
            <span className={`${chip} font-mono normal-case tracking-normal`} title={token.owner}>
              {who(token.owner, account)}
            </span>
          )}
        </p>
        <p className="truncate font-mono text-[11px] text-(--dash-ash)" title={token.uri}>
          tokenURI → {file}
        </p>
      </div>
    </li>
  );
}

function MintTile({ address, isOwner, nextId }: { address: Address; isOwner: boolean; nextId: bigint }) {
  const { send, account } = useWallet();
  const [to, setTo] = useState("");
  const [source, setSource] = useState<Source>(isLocal ? "0" : "custom");
  const [custom, setCustom] = useState("");
  const toAddr = to === "" ? account : readAddress(to).address;
  const sample = SAMPLES.find((s) => s.value === source);
  const uri = sample ? `${window.location.origin}${sample.path}` : custom.trim();
  const willRevert = !!account && !isOwner;

  const sourceOptions = [
    ...SAMPLES.map((s) => ({
      value: s.value as Source,
      label: s.label,
      media: (
        <span className="block aspect-square">
          <MetaThumb uri={`${window.location.origin}${s.path}`} alt="" />
        </span>
      ),
    })),
    {
      value: "custom" as Source,
      label: "URI sendiri",
      media: (
        <span className="flex aspect-square items-center justify-center bg-(--dash-tint) text-(--dash-ash)">
          <LinkIcon className="size-6" aria-hidden />
        </span>
      ),
    },
  ];

  return (
    <Tile title="Mint (khusus owner)" className="lg:col-span-2 lg:row-span-2">
      {willRevert ? (
        <div className="mb-3">
          <Notice tone="warn">
            Akun ini bukan owner contract, jadi <Code>safeMint</Code> akan ditolak (<Code>onlyOwner</Code>). Silakan dicoba.
          </Notice>
        </div>
      ) : null}
      <TxForm
        submitLabel={willRevert ? "Coba mint (akan ditolak)" : `Mint #${nextId}`}
        tone={willRevert ? "secondary" : "primary"}
        blocker={firstBlocker([
          [to !== "" && !toAddr, "Alamat penerima belum valid"],
          [!uri, "Isi URI metadata"],
        ])}
        call="safeMint(to, uri)"
        onSubmit={async () => {
          if (!toAddr || !uri) return;
          const ok = await send({ label: `Mint NFT #${nextId} ke ${shortAddress(toAddr)}`, address, abi, functionName: "safeMint", args: [toAddr, uri] });
          if (ok) setCustom("");
        }}
      >
        <AddressField label="Penerima" value={to} onChange={setTo} emptyIsSelf />
        <Field group
          label="Metadata"
          warn={!isLocal && sample ? "Metadata contoh menunjuk ke localhost: wallet dan marketplace lain tidak bisa membukanya. Pakai URI sendiri." : undefined}
          hint={!isLocal ? "Di Sepolia, unggah metadata ke IPFS lalu pakai URI sendiri." : undefined}
        >
          {(_, a11y) => <ChoiceCards aria-labelledby={a11y.labelId} columns={4} value={source} onChange={setSource} options={sourceOptions} />}
        </Field>
        {source === "custom" ? (
          <Field label="URI metadata" hint="Misalnya ipfs://CID/1.json setelah mengunggah ke IPFS.">
            {(id, a11y) => (
              <TextInput
                id={id}
                value={custom}
                onChange={(e) => setCustom(e.target.value)}
                placeholder="ipfs://…"
                aria-describedby={a11y.describedBy}
                className="font-mono text-[13px]"
              />
            )}
          </Field>
        ) : null}
        <p className={`${inset} px-3 py-2 font-mono text-xs break-all`}>
          <span className="text-(--dash-ash)">tokenURI → </span>
          {uri || <span className="text-(--dash-ash)">(belum diisi)</span>}
        </p>
      </TxForm>
    </Tile>
  );
}

/** Pilih satu NFT dari daftar, atau jelaskan kenapa daftarnya kosong. */
function TokenPicker({
  label,
  tokens,
  value,
  onChange,
  empty,
  hint,
}: {
  label: string;
  tokens: Token[];
  value: string | null;
  onChange: (v: string) => void;
  empty: ReactNode;
  hint: (t: Token, name?: string) => string | undefined;
}) {
  const options = useTokenOptions(tokens, hint);
  if (!tokens.length)
    return (
      <div className="grid gap-1.5">
        <p className="text-sm font-semibold text-(--dash-fg)">{label}</p>
        <div className={`${inset} px-3 py-3 text-sm text-(--dash-ash)`}>{empty}</div>
      </div>
    );
  return (
    <Field label={label}>
      {(id, a11y) => (
        <OptionSelect id={id} aria-labelledby={a11y.labelId} value={value} onValueChange={onChange} options={options} placeholder="Pilih NFT…" />
      )}
    </Field>
  );
}

const pickToken = (tokens: Token[], id: string | null) => tokens.find((t) => t.id.toString() === id) ?? tokens[0];

function TransferTile({ address, mine }: { address: Address; mine: Token[] }) {
  const { send, account } = useWallet();
  const [tokenId, setTokenId] = useState<string | null>(null);
  const [to, setTo] = useState("");
  const toAddr = readAddress(to).address;
  const selected = pickToken(mine, tokenId);

  return (
    <Tile title="Kirim NFT">
      <TxForm
        submitLabel={selected ? `Kirim #${selected.id}` : "Kirim"}
        blocker={firstBlocker([
          [!selected, "Belum ada NFT untuk dikirim"],
          [!to, "Isi alamat penerima"],
          [!toAddr, "Alamat penerima belum valid"],
        ])}
        call="safeTransferFrom(from, to, id)"
        onSubmit={async () => {
          if (!selected || !toAddr || !account) return;
          const ok = await send({
            label: `Kirim NFT #${selected.id} ke ${shortAddress(toAddr)}`,
            address,
            abi,
            functionName: "safeTransferFrom",
            args: [account, toAddr, selected.id],
          });
          if (ok) setTokenId(null);
        }}
      >
        <TokenPicker
          label="NFT milikmu"
          tokens={mine}
          value={selected?.id.toString() ?? null}
          onChange={setTokenId}
          hint={(_, name) => name}
          empty={account ? "Kamu belum punya NFT di koleksi ini. Mint dulu di tile Mint." : "Hubungkan wallet untuk melihat NFT-mu."}
        />
        <AddressField label="Alamat penerima" value={to} onChange={setTo} warnSelf />
      </TxForm>
    </Tile>
  );
}

function ApprovalTile({ address, tokens, mine }: { address: Address; tokens: Token[]; mine: Token[] }) {
  const [mode, setMode] = useState<"one" | "all">("one");
  return (
    <Tile title="Izin NFT (approve)" className="lg:col-span-3">
      <div className="grid gap-5 lg:grid-cols-2 lg:gap-8">
        <div className="grid content-start gap-5">
          <Segmented
            aria-label="Jenis izin"
            value={mode}
            onChange={setMode}
            options={[
              { value: "one", label: "Satu NFT (approve)" },
              { value: "all", label: "Semua NFT (operator)" },
            ]}
          />
          {mode === "one" ? <ApproveOne address={address} mine={mine} /> : <ApproveAll address={address} hasNfts={mine.length > 0} />}
        </div>
        <div className="border-t border-(--dash-line) pt-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
          <OperatorTransfer address={address} tokens={tokens} />
        </div>
      </div>
    </Tile>
  );
}

function ApproveOne({ address, mine }: { address: Address; mine: Token[] }) {
  const { send, account, publicClient } = useWallet();
  const [tokenId, setTokenId] = useState<string | null>(null);
  const [spender, setSpender] = useState("");
  const spenderAddr = readAddress(spender).address;
  const selected = pickToken(mine, tokenId);
  const id = selected?.id;

  const approved = useRead(
    async () => (id === undefined ? undefined : { id, who: await publicClient.readContract({ address, abi, functionName: "getApproved", args: [id] }) }),
    [address, id],
  );
  const current = approved.data && approved.data.id === id ? approved.data.who : undefined;

  return (
    <TxForm
      submitLabel={selected ? `Beri izin #${selected.id}` : "Beri izin"}
      blocker={firstBlocker([
        [!selected, "Belum ada NFT untuk diberi izin"],
        [!spender, "Isi alamat yang diberi izin"],
        [!spenderAddr, "Alamat belum valid"],
      ])}
      call="approve(to, id)"
      onSubmit={() =>
        send({
          label: `Izinkan ${shortAddress(spenderAddr!)} memindahkan NFT #${selected!.id}`,
          address,
          abi,
          functionName: "approve",
          args: [spenderAddr!, selected!.id],
        })
      }
    >
      <p className="text-sm leading-6 text-(--dash-ash)">Izinkan satu alamat memindahkan satu NFT-mu. Izin hilang begitu NFT itu pindah tangan.</p>
      <TokenPicker
        label="NFT yang diberi izin"
        tokens={mine}
        value={selected?.id.toString() ?? null}
        onChange={setTokenId}
        hint={(_, name) => name}
        empty={account ? "Kamu belum punya NFT di koleksi ini. Mint dulu di tile Mint." : "Hubungkan wallet untuk melihat NFT-mu."}
      />
      {selected ? (
        <p className="flex flex-wrap items-center gap-2 text-sm" aria-live="polite">
          <span className="text-(--dash-ash)">
            Izin sekarang (<Code>getApproved</Code>):
          </span>
          {current === undefined ? (
            <StatusPill tone="off">Memeriksa…</StatusPill>
          ) : sameAddress(current, zeroAddress) ? (
            <StatusPill tone="off">Belum ada</StatusPill>
          ) : (
            <StatusPill tone="ok">{who(current, account)}</StatusPill>
          )}
        </p>
      ) : null}
      <AddressField label="Diberi izin" value={spender} onChange={setSpender} />
    </TxForm>
  );
}

function ApproveAll({ address, hasNfts }: { address: Address; hasNfts: boolean }) {
  const { send, account, publicClient } = useWallet();
  const [operator, setOperator] = useState("");
  const op = readAddress(operator).address;

  const status = useRead(
    async () => (account && op ? { op, value: await publicClient.readContract({ address, abi, functionName: "isApprovedForAll", args: [account, op] }) } : undefined),
    [account, op, address],
  );
  const approved = status.data && op && sameAddress(status.data.op, op) ? status.data.value : undefined;
  const name = op ? who(op, account) : undefined;

  return (
    <TxForm
      submitLabel={!name ? "Izinkan operator" : approved ? `Cabut izin ${name}` : `Izinkan ${name}`}
      tone={approved ? "danger" : "primary"}
      blocker={firstBlocker([
        [!operator, "Isi alamat operator"],
        [!op, "Alamat operator belum valid"],
        [approved === undefined, "Memeriksa status…"],
      ])}
      call={`setApprovalForAll(operator, ${approved ? "false" : "true"})`}
      onSubmit={() =>
        send({
          label: approved ? `Cabut izin operator ${shortAddress(op!)}` : `Izinkan ${shortAddress(op!)} memindahkan SEMUA NFT-mu`,
          address,
          abi,
          functionName: "setApprovalForAll",
          args: [op!, !approved],
        })
      }
    >
      <p className="text-sm leading-6 text-(--dash-ash)">Operator boleh memindahkan semua NFT-mu di koleksi ini, sampai izinnya dicabut.</p>
      <AddressField label="Operator" value={operator} onChange={setOperator} />
      {op && account ? (
        <p className="flex flex-wrap items-center gap-2 text-sm" aria-live="polite">
          <span className="text-(--dash-ash)">
            Status (<Code>isApprovedForAll</Code>):
          </span>
          {approved === undefined ? (
            <StatusPill tone="off">Memeriksa…</StatusPill>
          ) : approved ? (
            <StatusPill tone="ok">Diizinkan</StatusPill>
          ) : (
            <StatusPill tone="off">Tidak diizinkan</StatusPill>
          )}
        </p>
      ) : null}
      {hasNfts && op && approved === false ? (
        <Notice tone="warn">Izin ini berlaku untuk semua NFT-mu di koleksi ini, termasuk yang nanti kamu terima. Phishing NFT biasanya meminta izin ini.</Notice>
      ) : null}
    </TxForm>
  );
}

function OperatorTransfer({ address, tokens }: { address: Address; tokens: Token[] }) {
  const { send, account, publicClient } = useWallet();
  const [tokenId, setTokenId] = useState<string | null>(null);
  const [to, setTo] = useState("");
  const toAddr = readAddress(to).address;
  const others = tokens.filter((t) => !sameAddress(t.owner, account));
  const selected = pickToken(others, tokenId);
  const id = selected?.id;
  const owner = selected?.owner;

  const permission = useRead(async () => {
    if (!account || id === undefined || !owner) return undefined;
    const [all, single] = await Promise.all([
      publicClient.readContract({ address, abi, functionName: "isApprovedForAll", args: [owner, account] }),
      publicClient.readContract({ address, abi, functionName: "getApproved", args: [id] }),
    ]);
    return { id, account, allowed: all || sameAddress(single, account) };
  }, [address, account, id, owner]);
  const allowed = permission.data && permission.data.id === id && sameAddress(permission.data.account, account) ? permission.data.allowed : undefined;

  return (
    <TxForm
      submitLabel="Pindahkan sebagai operator"
      tone="secondary"
      blocker={firstBlocker([
        [!selected, "Belum ada NFT milik akun lain"],
        [!to, "Isi alamat tujuan"],
        [!toAddr, "Alamat tujuan belum valid"],
      ])}
      call="transferFrom(from, to, id)"
      onSubmit={() =>
        send({
          label: `transferFrom NFT #${selected!.id} ke ${shortAddress(toAddr!)}`,
          address,
          abi,
          functionName: "transferFrom",
          args: [selected!.owner, toAddr!, selected!.id],
        })
      }
    >
      <p className="text-sm leading-6 text-(--dash-ash)">Pakai izin: pindahkan NFT milik orang lain yang sudah memberi izin ke akunmu.</p>
      <TokenPicker
        label="NFT milik orang lain"
        tokens={others}
        value={selected?.id.toString() ?? null}
        onChange={setTokenId}
        hint={(t, name) => `pemilik: ${who(t.owner, account)}${name ? ` · ${name}` : ""}`}
        empty="Belum ada NFT milik akun lain."
      />
      {selected && account ? (
        <p className="flex flex-wrap items-center gap-2 text-sm" aria-live="polite">
          {allowed === undefined ? (
            <StatusPill tone="off">Memeriksa izin…</StatusPill>
          ) : allowed ? (
            <StatusPill tone="ok">Kamu boleh memindahkan</StatusPill>
          ) : (
            <StatusPill tone="warn">Belum diizinkan: akan ditolak (ERC721InsufficientApproval)</StatusPill>
          )}
        </p>
      ) : null}
      <AddressField label="Alamat tujuan" value={to} onChange={setTo} />
    </TxForm>
  );
}

function ActivityTile({ address }: { address: Address }) {
  const { publicClient, account } = useWallet();
  const label = (a: Address) => (sameAddress(a, zeroAddress) ? "0x0 (mint)" : sameAddress(a, account) ? "kamu" : who(a, account));

  const activity = useRead<EventRow[]>(async () => {
    const [transfers, approvals, operators] = await Promise.all([
      publicClient.getContractEvents({ address, abi, eventName: "Transfer", fromBlock }),
      publicClient.getContractEvents({ address, abi, eventName: "Approval", fromBlock }),
      publicClient.getContractEvents({ address, abi, eventName: "ApprovalForAll", fromBlock }),
    ]);
    const entries: (EventRow & { logIndex: number })[] = [
      ...transfers.map((l) => ({
        logIndex: l.logIndex,
        key: `${l.transactionHash}-${l.logIndex}`,
        kind: "Transfer",
        block: l.blockNumber,
        from: label(l.args.from!),
        to: label(l.args.to!),
        detail: `#${l.args.tokenId}`,
      })),
      ...approvals.map((l) => ({
        logIndex: l.logIndex,
        key: `${l.transactionHash}-${l.logIndex}`,
        kind: "Approval",
        tone: "signal" as const,
        block: l.blockNumber,
        from: label(l.args.owner!),
        to: label(l.args.approved!),
        detail: `#${l.args.tokenId}`,
      })),
      ...operators.map((l) => ({
        logIndex: l.logIndex,
        key: `${l.transactionHash}-${l.logIndex}`,
        kind: "ApprovalForAll",
        tone: "signal" as const,
        block: l.blockNumber,
        from: label(l.args.owner!),
        to: label(l.args.operator!),
        detail: l.args.approved ? "diizinkan" : "dicabut",
      })),
    ];
    // Terbaru di atas: urut blok, lalu urutan log di dalam blok yang sama.
    return entries
      .sort((a, b) => Number(b.block - a.block) || b.logIndex - a.logIndex)
      .slice(0, 12)
      .map(({ logIndex: _, ...row }) => row);
  }, [address, account]);

  return (
    <Tile title="Riwayat event" className="lg:col-span-2">
      <EventLog
        rows={activity.data}
        loading={activity.loading}
        error={activity.error}
        columns={{ from: "Dari / owner", to: "Ke / operator", detail: "Token" }}
        empty="Belum ada event."
        footnote={`Dibaca dari log contract mulai blok ${fromBlock.toString()}.`}
      />
    </Tile>
  );
}
