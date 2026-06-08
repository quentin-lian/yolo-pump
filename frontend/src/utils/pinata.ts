import { PinataSDK } from "pinata";

const pinata = new PinataSDK({
  pinataJwt: import.meta.env.VITE_PINATA_JWT,
  pinataGateway: import.meta.env.VITE_PINATA_GATEWAY,
});

export interface TokenMetadataInput {
  name: string;
  symbol: string;
  description: string;
}

export async function uploadImage(file: File): Promise<string> {
  const result = await pinata.upload.public.file(file);
  return result.cid;
}

export async function uploadMetadata(
  metadata: TokenMetadataInput,
  imageCid: string
): Promise<string> {
  const json = {
    name: metadata.name,
    symbol: metadata.symbol,
    description: metadata.description,
    image: `ipfs://${imageCid}`,
  };

  const result = await pinata.upload.public.json(json);
  return `ipfs://${result.cid}`;
}

export function ipfsToHttpUrl(uri: string): string {
  if (!uri) return "";
  if (uri.startsWith("ipfs://")) {
    const cid = uri.replace("ipfs://", "");
    const gateway = import.meta.env.VITE_PINATA_GATEWAY;
    if (gateway) {
      return `https://${gateway}/ipfs/${cid}`;
    }
    return `https://gateway.pinata.cloud/ipfs/${cid}`;
  }
  return uri;
}
