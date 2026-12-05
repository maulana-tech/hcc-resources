/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_CHAIN?: string;
  readonly VITE_CONTRACT_ADDRESS?: string;
  readonly VITE_FROM_BLOCK?: string;
  readonly VITE_RPC_URL?: string;
  readonly VITE_URL_ERC20?: string;
  readonly VITE_URL_ERC721?: string;
  readonly VITE_URL_ERC1155?: string;
}
