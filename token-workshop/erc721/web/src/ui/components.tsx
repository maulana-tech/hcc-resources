import { Check, Copy, ExternalLink, Loader2 } from "lucide-react";
import { type FormEvent, type InputHTMLAttributes, type ReactNode, useId, useState } from "react";
import type { Address } from "viem";
import { chain, contractAddress, explorerAddress, isLocal } from "../lib/chain";
import { shortAddress } from "../lib/format";
import { useRead, useWallet } from "../lib/wallet";
import { buttonPrimary, buttonSecondary, field, inset } from "./styles";

/** Sel di dalam .ledger: judul kecil di atas, isi di bawah. */
export function Tile({
  title,
  action,
  children,
  className = "",
  id,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section id={id} className={`flex flex-col p-5 sm:p-6 ${className}`} aria-label={title}>
      <div className="flex min-h-9 items-center justify-between gap-3">
        <h2 className="tile-title">{title}</h2>
        {action}
      </div>
      <div className="mt-4 flex flex-1 flex-col">{children}</div>
    </section>
  );
}

export function PageHeader({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <div className="mb-6 grid gap-3 border border-(--dash-line-solid) bg-(--dash-surface) p-5 sm:p-6">
      <p className="tile-title">{eyebrow}</p>
      <h1 className="page-title">{title}</h1>
      {children}
    </div>
  );
}

export function AddressText({ value, label }: { value: Address; label?: string }) {
  const [copied, setCopied] = useState(false);
  const link = explorerAddress(value);
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 font-mono text-sm">
      <span title={value} className="truncate">
        {label ?? shortAddress(value)}
      </span>
      <button
        type="button"
        className="shrink-0 cursor-pointer text-(--dash-ash) hover:text-(--dash-fg)"
        onClick={() => {
          void navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
        aria-label={`Salin ${value}`}
      >
        {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      </button>
      {link ? (
        <a href={link} target="_blank" rel="noreferrer" className="shrink-0 text-(--dash-ash) hover:text-(--dash-fg)" aria-label="Buka di explorer">
          <ExternalLink className="size-3.5" />
        </a>
      ) : null}
    </span>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-xs font-semibold text-(--dash-fg)/80">
        {label}
      </label>
      {children(id)}
      {hint ? <p className="text-xs text-(--dash-ash)">{hint}</p> : null}
    </div>
  );
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${field} ${props.className ?? ""}`} autoComplete="off" spellCheck={false} />;
}

/** Form dengan tombol kirim yang menampilkan status sibuk selama transaksi berjalan. */
export function TxForm({
  onSubmit,
  submitLabel,
  disabled,
  secondary,
  children,
  footer,
}: {
  onSubmit: () => Promise<unknown>;
  submitLabel: string;
  disabled?: boolean;
  secondary?: boolean;
  children?: ReactNode;
  footer?: ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  const { account } = useWallet();
  const handle = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await onSubmit();
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={handle} className="grid gap-3">
      {children}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button type="submit" className={secondary ? buttonSecondary : buttonPrimary} disabled={busy || disabled || !account}>
          {busy ? <Loader2 className="animate-spin" aria-hidden /> : null}
          {submitLabel}
        </button>
        {!account ? <span className="text-xs text-(--dash-ash)">Hubungkan wallet dulu.</span> : footer}
      </div>
    </form>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "warn" | "error"; children: ReactNode }) {
  const color = tone === "error" ? "border-(--err)/40 text-(--err)" : tone === "warn" ? "border-(--signal)/50" : "border-(--dash-line)";
  return <div className={`${inset} ${color} px-3 py-2.5 text-sm leading-6`}>{children}</div>;
}

export function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className="grid content-start gap-1">
      <p className="text-xs text-(--dash-ash)">{label}</p>
      <p className="text-lg font-semibold tabular-nums">{value}</p>
      {sub ? <p className="text-xs text-(--dash-ash)">{sub}</p> : null}
    </div>
  );
}

export function Code({ children }: { children: ReactNode }) {
  return <code className="rounded bg-(--dash-tint) px-1.5 py-0.5 font-mono text-[0.85em]">{children}</code>;
}

/**
 * Pastikan alamat contract sudah diatur dan benar-benar ada di jaringan.
 * Kalau belum, tampilkan langkah setup alih-alih halaman yang rusak.
 */
export function ContractGate({ deployCommand, children }: { deployCommand: string; children: ReactNode }) {
  const { publicClient } = useWallet();
  const code = useRead(
    async () => (contractAddress ? ((await publicClient.getCode({ address: contractAddress })) ?? "0x") : "0x"),
    [],
  );

  if (contractAddress && code.data && code.data !== "0x") return <>{children}</>;

  const reason = !contractAddress
    ? "Alamat contract belum diatur."
    : code.error
      ? `Tidak bisa menghubungi ${chain.name}: ${code.error}`
      : code.loading
        ? null
        : `Tidak ada contract di ${contractAddress} pada jaringan ${chain.name}. Kalau Anvil baru dijalankan ulang, deploy lagi.`;

  if (!reason) return <p className="text-sm text-(--dash-ash)">Memeriksa contract…</p>;

  return (
    <div className="ledger">
      <Tile title="Siapkan contract dulu">
        <Notice tone="warn">{reason}</Notice>
        <ol className="mt-4 grid list-decimal gap-3 pl-5 text-sm leading-6">
          {isLocal ? (
            <li>
              Jalankan blockchain lokal di terminal lain: <Code>anvil</Code>
            </li>
          ) : null}
          <li>
            Dari folder token ini, deploy contract:
            <pre className={`${inset} mt-2 overflow-x-auto p-3 font-mono text-xs leading-5`}>{deployCommand}</pre>
          </li>
          <li>
            Dari folder <Code>web/</Code>: <Code>{isLocal ? "npm run use:local" : "npm run use:sepolia"}</Code>, lalu jalankan
            ulang <Code>npm run dev</Code>.
          </li>
        </ol>
      </Tile>
    </div>
  );
}

/** Daftar eksperimen untuk peserta: tiap langkah punya hasil yang bisa diamati. */
export function Practice({ items, className = "" }: { items: { try: ReactNode; expect: ReactNode }[]; className?: string }) {
  return (
    <Tile title="Latihan: coba dan amati" className={className}>
      <ol className="grid gap-3 text-sm leading-6">
        {items.map((it, i) => (
          <li key={i} className="grid grid-cols-[1.75rem_1fr] gap-x-2">
            <span className="flex size-6 items-center justify-center rounded-full border border-(--dash-line-strong) text-xs font-semibold tabular-nums">
              {i + 1}
            </span>
            <div>
              <p>{it.try}</p>
              <p className="text-(--dash-ash)">→ {it.expect}</p>
            </div>
          </li>
        ))}
      </ol>
    </Tile>
  );
}
