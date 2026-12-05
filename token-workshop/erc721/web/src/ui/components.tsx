import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { Select } from "@base-ui/react/select";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  Copy,
  ExternalLink,
  ImageOff,
  Info,
  Loader2,
  TriangleAlert,
} from "lucide-react";
import { type FormEvent, type InputHTMLAttributes, type ReactNode, useId, useState } from "react";
import type { Address } from "viem";
import { chain, contractAddress, DEV_ACCOUNTS, explorerAddress, isLocal } from "../lib/chain";
import { formatAmount, plainAmount, readAddress, readAmount, sameAddress, shortAddress } from "../lib/format";
import { useMetadata } from "../lib/metadata";
import { useRead, useWallet } from "../lib/wallet";
import { buttonDanger, buttonPrimary, buttonSecondary, field, focusRing, inset, menuItem, pill, popup } from "./styles";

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
    <section id={id} className={`flex min-w-0 flex-col p-5 sm:p-6 ${className}`} aria-label={title}>
      <div className="flex min-h-9 flex-wrap items-center justify-between gap-3">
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

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={`-m-1 shrink-0 cursor-pointer rounded-full p-1 text-(--dash-ash) hover:text-(--dash-fg) ${focusRing}`}
      onClick={() => {
        void navigator.clipboard.writeText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      aria-label={label}
    >
      {copied ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
      <span className="sr-only" aria-live="polite">
        {copied ? "Disalin" : ""}
      </span>
    </button>
  );
}

export function AddressText({ value, label }: { value: Address; label?: string }) {
  const link = explorerAddress(value);
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 font-mono text-sm">
      <span title={value} className="truncate">
        {label ?? shortAddress(value)}
      </span>
      <CopyButton value={value} label={`Salin ${value}`} />
      {link ? (
        <a
          href={link}
          target="_blank"
          rel="noreferrer"
          className={`-m-1 shrink-0 rounded-full p-1 text-(--dash-ash) hover:text-(--dash-fg) ${focusRing}`}
          aria-label="Buka di explorer"
        >
          <ExternalLink className="size-3.5" aria-hidden />
        </a>
      ) : null}
    </span>
  );
}

export type FieldA11y = { labelId: string; describedBy?: string; invalid: boolean };

/**
 * Label + kontrol + satu baris pesan. Urutan pesan: error, lalu warn, lalu hint.
 * Kontrol biasa memakai `id`; kontrol grup (Segmented, ChoiceCards, OptionSelect) memakai `a11y.labelId`.
 */
