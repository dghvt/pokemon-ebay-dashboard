import { createHash, hkdfSync } from "node:crypto";

/** eBay settings, read from the hosting environment. Nothing here is ever sent to the browser. */
export const EBAY_SCOPES = [
  "https://api.ebay.com/oauth/api_scope",
  "https://api.ebay.com/oauth/api_scope/sell.fulfillment.readonly",
  "https://api.ebay.com/oauth/api_scope/sell.finances",
  "https://api.ebay.com/oauth/api_scope/sell.inventory.readonly",
  "https://api.ebay.com/oauth/api_scope/commerce.identity.readonly",
];

export const EBAY_HOSTS = {
  auth: "https://auth.ebay.com/oauth2/authorize",
  token: "https://api.ebay.com/identity/v1/oauth2/token",
  api: "https://api.ebay.com",
  apiz: "https://apiz.ebay.com",
  trading: "https://api.ebay.com/ws/api.dll",
};

export const EBAY_MARKETPLACE = "EBAY_US";

export interface EbayConfig {
  clientId: string;
  clientSecret: string;
  ruName: string;
  tokenKey: string;
}

/** Names of the eBay settings that are still missing. Empty when everything is set. */
export function missingEbaySettings(): string[] {
  const missing: string[] = [];
  if (!process.env.EBAY_CLIENT_ID) missing.push("EBAY_CLIENT_ID");
  if (!process.env.EBAY_CLIENT_SECRET) missing.push("EBAY_CLIENT_SECRET");
  if (!process.env.EBAY_RU_NAME) missing.push("EBAY_RU_NAME");
  if (!process.env.SUPABASE_SECRET_KEY) missing.push("SUPABASE_SECRET_KEY");
  return missing;
}

export function ebayConfig(): EbayConfig {
  const missing = missingEbaySettings();
  if (missing.length) throw new Error(`eBay isn't set up yet. Missing settings: ${missing.join(", ")}.`);
  return {
    clientId: process.env.EBAY_CLIENT_ID!,
    clientSecret: process.env.EBAY_CLIENT_SECRET!,
    ruName: process.env.EBAY_RU_NAME!,
    tokenKey: tokenKeyFrom(process.env.EBAY_CLIENT_SECRET!),
  };
}

/** The key that locks stored eBay tokens, derived from the eBay secret so there's one less setting. */
export function tokenKeyFrom(clientSecret: string) {
  return Buffer.from(hkdfSync("sha256", clientSecret, "pokemon-ebay-dashboard", "ebay-token-key", 32)).toString("base64");
}

/** The verification token eBay asks for when you set up account-deletion notices (64 letters and digits). */
export function deletionVerificationToken(clientSecret = process.env.EBAY_CLIENT_SECRET ?? "") {
  if (!clientSecret) return null;
  return createHash("sha256").update(`ebay-deletion:${clientSecret}`).digest("hex");
}

export const DELETION_PATH = "/api/ebay/account-deletion";
