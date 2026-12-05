import { Check, ChevronDown, Copy, Layers, LogOut, Moon, Sparkles, Sun, Wallet, Coins } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { chain, DEV_ACCOUNTS, isLocal, STANDARDS, type StandardId } from "../lib/chain";
import { shortAddress } from "../lib/format";
import { useWallet } from "../lib/wallet";
import { DitherField } from "./DitherField";
import { buttonPrimary, buttonSecondary, chip, focusRing, iconButton } from "./styles";

const ICONS: Record<StandardId, typeof Coins> = { erc20: Coins, erc721: Sparkles, erc1155: Layers };
const MODE_KEY = "token-workshop.mode";
type Mode = "light" | "dark";

function useMode() {
  const [mode, setMode] = useState<Mode>(() => {
    const saved = localStorage.getItem(MODE_KEY);
    if (saved === "light" || saved === "dark") return saved;
    return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  });
  useEffect(() => {
    document.documentElement.dataset.mode = mode;
    localStorage.setItem(MODE_KEY, mode);
  }, [mode]);
  return { mode, toggle: () => setMode((m) => (m === "dark" ? "light" : "dark")) };
}

export function Shell({ standard, children }: { standard: StandardId; children: ReactNode }) {
  const { mode, toggle } = useMode();
  const current = STANDARDS.find((s) => s.id === standard)!;
  const dither = mode === "dark" ? { light: "#151310", dark: "#1c5f94" } : { light: "#faf7f0", dark: "#5ea6e5" };

  return (
    <div className="relative isolate min-h-svh overflow-x-clip">
      <div aria-hidden className="fixed inset-0 -z-10">
        <DitherField {...dither} />
      </div>

      <div className="relative flex min-h-svh">
        <aside className="hidden w-[5.5rem] shrink-0 lg:block">
          <div className="sticky top-4 ml-4 flex h-[calc(100svh-2rem)] w-14 flex-col items-center border border-(--dash-line-solid) bg-(--dash-surface) py-4">
            <a href={current.href} aria-label="Token Workshop" className={`rounded-(--dash-radius-sm) p-1 ${focusRing}`}>
              <img src="/favicon.svg" alt="" className="size-7" />
            </a>
            <nav aria-label="Standar token" className="flex flex-1 flex-col items-center">
              <ul className="my-auto grid gap-2">
                {STANDARDS.map((s) => {
                  const Icon = ICONS[s.id];
                  const active = s.id === standard;
                  return (
                    <li key={s.id}>
                      <a
                        href={s.href}
                        aria-current={active ? "page" : undefined}
                        className={`group relative flex size-10 items-center justify-center rounded-full transition-colors ${focusRing} ${
                          active
                            ? "bg-(--dash-fg) text-(--dash-surface)"
                            : "text-(--dash-ash) hover:bg-(--dash-tint) hover:text-(--dash-fg)"
                        }`}
                      >
                        <Icon className="size-[1.125rem]" strokeWidth={1.6} aria-hidden />
                        <span className="pointer-events-none absolute left-12 z-20 hidden border border-(--dash-line-strong) bg-(--dash-surface) px-2 py-1 text-xs font-semibold whitespace-nowrap text-(--dash-fg) group-hover:block">
                          {s.label} · {s.name}
                        </span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </nav>
            <button type="button" className={iconButton} onClick={toggle} aria-label="Ganti mode terang/gelap">
              {mode === "dark" ? <Sun aria-hidden /> : <Moon aria-hidden />}
            </button>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:pr-10 lg:pl-6">
            <div className="flex min-w-0 items-center gap-3">
              <img src="/favicon.svg" alt="" className="size-7 lg:hidden" />
              <span className="tile-title truncate">Token Workshop · {current.label}</span>
              <span className={chip}>
                <span className={`size-1.5 rounded-full ${isLocal ? "bg-(--signal)" : "bg-(--ok)"}`} aria-hidden />
                {chain.name}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" className={`${iconButton} lg:hidden`} onClick={toggle} aria-label="Ganti mode terang/gelap">
                {mode === "dark" ? <Sun aria-hidden /> : <Moon aria-hidden />}
              </button>
              <WalletButton />
            </div>
          </header>

          <main className="mx-auto w-full max-w-6xl px-4 pt-2 pb-28 sm:px-6 lg:pr-10 lg:pb-16 lg:pl-6">{children}</main>
        </div>
      </div>

      <nav
        aria-label="Standar token"
        className="fixed right-3 bottom-3 left-3 z-40 grid grid-cols-3 border border-(--dash-line-solid) bg-(--dash-surface) lg:hidden"
      >
        {STANDARDS.map((s) => {
          const Icon = ICONS[s.id];
          const active = s.id === standard;
          return (
            <a
              key={s.id}
              href={s.href}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold ${active ? "text-(--dash-fg)" : "text-(--dash-ash)"}`}
            >
              <Icon className="size-4" strokeWidth={1.6} aria-hidden />
              {s.label}
            </a>
          );
        })}
      </nav>
    </div>
  );
}

function WalletButton() {
  const { account, connection, hasInjected, wrongChain, connectInjected, connectDev, disconnect, switchChain } = useWallet();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  if (wrongChain) {
    return (
      <button type="button" className={buttonPrimary} onClick={() => void switchChain()}>
        Ganti jaringan ke {chain.name}
      </button>
    );
  }

  const devLabel = connection?.kind === "dev" ? DEV_ACCOUNTS[connection.index].label : undefined;
  const item =
    "flex w-full cursor-pointer items-center gap-2 px-3 py-2.5 text-left text-sm hover:bg-(--dash-tint) disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        className={account ? buttonSecondary : buttonPrimary}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <Wallet aria-hidden />
        {account ? <span className="font-mono normal-case tracking-normal">{shortAddress(account)}</span> : "Hubungkan"}
        <ChevronDown aria-hidden />
      </button>
      {open ? (
        <div role="menu" className="absolute right-0 z-50 mt-2 w-72 border border-(--dash-line-strong) bg-(--dash-surface) py-1">
          {account ? (
            <div className="border-b border-(--dash-line) px-3 py-2.5">
              <p className="tile-title">{devLabel ?? "Wallet browser"}</p>
              <button
                type="button"
                className="mt-1 flex cursor-pointer items-center gap-1.5 font-mono text-xs text-(--dash-fg)/80 hover:text-(--dash-fg)"
                onClick={() => {
                  void navigator.clipboard.writeText(account);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
              >
                {account} {copied ? <Check className="size-3.5 shrink-0" /> : <Copy className="size-3.5 shrink-0" />}
              </button>
            </div>
          ) : null}
          <button type="button" role="menuitem" className={item} onClick={() => { setOpen(false); void connectInjected(); }} disabled={!hasInjected}>
            <Wallet className="size-4" aria-hidden /> {hasInjected ? "Wallet browser (MetaMask, dll.)" : "Wallet browser tidak terpasang"}
          </button>
          {isLocal ? (
            <>
              <p className="tile-title px-3 pt-3 pb-1">Akun dev Anvil (lokal saja)</p>
              {DEV_ACCOUNTS.map((dev, i) => (
                <button
                  key={dev.address}
                  type="button"
                  role="menuitem"
                  className={item}
                  onClick={() => { connectDev(i); setOpen(false); }}
                >
                  <span className={`size-2 rounded-full ${connection?.kind === "dev" && connection.index === i ? "bg-(--signal)" : "bg-(--dash-line-strong)"}`} aria-hidden />
                  <span className="flex-1">{dev.label}</span>
                  <span className="font-mono text-xs text-(--dash-ash)">{shortAddress(dev.address)}</span>
                </button>
              ))}
            </>
          ) : null}
          {account ? (
            <button type="button" role="menuitem" className={`${item} border-t border-(--dash-line) text-(--err)`} onClick={() => { disconnect(); setOpen(false); }}>
              <LogOut className="size-4" aria-hidden /> Putuskan
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