export function Field({
  label,
  hint,
  error,
  warn,
  group,
  children,
}: {
  label: string;
  hint?: ReactNode;
  error?: ReactNode;
  warn?: ReactNode;
  /** true untuk kontrol grup (Segmented, ChoiceCards): label tidak memakai htmlFor. */
  group?: boolean;
  children: (id: string, a11y: FieldA11y) => ReactNode;
}) {
  const id = useId();
  const labelId = `${id}-label`;
  const msgId = `${id}-msg`;
  const message = error ?? warn ?? hint;
  return (
    <div className="grid min-w-0 content-start gap-1.5">
      {group ? (
        <span id={labelId} className="text-sm font-semibold text-(--dash-fg)">
          {label}
        </span>
      ) : (
        <label id={labelId} htmlFor={id} className="text-sm font-semibold text-(--dash-fg)">
          {label}
        </label>
      )}
      {children(id, { labelId, describedBy: message ? msgId : undefined, invalid: !!error })}
      {message ? (
        <p
          id={msgId}
          className={`flex items-start gap-1.5 text-[13px] leading-5 ${error ? "text-(--err)" : warn ? "text-(--signal-ink)" : "text-(--dash-ash)"}`}
        >
          {error ? (
            <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          ) : warn ? (
            <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          ) : null}
          <span className="min-w-0">{message}</span>
        </p>
      ) : null}
    </div>
  );
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${field} ${props.className ?? ""}`} autoComplete="off" spellCheck={false} />;
}

/** Pesan pertama yang kondisinya true, untuk TxForm `blocker`. */
export function firstBlocker(checks: [boolean, string][]): string | undefined {
  return checks.find(([when]) => when)?.[1];
}

/**
 * Form transaksi. Kalau belum bisa dikirim, tombol tetap terlihat dan alasannya ditulis di sebelahnya.
 * `call` menampilkan fungsi contract yang dipanggil.
 */
export function TxForm({
  onSubmit,
  submitLabel,
  blocker,
  tone = "primary",
  call,
  children,
}: {
  onSubmit: () => Promise<unknown>;
  submitLabel: string;
  blocker?: string | false;
  tone?: "primary" | "secondary" | "danger";
  call?: ReactNode;
  children?: ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  const { account } = useWallet();
  const reasonId = useId();
  const reason = !account ? "Hubungkan wallet dulu (tombol kanan atas)." : blocker || undefined;
  const handle = async (e: FormEvent) => {
    e.preventDefault();
    if (reason || busy) return;
    setBusy(true);
    try {
      await onSubmit();
    } finally {
      setBusy(false);
    }
  };
  const cls = tone === "danger" ? buttonDanger : tone === "secondary" ? buttonSecondary : buttonPrimary;
  return (
    <form onSubmit={handle} className="grid gap-4">
      {children}
      <div className="grid gap-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <button
            type="submit"
            className={cls}
            disabled={busy}
            aria-disabled={reason ? true : undefined}
            aria-describedby={reason ? reasonId : undefined}
          >
            {busy ? <Loader2 className="animate-spin" aria-hidden /> : null}
            {submitLabel}
          </button>
          {reason ? (
            <span id={reasonId} className="inline-flex items-center gap-1.5 text-[13px] text-(--dash-ash)">
              <Info className="size-3.5 shrink-0" aria-hidden />
              {reason}
            </span>
          ) : null}
        </div>
        {call ? (
          <p className="overflow-x-auto text-xs whitespace-nowrap text-(--dash-ash)">
            Memanggil <Code>{call}</Code>
          </p>
        ) : null}
      </div>
    </form>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "warn" | "error" | "ok"; children: ReactNode }) {
  const color =
    tone === "error"
      ? "border-(--err)/40 text-(--err)"
      : tone === "warn"
        ? "border-(--signal)/50"
        : tone === "ok"
          ? "border-(--ok)/50"
          : "border-(--dash-line)";
  const Icon = tone === "error" ? CircleAlert : tone === "warn" ? TriangleAlert : tone === "ok" ? CheckCircle2 : Info;
  const iconColor = tone === "error" ? "text-(--err)" : tone === "warn" ? "text-(--signal-ink)" : tone === "ok" ? "text-(--ok)" : "text-(--dash-ash)";
  return (
    <div className={`${inset} ${color} flex gap-2.5 px-3 py-2.5 text-sm leading-6`}>
      <Icon className={`mt-1 size-4 shrink-0 ${iconColor}`} aria-hidden />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/** Pil status kecil: "Diizinkan", "Bukan minter", dll. */
export function StatusPill({ tone, children }: { tone: "ok" | "off" | "warn"; children: ReactNode }) {
  const cls =
    tone === "ok"
      ? "border-(--ok)/50 text-(--ok)"
      : tone === "warn"
        ? "border-(--signal)/60 text-(--signal-ink)"
        : "border-(--dash-line-strong) text-(--dash-ash)";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cls}`}>
      {tone === "ok" ? <Check className="size-3" aria-hidden /> : null}
      {children}
    </span>
  );
}

export function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className="grid content-start gap-1">
      <p className="text-[13px] text-(--dash-ash)">{label}</p>
      <p className="text-lg font-semibold tabular-nums">{value}</p>
      {sub ? <p className="text-xs text-(--dash-ash)">{sub}</p> : null}
    </div>
  );
}

export function Code({ children }: { children: ReactNode }) {
  return <code className="rounded bg-(--dash-tint) px-1.5 py-0.5 font-mono text-[0.85em]">{children}</code>;
}

// ---------------------------------------------------------------------------
// Pilihan

type SegmentOption<V extends string> = { value: V; label: ReactNode; disabled?: boolean; title?: string };

