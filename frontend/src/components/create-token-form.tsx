import { useState, useRef, type FormEvent, type ChangeEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAccount, useWriteContract, usePublicClient } from "wagmi";
import { ADDRESSES, TOKEN_FACTORY_ABI } from "../utils/contracts";
import { uploadImage, uploadMetadata } from "../utils/pinata";

type Step = "idle" | "uploading-image" | "uploading-metadata" | "creating-token";

const STEP_LABELS: Record<Step, string> = {
  idle: "Launch Token",
  "uploading-image": "Uploading image to IPFS...",
  "uploading-metadata": "Uploading metadata to IPFS...",
  "creating-token": "Creating token on-chain...",
};

export default function CreateTokenForm() {
  const [name, setName] = useState("");
  const [symbol, setSymbol] = useState("");
  const [description, setDescription] = useState("");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [step, setStep] = useState<Step>("idle");
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const { isConnected } = useAccount();
  const client = usePublicClient();
  const { writeContractAsync } = useWriteContract();

  const loading = step !== "idle";

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select an image file");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be under 5MB");
      return;
    }

    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
    setError("");
  };

  const removeLogo = () => {
    setLogoFile(null);
    if (logoPreview) URL.revokeObjectURL(logoPreview);
    setLogoPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isConnected) {
      setError("Please connect your wallet first");
      return;
    }
    if (!name || !symbol) {
      setError("Name and symbol are required");
      return;
    }

    setError("");

    try {
      let metadataURI = "";

      if (logoFile || description) {
        let imageCid = "";
        if (logoFile) {
          setStep("uploading-image");
          imageCid = await uploadImage(logoFile);
        }

        setStep("uploading-metadata");
        metadataURI = await uploadMetadata(
          { name, symbol: symbol.toUpperCase(), description },
          imageCid
        );
      }

      setStep("creating-token");
      const hash = await writeContractAsync({
        address: ADDRESSES.tokenFactory,
        abi: TOKEN_FACTORY_ABI,
        functionName: "createToken",
        args: [name, symbol.toUpperCase(), metadataURI],
      });

      const receipt = await client!.waitForTransactionReceipt({ hash });

      const tokenCreatedLog = receipt.logs.find((log) => {
        try {
          return (
            log.address.toLowerCase() ===
            ADDRESSES.tokenFactory.toLowerCase()
          );
        } catch {
          return false;
        }
      });

      if (tokenCreatedLog && tokenCreatedLog.topics[1]) {
        const tokenAddress = `0x${tokenCreatedLog.topics[1].slice(26)}`;
        navigate(`/token/${tokenAddress}`);
      } else {
        navigate("/");
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Transaction failed";
      setError(message);
    } finally {
      setStep("idle");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-md mx-auto">
      <div className="mb-4">
        <label className="block text-sm text-[var(--color-text-muted)] mb-2">
          Token Logo
        </label>
        {logoPreview ? (
          <div className="relative inline-block">
            <img
              src={logoPreview}
              alt="Logo preview"
              className="w-24 h-24 rounded-xl object-cover border border-[var(--color-border)]"
            />
            <button
              type="button"
              onClick={removeLogo}
              className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-[var(--color-danger)] text-white text-xs flex items-center justify-center"
            >
              x
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={loading}
            className="w-24 h-24 rounded-xl border-2 border-dashed border-[var(--color-border)] hover:border-[var(--color-primary)] text-[var(--color-text-muted)] flex items-center justify-center text-sm bg-transparent transition-colors"
          >
            + Upload
          </button>
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />
        <p className="text-xs text-[var(--color-text-muted)] mt-1">
          Optional. Max 5MB, PNG/JPG/GIF/WebP
        </p>
      </div>

      <div className="mb-4">
        <label className="block text-sm text-[var(--color-text-muted)] mb-2">
          Token Name
        </label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. DogeCoin"
          className="w-full px-4 py-3 rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)] text-[var(--color-text)] outline-none focus:border-[var(--color-primary)]"
          disabled={loading}
        />
      </div>

      <div className="mb-4">
        <label className="block text-sm text-[var(--color-text-muted)] mb-2">
          Token Symbol
        </label>
        <input
          type="text"
          value={symbol}
          onChange={(e) => setSymbol(e.target.value.toUpperCase())}
          placeholder="e.g. DOGE"
          maxLength={10}
          className="w-full px-4 py-3 rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)] text-[var(--color-text)] outline-none focus:border-[var(--color-primary)]"
          disabled={loading}
        />
      </div>

      <div className="mb-4">
        <label className="block text-sm text-[var(--color-text-muted)] mb-2">
          Description
        </label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Tell us about your token..."
          rows={3}
          maxLength={500}
          className="w-full px-4 py-3 rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)] text-[var(--color-text)] outline-none focus:border-[var(--color-primary)] resize-none"
          disabled={loading}
        />
        <p className="text-xs text-[var(--color-text-muted)] mt-1 text-right">
          {description.length}/500
        </p>
      </div>

      {error && (
        <p className="text-[var(--color-danger)] text-sm mb-4">{error}</p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full py-3 rounded-lg bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white font-bold cursor-pointer border-none disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {STEP_LABELS[step]}
      </button>
    </form>
  );
}
