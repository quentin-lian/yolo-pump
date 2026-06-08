import { Link } from "react-router-dom";
import { ConnectButton } from "@rainbow-me/rainbowkit";

export default function Navbar() {
  return (
    <nav className="flex items-center justify-between px-6 py-4 border-b border-[var(--color-border)]">
      <Link
        to="/"
        className="text-xl font-bold text-[var(--color-primary)] no-underline"
      >
        YoloPump
      </Link>
      <div className="flex gap-4 items-center">
        <Link
          to="/"
          className="text-[var(--color-text-muted)] hover:text-[var(--color-text)] no-underline"
        >
          Discover
        </Link>
        <Link
          to="/create"
          className="text-[var(--color-text-muted)] hover:text-[var(--color-text)] no-underline"
        >
          Create
        </Link>
        <ConnectButton />
      </div>
    </nav>
  );
}