/** Pil berisi 2 sampai 4 pilihan yang semuanya terlihat sekaligus (pola Segmented dari Zua). */
export function Segmented<V extends string>({
  value,
  onChange,
  options,
  className = "",
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
}: {
  value: V;
  onChange: (value: V) => void;
  options: readonly SegmentOption<V>[];
  className?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      className={`flex h-10 w-full min-w-0 gap-1 rounded-full border border-(--dash-line-strong) p-1 ${className}`}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            disabled={o.disabled}
            title={o.title}
            onClick={() => onChange(o.value)}
            className={`h-full min-w-0 flex-1 cursor-pointer truncate rounded-full px-3 text-[13px] font-semibold whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${focusRing} ${
              active ? "bg-(--dash-fg) text-(--dash-surface)" : "text-(--dash-ash) hover:bg-(--dash-tint) hover:text-(--dash-fg)"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export type ChoiceOption<V extends string> = {
  value: V;
  label: ReactNode;
  sub?: ReactNode;
  media?: ReactNode;
  aside?: ReactNode;
  disabled?: boolean;
};

/** Kartu pilihan bergambar untuk daftar pendek (contoh sertifikat, jenis item). Panah keyboard berpindah pilihan. */
export function ChoiceCards<V extends string>({
  value,
  onChange,
  options,
  columns = 2,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
}: {
  value: V;
  onChange: (value: V) => void;
  options: readonly ChoiceOption<V>[];
  columns?: 2 | 3 | 4;
  "aria-label"?: string;
  "aria-labelledby"?: string;
}) {
  const cols = columns === 4 ? "sm:grid-cols-4" : columns === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2";
  return (
    <RadioGroup
      value={value}
      onValueChange={(v) => onChange(v as V)}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      className={`grid grid-cols-2 gap-2 ${cols}`}
    >
      {options.map((o) => (
        <Radio.Root
          key={o.value}
          value={o.value}
          disabled={o.disabled}
          className={`group relative flex min-w-0 cursor-pointer flex-col gap-1.5 rounded-(--dash-radius-sm) border border-(--dash-line-strong) bg-(--dash-bg) p-2 text-left transition-colors hover:border-(--dash-fg)/50 hover:bg-(--dash-tint) data-checked:border-(--dash-fg) data-checked:ring-1 data-checked:ring-(--dash-fg) data-disabled:cursor-not-allowed data-disabled:opacity-50 ${focusRing}`}
        >
          {o.media ? <span className="block overflow-hidden rounded-[calc(var(--dash-radius-sm)-2px)]">{o.media}</span> : null}
          <span className="line-clamp-2 text-sm font-semibold leading-5">{o.label}</span>
          {o.sub ? <span className="font-mono text-xs text-(--dash-ash)">{o.sub}</span> : null}
          {o.aside ? <span className="text-xs text-(--dash-fg)/80">{o.aside}</span> : null}
          <span className="absolute top-1.5 right-1.5 hidden size-5 items-center justify-center rounded-full bg-(--dash-fg) text-(--dash-surface) group-data-checked:flex">
            <Check className="size-3" strokeWidth={3} aria-hidden />
          </span>
        </Radio.Root>
      ))}
    </RadioGroup>
  );
}

export type SelectOption<V extends string> = { value: V; label: string; hint?: string; thumb?: ReactNode; disabled?: boolean };

/** Pengganti <select> bawaan browser: daftar bergaya Zua dengan thumbnail dan tanda centang. */
export function OptionSelect<V extends string>({
  value,
  onValueChange,
  options,
  placeholder = "Pilih…",
  id,
  disabled,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
}: {
  value: V | null;
  onValueChange: (value: V) => void;
  options: readonly SelectOption<V>[];
  placeholder?: string;
  id?: string;
  disabled?: boolean;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
}) {
  const selected = options.find((o) => o.value === value);
  return (
    <Select.Root
      value={value}
      onValueChange={(v) => {
        if (v !== null) onValueChange(v as V);
      }}
      items={options.map((o) => ({ value: o.value, label: o.label }))}
      disabled={disabled}
    >
      <Select.Trigger
        id={id}
        aria-labelledby={ariaLabelledBy}
        aria-describedby={ariaDescribedBy}
        className={`${field} group flex h-auto min-h-11 cursor-pointer items-center gap-2.5 py-1.5 text-left data-popup-open:border-(--dash-fg)`}
      >
        <span className="flex min-w-0 flex-1 items-center gap-2.5">
          {selected ? (
            <>
              {selected.thumb ? <span className="size-8 shrink-0 overflow-hidden rounded">{selected.thumb}</span> : null}
              <span className="grid min-w-0">
                <span className="truncate font-semibold">{selected.label}</span>
                {selected.hint ? <span className="truncate text-xs text-(--dash-ash)">{selected.hint}</span> : null}
              </span>
            </>
          ) : (
            <span className="text-(--dash-fg)/45">{placeholder}</span>
          )}
        </span>
        <Select.Icon className="flex shrink-0 text-(--dash-ash)">
          <ChevronDown className="size-4 transition-transform group-data-popup-open:rotate-180" aria-hidden />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner className="z-50 outline-none" sideOffset={6} alignItemWithTrigger={false}>
          <Select.Popup className={`${popup} max-h-(--available-height) w-(--anchor-width) min-w-56 overflow-y-auto`}>
            {options.map((o) => (
              <Select.Item key={o.value} value={o.value} disabled={o.disabled} className={menuItem}>
                {o.thumb ? <span className="size-9 shrink-0 overflow-hidden rounded">{o.thumb}</span> : null}
                <Select.ItemText className="grid min-w-0 flex-1">
                  <span className="truncate font-semibold">{o.label}</span>
                  {o.hint ? <span className="truncate text-xs text-(--dash-ash)">{o.hint}</span> : null}
                </Select.ItemText>
                <Select.ItemIndicator className="shrink-0">
                  <Check className="size-4" aria-hidden />
                </Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}

/** Gambar kecil dari URI metadata. Membedakan "masih memuat" dari "gagal". */
export function MetaThumb({ uri, alt, className = "" }: { uri?: string; alt?: string; className?: string }) {
  const meta = useMetadata(uri);
  if (meta.image) return <img src={meta.image} alt={alt ?? meta.data?.name ?? ""} className={`size-full object-cover ${className}`} />;
  if (meta.error || !uri)
    return (
      <span className={`flex size-full items-center justify-center bg-(--dash-tint) text-(--dash-ash) ${className}`} title={meta.error}>
        <ImageOff className="size-4" aria-hidden />
      </span>
    );
  return <span className={`block size-full animate-pulse bg-(--dash-tint) ${className}`} aria-label="Memuat gambar" />;
}

// ---------------------------------------------------------------------------
// Kolom alamat dan jumlah

/** Nama yang dikenal untuk sebuah alamat: "akunmu", "Anvil #1", "contract ini". */
export function knownName(address: string | undefined, account?: string): string | undefined {
  if (!address) return undefined;
  if (sameAddress(address, account)) return "akunmu";
  if (sameAddress(address, contractAddress)) return "contract ini";
  if (isLocal) return DEV_ACCOUNTS.find((d) => sameAddress(d.address, address))?.name;
  return undefined;
}

export type AddressSuggestion = { label: string; address: Address; sub?: string };

/**
 * Kolom alamat untuk pemula: pilihan cepat ("Saya", akun Anvil), validasi langsung, dan nama alamat yang dikenal.
 * Baca hasilnya di parent dengan `readAddress(text)` (atau akun sendiri kalau `emptyIsSelf` dan kolom kosong).
 */
export function AddressField({
  label,
  value,
  onChange,
  emptyIsSelf,
  suggestions = [],
  hint,
  warnSelf,
  contractWarning = "Ini alamat contract itu sendiri. Contract ini tidak dirancang menerima token, jadi transaksinya bisa ditolak atau tokennya terkunci.",
}: {
  label: string;
  value: string;
  onChange: (text: string) => void;
  emptyIsSelf?: boolean;
  suggestions?: AddressSuggestion[];
  hint?: ReactNode;
  warnSelf?: boolean;
  contractWarning?: ReactNode;
}) {
  const { account } = useWallet();
  const [touched, setTouched] = useState(false);
  const parsed = readAddress(value);
  const showError = parsed.error && (!parsed.partial || touched);
  const name = knownName(parsed.address, account);

  let message: ReactNode = hint;
  let warn: ReactNode;
  if (!value && emptyIsSelf) message = account ? `Kosong = akunmu sendiri (${knownName(account, undefined) ?? shortAddress(account)})` : "Kosong = akunmu sendiri";
  if (parsed.partial && !touched) message = parsed.error;
  if (parsed.address) {
    message = (
      <span className="inline-flex items-center gap-1 text-(--ok)">
        <Check className="size-3.5" aria-hidden /> Alamat valid{name ? ` · ${name}` : ""}
      </span>
    );
    if (sameAddress(parsed.address, contractAddress)) warn = contractWarning;
    else if (warnSelf && sameAddress(parsed.address, account)) warn = "Ini alamatmu sendiri: saldo tidak akan berubah.";
  }

  const chips: AddressSuggestion[] = [];
  if (account) chips.push({ label: "Saya", address: account });
  if (isLocal) for (const d of DEV_ACCOUNTS) if (!sameAddress(d.address, account)) chips.push({ label: d.name, address: d.address });
  for (const s of suggestions) {
    const existing = chips.find((c) => sameAddress(c.address, s.address));
    if (existing) existing.sub = s.sub ?? existing.sub;
    else chips.push(s);
  }

  return (
    <Field label={label} hint={message} warn={warn} error={showError ? parsed.error : undefined}>
      {(id, a11y) => (
        <div className="grid gap-2">
          <TextInput
            id={id}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onBlur={() => setTouched(true)}
            placeholder="Tempel alamat 0x… atau pilih di bawah"
            aria-invalid={a11y.invalid || undefined}
            aria-describedby={a11y.describedBy}
            className="font-mono text-[13px]"
          />
          <div className="flex flex-wrap gap-1.5" role="group" aria-label={`Pilihan cepat untuk ${label}`}>
            {!account ? (
              <button type="button" className={pill} disabled title="Hubungkan wallet dulu">
                Saya
              </button>
            ) : null}
            {chips.map((c) => {
              const pressed = sameAddress(parsed.address, c.address) || (c.label === "Saya" && emptyIsSelf && !value);
              return (
                <button
                  key={c.address}
                  type="button"
                  className={pill}
                  aria-pressed={pressed}
                  title={c.address}
                  onClick={() => {
                    onChange(c.label === "Saya" && emptyIsSelf ? "" : c.address);
                    setTouched(false);
                  }}
                >
                  {c.label}
                  {c.sub ? <span className="font-normal opacity-75">· {c.sub}</span> : null}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </Field>
  );
}

/**
 * Kolom jumlah dengan satuan, tombol MAX, dan pratinjau angka mentah yang dikirim ke contract.
 * Melebihi `max` hanya peringatan: latihan justru ingin peserta melihat transaksi ditolak.
 */
export function AmountField({
  label,
  value,
  onChange,
  unit,
  decimals,
  max,
  maxLabel = "Maksimal",
  overMaxWarning,
  hint,
}: {
  label: string;
  value: string;
  onChange: (text: string) => void;
  unit: string;
  decimals: number;
  max?: bigint;
  maxLabel?: string;
  overMaxWarning?: ReactNode;
  hint?: ReactNode;
}) {
  const parsed = readAmount(value, decimals);
  const over = parsed.value !== undefined && max !== undefined && parsed.value > max;
  let message: ReactNode = hint ?? (max !== undefined ? `${maxLabel}: ${formatAmount(max, decimals)} ${unit}` : undefined);
  if (parsed.value !== undefined && decimals > 0)
    message = (
      <>
        = {formatAmount(parsed.value, decimals)} {unit} · dikirim ke contract sebagai <span className="font-mono break-all">{parsed.value.toString()}</span>
      </>
    );
  return (
    <Field label={label} hint={message} warn={over ? overMaxWarning : undefined} error={parsed.error}>
      {(id, a11y) => (
        <div className="relative">
          <TextInput
            id={id}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            inputMode={decimals === 0 ? "numeric" : "decimal"}
            aria-invalid={a11y.invalid || undefined}
            aria-describedby={a11y.describedBy}
            className={`tabular-nums ${max !== undefined ? "pr-32" : "pr-20"}`}
          />
          <span className="absolute inset-y-0 right-3 flex items-center gap-2">
            {max !== undefined ? (
              <button
                type="button"
                className={`h-6 cursor-pointer rounded-full border border-(--dash-line-strong) px-2 text-[11px] font-bold tracking-wide text-(--dash-ash) hover:border-(--dash-fg) hover:text-(--dash-fg) disabled:opacity-40 ${focusRing}`}
                onClick={() => onChange(plainAmount(max, decimals))}
                disabled={max === 0n}
                title={`${maxLabel}: ${formatAmount(max, decimals)} ${unit}`}
              >
                MAX
              </button>
            ) : null}
            <span className="max-w-16 truncate font-mono text-xs text-(--dash-ash)">{unit}</span>
          </span>
        </div>
      )}
    </Field>
  );
}

// ---------------------------------------------------------------------------
// Riwayat event

export type EventRow = { key: string; block: bigint; kind: string; tone?: "signal" | "default"; from: ReactNode; to: ReactNode; detail: ReactNode };

/** Tabel event di desktop, kartu bertumpuk di layar kecil. */
export function EventLog({
  rows,
  loading,
  error,
  columns,
  empty,
  footnote,
}: {
  rows?: EventRow[];
  loading: boolean;
  error?: string;
  columns: { from: string; to: string; detail: string };
  empty: ReactNode;
  footnote: ReactNode;
}) {
  return (
    <>
      {rows?.length ? (
        <>
          <table className="hidden w-full text-left text-sm sm:table">
            <thead className="text-xs text-(--dash-ash)">
              <tr className="border-b border-(--dash-line)">
                <th className="py-2 pr-4 font-semibold">Blok</th>
                <th className="py-2 pr-4 font-semibold">Event</th>
                <th className="py-2 pr-4 font-semibold">{columns.from}</th>
                <th className="py-2 pr-4 font-semibold">{columns.to}</th>
                <th className="py-2 text-right font-semibold">{columns.detail}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key} className="border-b border-(--dash-line) last:border-0">
                  <td className="py-2.5 pr-4 font-mono text-xs text-(--dash-ash)">{r.block.toString()}</td>
                  <td className={`py-2.5 pr-4 font-semibold ${r.tone === "signal" ? "text-(--signal-ink)" : ""}`}>{r.kind}</td>
                  <td className="py-2.5 pr-4 font-mono text-xs">{r.from}</td>
                  <td className="py-2.5 pr-4 font-mono text-xs">{r.to}</td>
                  <td className="py-2.5 text-right text-sm font-semibold tabular-nums">{r.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <ul className="grid gap-2 sm:hidden">
            {rows.map((r) => (
              <li key={r.key} className={`${inset} grid gap-1 px-3 py-2.5 text-sm`}>
                <div className="flex items-center justify-between gap-2">
                  <span className={`inline-flex items-center gap-1.5 font-semibold ${r.tone === "signal" ? "text-(--signal-ink)" : ""}`}>
                    <span className={`size-1.5 rounded-full ${r.tone === "signal" ? "bg-(--signal)" : "bg-(--dash-fg)"}`} aria-hidden />
                    {r.kind}
                  </span>
                  <span className="font-mono text-xs text-(--dash-ash)">blok {r.block.toString()}</span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <span className="font-mono text-xs">
                    {r.from} → {r.to}
                  </span>
                  <span className="font-semibold tabular-nums">{r.detail}</span>
                </div>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <div className={`${inset} px-3 py-4 text-sm text-(--dash-ash)`}>{error ?? (loading ? "Membaca event…" : empty)}</div>
      )}
      <p className="mt-3 text-xs text-(--dash-ash)">{footnote}</p>
    </>
  );
}

// ---------------------------------------------------------------------------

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
