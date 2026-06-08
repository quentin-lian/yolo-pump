import { useState, useEffect, useCallback } from "react";
import { usePublicClient } from "wagmi";
import { ADDRESSES, BONDING_CURVE_ABI, TOKEN_FACTORY_ABI } from "../utils/contracts";
import { ipfsToHttpUrl } from "../utils/pinata";
import type { TokenListItem, PoolInfo, TokenInfo, TokenMetadata } from "../types";

async function fetchMetadata(
  metadataURI: string
): Promise<TokenMetadata | undefined> {
  if (!metadataURI) return undefined;
  try {
    const url = ipfsToHttpUrl(metadataURI);
    const res = await fetch(url);
    if (!res.ok) return undefined;
    return await res.json();
  } catch {
    return undefined;
  }
}

export function useTokenList() {
  const [tokens, setTokens] = useState<TokenListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const client = usePublicClient();

  const fetchTokens = useCallback(async () => {
    if (!client) return;
    try {
      const count = await client.readContract({
        address: ADDRESSES.tokenFactory,
        abi: TOKEN_FACTORY_ABI,
        functionName: "getTokenCount",
      });

      const list: TokenListItem[] = [];

      for (let i = 0; i < Number(count); i++) {
        const addr = await client.readContract({
          address: ADDRESSES.tokenFactory,
          abi: TOKEN_FACTORY_ABI,
          functionName: "getToken",
          args: [BigInt(i)],
        });

        const [info, pool, price] = await Promise.all([
          client.readContract({
            address: ADDRESSES.tokenFactory,
            abi: TOKEN_FACTORY_ABI,
            functionName: "getTokenInfo",
            args: [addr],
          }),
          client.readContract({
            address: ADDRESSES.bondingCurve,
            abi: BONDING_CURVE_ABI,
            functionName: "getPoolInfo",
            args: [addr],
          }),
          client.readContract({
            address: ADDRESSES.bondingCurve,
            abi: BONDING_CURVE_ABI,
            functionName: "getCurrentPrice",
            args: [addr],
          }),
        ]);

        const metadata = await fetchMetadata(info.metadataURI);

        list.push({
          address: addr,
          name: info.name,
          symbol: info.symbol,
          creator: info.creator,
          createdAt: Number(info.createdAt),
          price,
          ethBalance: pool.ethBalance,
          tokensSold: pool.tokensSold,
          graduated: pool.graduated,
          metadataURI: info.metadataURI,
          metadata,
        });
      }

      setTokens(list.reverse());
    } catch (err) {
      console.error("获取代币列表失败:", err);
    } finally {
      setLoading(false);
    }
  }, [client]);

  useEffect(() => {
    fetchTokens();
    const interval = setInterval(fetchTokens, 15000);
    return () => clearInterval(interval);
  }, [fetchTokens]);

  return { tokens, loading, refetch: fetchTokens };
}

export function usePoolInfo(tokenAddress: string | undefined) {
  const [pool, setPool] = useState<PoolInfo | null>(null);
  const [price, setPrice] = useState<bigint | null>(null);
  const [tokenInfo, setTokenInfo] = useState<TokenInfo | null>(null);
  const [metadata, setMetadata] = useState<TokenMetadata | undefined>(
    undefined
  );
  const [loading, setLoading] = useState(true);
  const client = usePublicClient();

  const fetchPool = useCallback(async () => {
    if (!client || !tokenAddress) return;
    try {
      const addr = tokenAddress as `0x${string}`;

      const [poolData, priceData, info] = await Promise.all([
        client.readContract({
          address: ADDRESSES.bondingCurve,
          abi: BONDING_CURVE_ABI,
          functionName: "getPoolInfo",
          args: [addr],
        }),
        client.readContract({
          address: ADDRESSES.bondingCurve,
          abi: BONDING_CURVE_ABI,
          functionName: "getCurrentPrice",
          args: [addr],
        }),
        client.readContract({
          address: ADDRESSES.tokenFactory,
          abi: TOKEN_FACTORY_ABI,
          functionName: "getTokenInfo",
          args: [addr],
        }),
      ]);

      setPool(poolData as PoolInfo);
      setPrice(priceData);
      setTokenInfo(info as TokenInfo);

      const meta = await fetchMetadata(info.metadataURI);
      setMetadata(meta);
    } catch (err) {
      console.error("获取池子信息失败:", err);
    } finally {
      setLoading(false);
    }
  }, [client, tokenAddress]);

  useEffect(() => {
    fetchPool();
    const interval = setInterval(fetchPool, 10000);
    return () => clearInterval(interval);
  }, [fetchPool]);

  return { pool, price, tokenInfo, metadata, loading, refetch: fetchPool };
}
