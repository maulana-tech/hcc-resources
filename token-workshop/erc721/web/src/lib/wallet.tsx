import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  type Abi,
  type Address,
  createPublicClient,
  createWalletClient,
  custom,
  type EIP1193Provider,
  type Hex,
  http,
  numberToHex,
  type PublicClient,
  type WalletClient,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { useToast } from "../ui/toast";
import { chain, DEV_ACCOUNTS, isLocal, rpcUrl } from "./chain";
import { explainError } from "./errors";

declare global {
  interface Window {
    ethereum?: EIP1193Provider;
  }
}

type Connection = { kind: "injected"; address: Address } | { kind: "dev"; index: number; address: Address };

export type SendArgs = {
  /** Judul notifikasi, misalnya "Transfer 5 WST". */
  label: string;
  address: Address;
  abi: Abi;
  functionName: string;
  args?: readonly unknown[];
  value?: bigint;
};

type WalletApi = {
  publicClient: PublicClient;
  account?: Address;
  connection?: Connection;
  hasInjected: boolean;
  /** Wallet browser terhubung tapi di jaringan lain. */
  wrongChain: boolean;
  connectInjected: () => Promise<void>;
  connectDev: (index: number) => void;
  disconnect: () => void;
  switchChain: () => Promise<void>;
  /** Simulasikan, kirim, tunggu receipt. Mengembalikan true kalau berhasil. */
  send: (args: SendArgs) => Promise<boolean>;
  /** Bertambah setiap ada blok baru atau transaksi selesai: pemicu baca ulang data. */
  version: number;
};

const WalletContext = createContext<WalletApi | null>(null);
const STORAGE_KEY = "token-workshop.connection";

const publicClient = createPublicClient({ chain, transport: http(rpcUrl), pollingInterval: 2_000 });

