import { useTokenList } from "../hooks/use-token-data";
import TokenCard from "../components/token-card";

export default function Home() {
  const { tokens, loading } = useTokenList();

  return (
    <div className="p-6">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold mb-2">YoloPump</h1>
        <p className="text-[var(--color-text-muted)]">
          Launch and trade meme tokens on the bonding curve
        </p>
      </div>

      {loading ? (
        <div className="text-center py-12 text-[var(--color-text-muted)]">
          Loading tokens...
        </div>
      ) : tokens.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-[var(--color-text-muted)] mb-4">
            No tokens launched yet. Be the first!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {tokens.map((token) => (
            <TokenCard key={token.address} token={token} />
          ))}
        </div>
      )}
    </div>
  );
}
