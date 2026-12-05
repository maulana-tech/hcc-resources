import { BaseError, ContractFunctionRevertedError, UserRejectedRequestError } from "viem";

// Penjelasan singkat untuk error custom dari OpenZeppelin dan contract workshop.
const HINTS: Record<string, string> = {
  OwnableUnauthorizedAccount: "Hanya owner contract yang boleh memanggil fungsi ini (onlyOwner).",
  AccessControlUnauthorizedAccount: "Akun ini tidak punya peran yang dibutuhkan (onlyRole).",
  MaxSupplyExceeded: "Jumlahnya melebihi sisa MAX_SUPPLY.",
  ERC20InsufficientBalance: "Saldo token tidak cukup.",
  ERC20InsufficientAllowance: "Izin (allowance) dari pemilik token tidak cukup.",
  ERC20InvalidReceiver: "Alamat penerima tidak valid.",
  ERC721NonexistentToken: "Token dengan ID itu belum ada.",
  ERC721InsufficientApproval: "Kamu bukan pemilik NFT ini dan belum diberi izin.",
  ERC721IncorrectOwner: "Alamat asal bukan pemilik NFT ini.",
  ERC721InvalidReceiver: "Penerima adalah contract yang tidak bisa menerima NFT.",
  ERC1155InsufficientBalance: "Saldo item tidak cukup.",
  ERC1155MissingApprovalForAll: "Kamu belum diberi izin setApprovalForAll oleh pemilik.",
  ERC1155InvalidReceiver: "Penerima adalah contract yang tidak bisa menerima item ERC-1155.",
  ERC1155InvalidArrayLength: "Jumlah ID dan jumlah amount harus sama.",
};

/** Ubah error viem menjadi kalimat yang bisa dibaca peserta workshop. */
export function explainError(err: unknown): string {
  if (err instanceof BaseError) {
    if (err.walk((e) => e instanceof UserRejectedRequestError)) return "Transaksi dibatalkan di wallet.";
    const revert = err.walk((e) => e instanceof ContractFunctionRevertedError);
    if (revert instanceof ContractFunctionRevertedError) {
      const name = revert.data?.errorName;
      if (name) {
        const args = (revert.data?.args ?? []).map((a) => String(a)).join(", ");
        return `${name}(${args}). ${HINTS[name] ?? ""}`.trim();
      }
      return revert.reason ? `Revert: ${revert.reason}` : revert.shortMessage;
    }
    if (err.name === "ChainMismatchError") return "Wallet ada di jaringan lain. Klik “Ganti jaringan” dulu.";
    return err.shortMessage;
  }
  return err instanceof Error ? err.message : String(err);
}
