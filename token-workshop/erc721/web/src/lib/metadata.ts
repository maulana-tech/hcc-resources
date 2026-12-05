import { useEffect, useState } from "react";

export type Metadata = {
  name?: string;
  description?: string;
  image?: string;
  attributes?: { trait_type?: string; value?: string | number }[];
};

const IPFS_GATEWAY = "https://ipfs.io/ipfs/";

/** ipfs://CID/x → gateway HTTP. Path relatif ("/nft/1.svg") dibaca relatif ke `base`. */
export function resolveUri(uri: string, base?: string): string {
  if (uri.startsWith("ipfs://")) return IPFS_GATEWAY + uri.slice("ipfs://".length).replace(/^ipfs\//, "");
  try {
    return new URL(uri, base ?? window.location.href).toString();
  } catch {
    return uri;
  }
}

/** ERC-1155: ganti `{id}` dengan ID dalam hex 64 digit huruf kecil (sesuai EIP-1155). */
export const erc1155Uri = (template: string, id: bigint) => template.replaceAll("{id}", id.toString(16).padStart(64, "0"));

const cache = new Map<string, Promise<Metadata>>();

export function fetchMetadata(uri: string): Promise<Metadata> {
  const url = resolveUri(uri);
  let pending = cache.get(url);
  if (!pending) {
    pending = fetch(url).then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json() as Promise<Metadata>;
    });
    cache.set(url, pending);
    pending.catch(() => cache.delete(url));
  }
  return pending;
}

/** Ambil metadata JSON dari URI token. Gambar dikembalikan sebagai URL yang siap dipakai <img>. */
export function useMetadata(uri?: string) {
  const [state, setState] = useState<{ data?: Metadata; image?: string; error?: string }>({});
  useEffect(() => {
    if (!uri) return;
    let alive = true;
    setState({});
    fetchMetadata(uri)
      .then((data) => alive && setState({ data, image: data.image ? resolveUri(data.image, resolveUri(uri)) : undefined }))
      .catch((err: Error) => alive && setState({ error: `Metadata tidak bisa dibaca (${err.message})` }));
    return () => {
      alive = false;
    };
  }, [uri]);
  return state;
}
