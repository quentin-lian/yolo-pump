export interface PoolInfo {
  token: string;
  creator: string;
  tokenBalance: bigint;
  ethBalance: bigint;
  tokensSold: bigint;
  graduated: boolean;
}

export interface TokenInfo {
  tokenAddress: string;
  name: string;
  symbol: string;
  creator: string;
  createdAt: bigint;
  metadataURI: string;
}

export interface TokenMetadata {
  name: string;
  symbol: string;
  description: string;
  image: string;
}

export interface TokenListItem {
  address: string;
  name: string;
  symbol: string;
  creator: string;
  createdAt: number;
  price: bigint;
  ethBalance: bigint;
  tokensSold: bigint;
  graduated: boolean;
  metadataURI: string;
  metadata?: TokenMetadata;
}
