import type { SupabaseClient } from "@supabase/supabase-js";
import { EBAY_HOSTS, EBAY_SCOPES, ebayConfig, type EbayConfig } from "./config";
import { decrypt, encrypt } from "./crypto";

export interface TokenResponse {
  access_token: string;
  expires_in: number;
  refresh_token?: string;
  refresh_token_expires_in?: number;
}

/** The eBay page where the owner signs in and approves read-only access. */
export function authorizeUrl(state: string, cfg: EbayConfig = ebayConfig()) {
  const u = new URL(EBAY_HOSTS.auth);
  u.searchParams.set("client_id", cfg.clientId);
  u.searchParams.set("redirect_uri", cfg.ruName);
  u.searchParams.set("response_type", "code");
  u.searchParams.set("scope", EBAY_SCOPES.join(" "));
  u.searchParams.set("state", state);
  return u.toString();
}

async function tokenRequest(body: Record<string, string>, cfg: EbayConfig): Promise<TokenResponse> {
  const res = await fetch(EBAY_HOSTS.token, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${Buffer.from(`${cfg.clientId}:${cfg.clientSecret}`).toString("base64")}`,
    },
    body: new URLSearchParams(body),
    cache: "no-store",
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const why = (json as { error_description?: string; error?: string }).error_description ?? (json as { error?: string }).error;
    throw new Error(`eBay sign-in failed (${res.status})${why ? `: ${why}` : ""}.`);
  }
  return json as TokenResponse;
}

export function exchangeCode(code: string, cfg: EbayConfig = ebayConfig()) {
  return tokenRequest({ grant_type: "authorization_code", code, redirect_uri: cfg.ruName }, cfg);
}

export function refreshAccess(refreshToken: string, cfg: EbayConfig = ebayConfig()) {
  return tokenRequest({ grant_type: "refresh_token", refresh_token: refreshToken, scope: EBAY_SCOPES.join(" ") }, cfg);
}

/** An app-only token (no user), used to check eBay's signature on notices. */
export function appToken(cfg: EbayConfig = ebayConfig()) {
  return tokenRequest({ grant_type: "client_credentials", scope: "https://api.ebay.com/oauth/api_scope" }, cfg);
}

const inSeconds = (s: number) => new Date(Date.now() + s * 1000).toISOString();

export function sealTokens(t: TokenResponse, cfg: EbayConfig = ebayConfig()) {
  return {
    access_token_enc: encrypt(t.access_token, cfg.tokenKey),
    access_token_expires_at: inSeconds(t.expires_in - 60),
    ...(t.refresh_token
      ? {
          refresh_token_enc: encrypt(t.refresh_token, cfg.tokenKey),
          refresh_token_expires_at: t.refresh_token_expires_in ? inSeconds(t.refresh_token_expires_in) : null,
        }
      : {}),
  };
}

/** A working access token for the signed-in owner, refreshed when it has run out. */
export async function accessTokenFor(supabase: SupabaseClient, userId: string): Promise<string> {
  const cfg = ebayConfig();
  const { data: conn, error } = await supabase
    .from("ebay_connections")
    .select("refresh_token_enc, access_token_enc, access_token_expires_at")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!conn) throw new Error("eBay isn't connected yet.");
  if (conn.access_token_enc && conn.access_token_expires_at && new Date(conn.access_token_expires_at) > new Date()) {
    return decrypt(conn.access_token_enc, cfg.tokenKey);
  }
  const fresh = await refreshAccess(decrypt(conn.refresh_token_enc, cfg.tokenKey), cfg);
  await supabase.from("ebay_connections").update(sealTokens(fresh, cfg)).eq("user_id", userId);
  return fresh.access_token;
}
