import { Menu } from "@base-ui/react/menu";
import { Check, ChevronDown, Coins, Copy, ExternalLink, Layers, LogOut, Moon, Sparkles, Sun, Wallet } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { chain, DEV_ACCOUNTS, isLocal, STANDARDS, type StandardId } from "../lib/chain";
import { shortAddress } from "../lib/format";
import { useWallet } from "../lib/wallet";
import { DitherField } from "./DitherField";
import { buttonPrimary, buttonSecondary, chip, focusRing, iconButton, menuItem, popup } from "./styles";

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

/** `devHints` menjelaskan peran tiap akun Anvil di latihan app ini, misalnya { 1: "bukan owner · coba Mint" }. */
export function Shell({
  standard,
  devHints = {},
  children,
}: {
  standard: StandardId;
  devHints?: Partial<Record<number, string>>;
  children: ReactNode;
}) {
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
                        <span className="pointer-events-none absolute left-12 z-20 hidden border border-(--dash-line-strong) bg-(--dash-surface) px-2 py-1 text-xs font-semibold whitespace-nowrap text-(--dash-fg) group-hover:block group-focus-visible:block">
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
              <span className="tile-title hidden truncate min-[430px]:inline">
                <span className="hidden sm:inline">Token Workshop · </span>
                {current.label}
              </span>
              <span className={chip}>
                <span className={`size-1.5 rounded-full ${isLocal ? "bg-(--signal)" : "bg-(--ok)"}`} aria-hidden />
                {chain.name}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" className={`${iconButton} lg:hidden`} onClick={toggle} aria-label="Ganti mode terang/gelap">
                {mode === "dark" ? <Sun aria-hidden /> : <Moon aria-hidden />}
              </button>
              <WalletButton devHints={devHints} />
            </div>
          </header>

          <main className="mx-auto w-full max-w-6xl px-4 pt-2 pb-28 sm:px-6 lg:pr-10 lg:pb-16 lg:pl-6">{children}</main>
        </div>
      </div>

      <nav
        aria-label="Standar token"
        className="fixed right-3 bottom-3 left-3 z-40 grid grid-cols-3 gap-1 border border-(--dash-line-solid) bg-(--dash-surface) p-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgb(21_19_16/0.08)] lg:hidden"
      >
        {STANDARDS.map((s) => {
          const Icon = ICONS[s.id];
          const active = s.id === standard;
          return (
            <a
              key={s.id}
              href={s.href}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center gap-1 rounded-(--dash-radius-sm) py-2 text-[11px] font-semibold ${focusRing} ${
                active ? "bg-(--dash-fg) text-(--dash-surface)" : "text-(--dash-ash) hover:text-(--dash-fg)"
              }`}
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

function WalletButton({ devHints }: { devHints: Partial<Record<number, string>> }) {
  const { account, connection, hasInjected, wrongChain, connectInjected, connectDev, disconnect, switchChain } = useWallet();
  const [copied, setCopied] = useState(false);

  if (wrongChain) {
    return (
      <button type="button" className={buttonPrimary} onClick={() => void switchChain()}>
        Ganti jaringan ke {chain.name}
      </button>
    );
  }

  const dev = connection?.kind === "dev" ? DEV_ACCOUNTS[connection.index] : undefined;
  const name = dev ? dev.name : account ? "Wallet browser" : undefined;

  return (
    <Menu.Root>
      <Menu.Trigger className={`${account ? buttonSecondary : buttonPrimary} data-popup-open:border-(--dash-fg)`}>
        <Wallet aria-hidden />
        {account ? (
          <span className="flex items-center gap-1.5 normal-case tracking-normal">
            <span>{name}</span>
            <span className="hidden font-mono text-(--dash-ash) sm:inline">{shortAddress(account)}</span>
          </span>
        ) : (
          "Hubungkan"
        )}
        <ChevronDown aria-hidden />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner className="z-50 outline-none" align="end" sideOffset={6}>
          <Menu.Popup className={`${popup} w-[min(21rem,calc(100vw-1.5rem))]`}>
            {account ? (
              <div className="mb-1 border-b border-(--dash-line) px-2.5 pt-1.5 pb-2.5">
                <p className="text-sm font-semibold">{dev ? dev.label : "Wallet browser"}</p>
                <p className="mt-0.5 font-mono text-xs break-all text-(--dash-ash)">{account}</p>
              </div>
            ) : null}
            {account ? (
              <Menu.Item
                className={menuItem}
                closeOnClick={false}
                onClick={() => {
                  void navigator.clipboard.writeText(account);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
              >
                {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
                {copied ? "Disalin" : "Salin alamat"}
              </Menu.Item>
            ) : null}
            {isLocal ? (
              <Menu.Group>
                <Menu.GroupLabel className="px-2.5 pt-2 pb-1 text-xs font-semibold text-(--dash-ash)">
                  Akun latihan (Anvil lokal)
                </Menu.GroupLabel>
                <Menu.RadioGroup
                  value={connection?.kind === "dev" ? connection.index : null}
                  onValueChange={(i: number) => connectDev(i)}
                >
                  {DEV_ACCOUNTS.map((d, i) => (
                    <Menu.RadioItem key={d.address} value={i} closeOnClick className={menuItem}>
                      <span className="flex size-4 shrink-0 items-center justify-center">
                        <Menu.RadioItemIndicator>
                          <Check className="size-4" aria-hidden />
                        </Menu.RadioItemIndicator>
                      </span>
                      <span className="grid min-w-0 flex-1">
                        <span className="font-semibold">{d.label}</span>
                        {devHints[i] ? <span className="truncate text-xs text-(--dash-ash)">{devHints[i]}</span> : null}
                      </span>
                      <span className="font-mono text-xs text-(--dash-ash)">{shortAddress(d.address)}</span>
                    </Menu.RadioItem>
                  ))}
                </Menu.RadioGroup>
              </Menu.Group>
            ) : null}
            {hasInjected || !isLocal ? <Menu.Separator className="my-1 h-px bg-(--dash-line)" /> : null}
            {hasInjected ? (
              <Menu.Item className={menuItem} onClick={() => void connectInjected()}>
                <Wallet className="size-4" aria-hidden />
                <span className="flex-1">Wallet browser (MetaMask, dll.)</span>
                {connection?.kind === "injected" ? <Check className="size-4" aria-hidden /> : null}
              </Menu.Item>
            ) : !isLocal ? (
              <Menu.LinkItem className={menuItem} href="https://metamask.io/download" target="_blank" rel="noreferrer">
                <ExternalLink className="size-4" aria-hidden />
                Pasang MetaMask
              </Menu.LinkItem>
            ) : null}
            {account ? (
              <>
                <Menu.Separator className="my-1 h-px bg-(--dash-line)" />
                <Menu.Item className={`${menuItem} text-(--err)`} onClick={disconnect}>
                  <LogOut className="size-4" aria-hidden /> Putuskan
                </Menu.Item>
              </>
            ) : null}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