export function WalletProvider({ children }: { children: ReactNode }) {
  const toast = useToast();
  const [connection, setConnection] = useState<Connection>();
  const [walletChainId, setWalletChainId] = useState<number>();
  const [version, setVersion] = useState(0);
  const bump = useCallback(() => setVersion((v) => v + 1), []);
  const provider = typeof window !== "undefined" ? window.ethereum : undefined;
  const restored = useRef(false);

  // Baca ulang data setiap ada blok baru (Anvil membuat blok saat ada transaksi).
  useEffect(() => publicClient.watchBlockNumber({ onBlockNumber: bump, emitOnBegin: false }), [bump]);

  const connectDev = useCallback((index: number) => {
    const dev = DEV_ACCOUNTS[index];
    if (!isLocal || !dev) return;
    setConnection({ kind: "dev", index, address: dev.address });
    localStorage.setItem(STORAGE_KEY, `dev:${index}`);
  }, []);

  const connectInjected = useCallback(async () => {
    if (!provider) {
      toast.push({ kind: "error", title: "Wallet browser tidak ditemukan", body: "Pasang MetaMask atau wallet lain yang mendukung EIP-1193." });
      return;
    }
    try {
      const [address] = (await provider.request({ method: "eth_requestAccounts" })) as Address[];
      const id = Number(await provider.request({ method: "eth_chainId" }));
      setWalletChainId(id);
      if (address) {
        setConnection({ kind: "injected", address });
        localStorage.setItem(STORAGE_KEY, "injected");
      }
    } catch (err) {
      toast.push({ kind: "error", title: "Gagal menghubungkan wallet", body: explainError(err) });
    }
  }, [provider, toast]);

  const disconnect = useCallback(() => {
    setConnection(undefined);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  // Pulihkan koneksi terakhir tanpa memunculkan pop-up wallet.
  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved?.startsWith("dev:")) connectDev(Number(saved.slice(4)));
    else if (saved === "injected" && provider) {
      void (async () => {
        const [address] = (await provider.request({ method: "eth_accounts" })) as Address[];
        if (!address) return;
        setWalletChainId(Number(await provider.request({ method: "eth_chainId" })));
        setConnection({ kind: "injected", address });
      })();
    }
  }, [connectDev, provider]);

  // Ikuti perubahan akun dan jaringan di wallet browser.
  useEffect(() => {
    if (!provider || connection?.kind !== "injected") return;
    const onAccounts = (accounts: Address[]) =>
      accounts[0] ? setConnection({ kind: "injected", address: accounts[0] }) : disconnect();
    const onChain = (id: Hex) => setWalletChainId(Number(id));
    provider.on("accountsChanged", onAccounts);
    provider.on("chainChanged", onChain);
    return () => {
      provider.removeListener("accountsChanged", onAccounts);
      provider.removeListener("chainChanged", onChain);
    };
  }, [provider, connection?.kind, disconnect]);

  const walletClient = useMemo<WalletClient | undefined>(() => {
    if (!connection) return undefined;
    if (connection.kind === "dev") {
      const dev = DEV_ACCOUNTS[connection.index];
      return createWalletClient({ account: privateKeyToAccount(dev.key), chain, transport: http(rpcUrl) });
    }
    if (!provider) return undefined;
    return createWalletClient({ account: connection.address, chain, transport: custom(provider) });
  }, [connection, provider]);

  const wrongChain = connection?.kind === "injected" && walletChainId !== undefined && walletChainId !== chain.id;

  const switchChain = useCallback(async () => {
    if (!provider) return;
    const chainId = numberToHex(chain.id);
    try {
      await provider.request({ method: "wallet_switchEthereumChain", params: [{ chainId }] });
    } catch (err) {
      // 4902: jaringan belum dikenal wallet (biasanya Anvil), tambahkan dulu.
      if ((err as { code?: number }).code !== 4902) {
        toast.push({ kind: "error", title: "Gagal ganti jaringan", body: explainError(err) });
        return;
      }
      await provider.request({
        method: "wallet_addEthereumChain",
        params: [
          {
            chainId,
            chainName: chain.name,
            nativeCurrency: chain.nativeCurrency,
            rpcUrls: [rpcUrl],
            blockExplorerUrls: chain.blockExplorers ? [chain.blockExplorers.default.url] : undefined,
          },
        ],
      });
    }
  }, [provider, toast]);

  const send = useCallback(
    async ({ label, address, abi, functionName, args, value }: SendArgs) => {
      if (!walletClient?.account) {
        toast.push({ kind: "error", title: label, body: "Hubungkan wallet dulu." });
        return false;
      }
      const id = toast.push({ kind: "pending", title: label, body: "Mensimulasikan transaksi…" });
      try {
        // Simulasi dulu: kalau contract akan revert, alasannya ketahuan tanpa membayar gas.
        const { request } = await publicClient.simulateContract({
          address,
          abi,
          functionName,
          args,
          value,
          account: walletClient.account,
        } as any);
        toast.update(id, { body: connection?.kind === "injected" ? "Konfirmasi di wallet…" : "Mengirim transaksi…" });
        const hash = await walletClient.writeContract(request as any);
        toast.update(id, { body: "Menunggu masuk blok…", hash });
        const receipt = await publicClient.waitForTransactionReceipt({ hash });
        if (receipt.status !== "success") throw new Error("Transaksi gagal di blok.");
        toast.update(id, { kind: "success", body: `Masuk blok ${receipt.blockNumber}, gas ${receipt.gasUsed.toLocaleString("id-ID")}.` });
        bump();
        return true;
      } catch (err) {
        toast.update(id, { kind: "error", body: explainError(err) });
        return false;
      }
    },
    [walletClient, connection?.kind, toast, bump],
  );

  const api: WalletApi = {
    publicClient,
    account: connection?.address,
    connection,
    hasInjected: !!provider,
    wrongChain,
    connectInjected,
    connectDev,
    disconnect,
    switchChain,
    send,
    version,
  };

  return <WalletContext.Provider value={api}>{children}</WalletContext.Provider>;
}

export function useWallet(): WalletApi {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWallet harus di dalam <WalletProvider>");
  return ctx;
}

/**
 * Jalankan fungsi baca (readContract, getLogs, ...) dan ulangi otomatis setiap
 * ada blok baru. Data lama tetap tampil selama data baru dimuat.
 */
export function useRead<T>(read: () => Promise<T>, deps: readonly unknown[]) {
  const { version } = useWallet();
  const [state, setState] = useState<{ data?: T; error?: string; loading: boolean }>({ loading: true });
  const readRef = useRef(read);
  readRef.current = read;
  // Saat deps berubah (misalnya alamat lain), buang data lama supaya nilai alamat sebelumnya tidak sempat tampil.
  // Saat hanya blok baru (version), data lama tetap tampil sampai data baru datang.
  const depsKey = JSON.stringify(deps, (_, v) => (typeof v === "bigint" ? v.toString() : v));
  const lastKey = useRef(depsKey);

  useEffect(() => {
    let alive = true;
    const changed = lastKey.current !== depsKey;
    lastKey.current = depsKey;
    setState((s) => (changed ? { loading: true } : { ...s, loading: true }));
    readRef
      .current()
      .then((data) => alive && setState({ data, loading: false }))
      .catch((err) => alive && setState((s) => ({ ...s, error: explainError(err), loading: false })));
    return () => {
      alive = false;
    };
  }, [version, depsKey]);

  return state;
}
