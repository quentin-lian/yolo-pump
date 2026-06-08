import CreateTokenForm from "../components/create-token-form";

export default function Create() {
  return (
    <div className="p-6 max-w-lg mx-auto">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold mb-2">Launch a Token</h1>
        <p className="text-[var(--color-text-muted)]">
          Create your meme token. Everyone buys on the same bonding curve — no
          presale, no free tokens.
        </p>
      </div>

      <div className="rounded-xl bg-[var(--color-card)] border border-[var(--color-border)] p-6">
        <CreateTokenForm />
      </div>

      <div className="mt-6 p-4 rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)] text-sm text-[var(--color-text-muted)]">
        <p className="font-bold text-[var(--color-text)] mb-2">How it works:</p>
        <ul className="list-disc list-inside space-y-1">
          <li>1 billion total supply, 80% goes to the bonding curve pool</li>
          <li>Price starts low and increases linearly as tokens are bought</li>
          <li>1% fee on every trade goes to the platform</li>
          <li>When ~24 ETH is collected, the token graduates to Uniswap V2</li>
          <li>LP tokens are burned forever — liquidity is permanently locked</li>
        </ul>
      </div>
    </div>
  );
}
