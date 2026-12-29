export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return "—";
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** i;
  return `${value.toFixed(i === 0 ? 0 : value < 10 ? 2 : 1)} ${units[i]}`;
}

export function shortenAddress(address, chars = 4) {
  if (!address || address.length < 2 + chars * 2) return address || "";
  return `${address.slice(0, 2 + chars)}…${address.slice(-chars)}`;
}

export function formatDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const CHAINS = {
  1: "Ethereum",
  10: "Optimism",
  56: "BNB Chain",
  137: "Polygon",
  8453: "Base",
  42161: "Arbitrum One",
  80002: "Polygon Amoy",
  84532: "Base Sepolia",
  11155111: "Sepolia",
  31337: "Localhost",
};

export function chainName(chainId) {
  if (chainId == null) return "Unknown network";
  return CHAINS[chainId] || `Chain ${chainId}`;
}

const NATIVE_SYMBOLS = { 56: "BNB", 137: "POL", 80002: "POL" };

export function nativeSymbol(chainId) {
  return NATIVE_SYMBOLS[chainId] || "ETH";
}
