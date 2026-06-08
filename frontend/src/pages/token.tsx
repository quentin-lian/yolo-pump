import { useParams } from "react-router-dom";
import { parseEther } from "viem";
import { usePoolInfo } from "../hooks/use-token-data";
import {
  formatEth,
  formatTokens,
  shortenAddress,
  calculateProgress,
} from "../utils/helpers";
import { ipfsToHttpUrl } from "../utils/pinata";
import TradePanel from "../components/trade-panel";
import PriceChart from "../components/price-chart";

const GRADUATION_THRESHOLD = parseEther("24");

export default function TokenPage() {
  const { address } = useParams<{ address: string }>();
  const { pool, price, tokenInfo, metadata, loading, refetch } =
    usePoolInfo(address);

  if (loading) {
    return (
      <div className="p-6 text-center text-[var(--color-text-muted)]">
        Loading token...
      </div>
    );
  }

  if (
    !pool ||
    pool.token === "0x0000000000000000000000000000000000000000"
  ) {
    return (
      <div className="p-6 text-center text-[var(--color-text-muted)]">
        Token not found
      </div>
    );
  }

  const progress = calculateProgress(pool.ethBalance, GRADUATION_THRESHOLD);
  const logoUrl = metadata?.image ? ipfsToHttpUrl(metadata.image) : null;

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center gap-4">
        {logoUrl ? (
          <img
            src={logoUrl}
            alt={tokenInfo?.symbol}
            className="w-16 h-16 rounded-xl object-cover border border-[var(--color-border)]"
          />
        ) : (
          <div className="w-16 h-16 rounded-xl bg-[var(--color-card)] border border-[var(--color-border)] flex items-center justify-center text-xl font-bold text-[var(--color-text-muted)]">
            {tokenInfo?.symbol?.slice(0, 2) || "??"}
          </div>
        )}
        <div>
          <h1 className="text-2xl font-bold mb-1">
            {tokenInfo?.name || "Unknown"}{" "}
            <span className="text-[var(--color-primary)]">
              ${tokenInfo?.symbol || "???"}
            </span>
          </h1>
          <p className="text-sm text-[var(--color-text-muted)]">
            Created by {shortenAddress(tokenInfo?.creator)} ·{" "}
            <span className="font-mono text-xs">{address}</span>
          </p>
        </div>
      </div>

      {metadata?.description && (
        <div className="mb-6 p-4 rounded-lg bg-[var(--color-card)] border border-[var(--color-border)]">
          <p className="text-sm text-[var(--color-text)]">
            {metadata.description}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <PriceChart tokenAddress={address!} />

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="p-3 rounded-lg bg-[var(--color-card)] border border-[var(--color-border)]">
              <p className="text-xs text-[var(--color-text-muted)]">Price</p>
              <p className="font-bold">{formatEth(price ?? undefined)} ETH</p>
            </div>
            <div className="p-3 rounded-lg bg-[var(--color-card)] border border-[var(--color-border)]">
              <p className="text-xs text-[var(--color-text-muted)]">
                Pool Balance
              </p>
              <p className="font-bold">{formatEth(pool.ethBalance)} ETH</p>
            </div>
            <div className="p-3 rounded-lg bg-[var(--color-card)] border border-[var(--color-border)]">
              <p className="text-xs text-[var(--color-text-muted)]">
                Tokens Sold
              </p>
              <p className="font-bold">{formatTokens(pool.tokensSold)}</p>
            </div>
            <div className="p-3 rounded-lg bg-[var(--color-card)] border border-[var(--color-border)]">
              <p className="text-xs text-[var(--color-text-muted)]">Status</p>
              <p
                className={`font-bold ${
                  pool.graduated
                    ? "text-[var(--color-success)]"
                    : "text-[var(--color-primary)]"
                }`}
              >
                {pool.graduated ? "Graduated" : "Active"}
              </p>
            </div>
          </div>

          {!pool.graduated && (
            <div className="p-4 rounded-lg bg-[var(--color-card)] border border-[var(--color-border)]">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-[var(--color-text-muted)]">
                  Graduation Progress
                </span>
                <span className="font-bold">{progress.toFixed(1)}%</span>
              </div>
              <div className="w-full h-3 rounded-full bg-[var(--color-border)]">
                <div
                  className="h-full rounded-full bg-[var(--color-success)] transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-xs text-[var(--color-text-muted)] mt-2">
                {formatEth(pool.ethBalance)} / 24.0 ETH to graduate to Uniswap
                V2
              </p>
            </div>
          )}
        </div>

        <div>
          <TradePanel
            tokenAddress={address!}
            pool={pool}
            price={price}
            onTrade={refetch}
          />
        </div>
      </div>
    </div>
  );
}
