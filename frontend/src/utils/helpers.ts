import { formatEther } from "viem";

export function formatEth(wei: bigint | undefined): string {
  if (!wei) return "0";
  return parseFloat(formatEther(wei)).toFixed(6);
}

export function formatTokens(wei: bigint | undefined): string {
  if (!wei) return "0";
  const num = parseFloat(formatEther(wei));
  if (num >= 1_000_000) return (num / 1_000_000).toFixed(2) + "M";
  if (num >= 1_000) return (num / 1_000).toFixed(2) + "K";
  return num.toFixed(2);
}

export function shortenAddress(address: string | undefined): string {
  if (!address) return "";
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function calculateProgress(
  ethBalance: bigint | undefined,
  threshold: bigint
): number {
  if (!ethBalance || !threshold) return 0;
  const progress =
    (parseFloat(formatEther(ethBalance)) /
      parseFloat(formatEther(threshold))) *
    100;
  return Math.min(progress, 100);
}
