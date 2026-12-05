import { CheckCircle2, CircleAlert, ExternalLink, Loader2, X } from "lucide-react";
import { createContext, type ReactNode, useCallback, useContext, useMemo, useState } from "react";
import type { Hex } from "viem";
import { explorerTx } from "../lib/chain";
import { iconButton } from "./styles";

type Kind = "pending" | "success" | "error";
export type Toast = { id: number; kind: Kind; title: string; body?: string; hash?: Hex };

type ToastApi = {
  push: (t: Omit<Toast, "id">) => number;
  update: (id: number, patch: Partial<Omit<Toast, "id">>) => void;
};

const ToastContext = createContext<ToastApi | null>(null);
let nextId = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dismiss = useCallback((id: number) => setToasts((all) => all.filter((t) => t.id !== id)), []);

  const scheduleDismiss = useCallback(
    (id: number, kind: Kind) => {
      if (kind === "success") setTimeout(() => dismiss(id), 6000);
    },
    [dismiss],
  );

  const api = useMemo<ToastApi>(
    () => ({
      push: (t) => {
        const id = nextId++;
        setToasts((all) => [...all.slice(-3), { ...t, id }]);
        scheduleDismiss(id, t.kind);
        return id;
      },
      update: (id, patch) => {
        setToasts((all) => all.map((t) => (t.id === id ? { ...t, ...patch } : t)));
        if (patch.kind) scheduleDismiss(id, patch.kind);
      },
    }),
    [scheduleDismiss],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <ol
        aria-live="polite"
        className="fixed right-4 bottom-24 z-50 grid w-[min(24rem,calc(100vw-2rem))] gap-2 lg:bottom-4"
      >
        {toasts.map((t) => {
          const link = t.hash ? explorerTx(t.hash) : undefined;
          return (
            <li
              key={t.id}
              data-kind={t.kind}
              className="flex gap-3 border border-(--dash-line-strong) bg-(--dash-surface) p-4 text-sm"
            >
              <span className="mt-0.5 shrink-0">
                {t.kind === "pending" ? (
                  <Loader2 className="size-4 animate-spin text-(--signal-ink)" aria-hidden />
                ) : t.kind === "success" ? (
                  <CheckCircle2 className="size-4 text-(--ok)" aria-hidden />
                ) : (
                  <CircleAlert className="size-4 text-(--err)" aria-hidden />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{t.title}</p>
                {t.body ? <p className="mt-1 break-words text-(--dash-ash)">{t.body}</p> : null}
                {t.hash ? (
                  link ? (
                    <a
                      href={link}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 inline-flex items-center gap-1 font-mono text-xs text-(--signal-ink) underline-offset-2 hover:underline"
                    >
                      {t.hash.slice(0, 18)}… <ExternalLink className="size-3" aria-hidden />
                    </a>
                  ) : (
                    <p className="mt-1 font-mono text-xs text-(--dash-ash)">{t.hash.slice(0, 18)}…</p>
                  )
                ) : null}
              </div>
              <button type="button" className={`${iconButton} -mt-2 -mr-2`} onClick={() => dismiss(t.id)} aria-label="Tutup">
                <X aria-hidden />
              </button>
            </li>
          );
        })}
      </ol>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast harus di dalam <ToastProvider>");
  return ctx;
}
