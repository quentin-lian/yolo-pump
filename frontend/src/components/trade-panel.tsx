import { useState } from "react";
import { useAccount, useWriteContract, usePublicClient } from "wagmi";
import { parseEther } from "viem";
import { ADDRESSES, BONDING_CURVE_ABI, TOKEN_ABI } from "../utils/contracts";
import { formatEth } from "../utils/helpers";
import type { PoolInfo } from "../types";

interface TradePanelProps {
  tokenAddress: string;
  pool: PoolInfo | null;
  price: bigint | null;
  onTrade?: () => void;
}

export default function TradePanel({
  tokenAddress,
  pool,
  price,
  onTrade,
}: TradePanelProps) {
  const [tab, setTab] = useState<"buy" | "sell">("buy");
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const { address: account } = useAccount();
  const client = usePublicClient();
  const { writeContractAsync } = useWriteContract();

  const handleBuy = async () => {
    if (!account || !amount) return;
    setLoading(true);
    setError("");
    try {
      const hash = await writeContractAsync({
        address: ADDRESSES.bondingCurve,
        abi: BONDING_CURVE_ABI,
        functionName: "buy",
        args: [tokenAddress as `0x${string}`],
        value: parseEther(amount),
      });
      await client!.waitForTransactionReceipt({ hash });
      setAmount("");
      onTrade?.();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Buy failed");
    } finally {
      setLoading(false);
    }
  };

  const handleSell = async () => {
    if (!account || !amount || !client) return;
    setLoading(true);
    setError("");
    try {
      const sellAmount = parseEther(amount);
      const tokenAddr = tokenAddress as `0x${string}`;

      const allowance = await client.readContract({
        address: tokenAddr,
        abi: TOKEN_ABI,
        functionName: "allowance",
        args: [account, ADDRESSES.bondingCurve],
      });

      if (allowance < sellAmount) {
        const approveHash = await writeContractAsync({
          address: tokenAddr,
          abi: TOKEN_ABI,
          functionName: "approve",
          args: [ADDRESSES.bondingCurve, sellAmount],
        });
        await client.waitForTransactionReceipt({ hash: approveHash });
      }

      const hash = await writeContractAsync({
        address: ADDRESSES.bondingCurve,
        abi: BONDING_CURVE_ABI,
        functionName: "sell",
        args: [tokenAddr, sellAmount],
      });
      await client.waitForTransactionReceipt({ hash });
      setAmount("");
      onTrade?.();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Sell failed");
    } finally {
      setLoading(false);
    }
  };

  const isGraduated = pool?.graduated;

  return (
    <div className="rounded-xl bg-[var(--color-card)] border border-[var(--color-border)] p-5">
      <div className="flex mb-4">
        <button
          onClick={() => {
            setTab("buy");
            setError("");
          }}
          className={`flex-1 py-2 rounded-l-lg border-none cursor-pointer font-bold ${
            tab === "buy"
              ? "bg-[var(--color-success)] text-black"
              : "bg-[var(--color-bg)] text-[var(--color-text-muted)]"
          }`}
        >
          Buy
        </button>
        <button
          onClick={() => {
            setTab("sell");
            setError("");
          }}
          className={`flex-1 py-2 rounded-r-lg border-none cursor-pointer font-bold ${
            tab === "sell"
              ? "bg-[var(--color-danger)] text-white"
              : "bg-[var(--color-bg)] text-[var(--color-text-muted)]"
          }`}
        >
          Sell
        </button>
      </div>

      {isGraduated ? (
        <div className="text-center py-8">
          <p className="text-[var(--color-success)] font-bold text-lg mb-2">
            Token Graduated!
          </p>
          <p className="text-[var(--color-text-muted)] text-sm">
            This token has moved to Uniswap V2. Trade on Uniswap.
          </p>
        </div>
      ) : (
        <>
          <div className="mb-3">
            <label className="block text-sm text-[var(--color-text-muted)] mb-1">
              {tab === "buy" ? "Amount (ETH)" : "Amount (Tokens)"}
            </label>
            <input
              type="number"
              step="any"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder={tab === "buy" ? "0.1" : "1000000"}
              className="w-full px-4 py-3 rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)] text-[var(--color-text)] outline-none focus:border-[var(--color-primary)]"
              disabled={loading}
            />
          </div>

          <div className="text-sm text-[var(--color-text-muted)] mb-4">
            <p>
              Current Price: {price ? formatEth(price) : "..."} ETH per token
            </p>
            <p>Pool: {pool ? formatEth(pool.ethBalance) : "..."} ETH</p>
          </div>

          {error && (
            <p className="text-[var(--color-danger)] text-sm mb-3">{error}</p>
          )}

          <button
            onClick={tab === "buy" ? handleBuy : handleSell}
            disabled={loading || !amount || !account}
            className={`w-full py-3 rounded-lg font-bold cursor-pointer border-none disabled:opacity-50 disabled:cursor-not-allowed ${
              tab === "buy"
                ? "bg-[var(--color-success)] text-black"
                : "bg-[var(--color-danger)] text-white"
            }`}
          >
            {loading
              ? "Processing..."
              : tab === "buy"
              ? "Buy Tokens"
              : "Sell Tokens"}
          </button>
        </>
      )}
    </div>
  );
}
