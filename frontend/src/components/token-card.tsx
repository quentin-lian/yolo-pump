import { Link } from "react-router-dom";
import {
  formatEth,
  formatTokens,
  shortenAddress,
  calculateProgress,
} from "../utils/helpers";
import { ipfsToHttpUrl } from "../utils/pinata";
import type { TokenListItem } from "../types";
import { parseEther } from "viem";

const GRADUATION_THRESHOLD = parseEther("24");

interface TokenCardProps {
  token: TokenListItem;
}

export default function TokenCard({ token }: TokenCardProps) {
  const progress = calculateProgress(token.ethBalance, GRADUATION_THRESHOLD);
  const logoUrl = token.metadata?.image
    ? ipfsToHttpUrl(token.metadata.image)
    : null;

  return (
    <Link
      to={`/token/${token.address}`}
      className="block p-5 rounded-xl bg-[var(--color-card)] border border-[var(--color-border)] hover:border-[var(--color-primary)] transition-colors no-underline"
    >
      <div className="flex justify-between items-start mb-3">
        <div className="flex items-center gap-3">
          {logoUrl ? (
            <img
              src={logoUrl}
              alt={token.symbol}
              className="w-10 h-10 rounded-lg object-cover"
            />
          ) : (
            <div className="w-10 h-10 rounded-lg bg-[var(--color-border)] flex items-center justify-center text-sm font-bold text-[var(--color-text-muted)]">
              {token.symbol.slice(0, 2)}
            </div>
          )}
          <div>
            <h3 className="text-lg font-bold text-[var(--color-text)] m-0">
              {token.symbol}
            </h3>
            <p className="text-sm text-[var(--color-text-muted)] m-0">
              {token.name}
            </p>
          </div>
        </div>
        {token.graduated && (
          <span className="px-2 py-1 rounded text-xs font-bold bg-[var(--color-success)] text-black">
            GRADUATED
          </span>
        )}
      </div>

      {token.metadata?.description && (
        <p className="text-xs text-[var(--color-text-muted)] mb-3 line-clamp-2 m-0">
          {token.metadata.description}
        </p>
      )}

      <div className="grid grid-cols-2 gap-2 text-sm mb-3">
        <div>
          <span className="text-[var(--color-text-muted)]">Price: </span>
          <span className="text-[var(--color-text)]">
            {formatEth(token.price)} ETH
          </span>
        </div>
        <div>
          <span className="text-[var(--color-text-muted)]">Pool: </span>
          <span className="text-[var(--color-text)]">
            {formatEth(token.ethBalance)} ETH
          </span>
        </div>
        <div>
          <span className="text-[var(--color-text-muted)]">Sold: </span>
          <span className="text-[var(--color-text)]">
            {formatTokens(token.tokensSold)}
          </span>
        </div>
        <div>
          <span className="text-[var(--color-text-muted)]">By: </span>
          <span className="text-[var(--color-text)]">
            {shortenAddress(token.creator)}
          </span>
        </div>
      </div>

      {!token.graduated && (
        <div>
          <div className="flex justify-between text-xs text-[var(--color-text-muted)] mb-1">
            <span>Progress to graduation</span>
            <span>{progress.toFixed(1)}%</span>
          </div>
          <div className="w-full h-2 rounded-full bg-[var(--color-border)]">
            <div
              className="h-full rounded-full bg-[var(--color-success)] transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}
    </Link>
  );
}
