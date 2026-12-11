import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { EBAY_SCOPES } from "@/lib/ebay/config";
import { fetchIdentity } from "@/lib/ebay/api";
import { exchangeCode, sealTokens } from "@/lib/ebay/oauth";

// eBay sends the owner back here after they approve (or decline) access.
export async function GET(request: NextRequest) {
  const back = (query: string) => {
    const res = NextResponse.redirect(new URL(`/ebay?${query}`, request.url));
    res.cookies.delete({ name: "ebay_oauth_state", path: "/api/ebay" });
    return res;
  };
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return NextResponse.redirect(new URL("/login", request.url));

  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  const state = params.get("state");
  if (!code) return back("error=declined");
  if (!state || state !== request.cookies.get("ebay_oauth_state")?.value) return back("error=state");

  try {
    const tokens = await exchangeCode(code);
    if (!tokens.refresh_token) throw new Error("eBay didn't send a long-term token.");
    const who = await fetchIdentity(tokens.access_token).catch(() => ({}) as { userId?: string; username?: string });
    const { error } = await supabase.from("ebay_connections").upsert({
      user_id: userId,
      ebay_user_id: who.userId ?? null,
      ebay_username: who.username ?? null,
      scopes: EBAY_SCOPES.join(" "),
      last_sync_error: null,
      connected_at: new Date().toISOString(),
      ...sealTokens(tokens),
    });
    if (error) throw new Error(error.message);
  } catch (e) {
    console.error("eBay connect failed", e);
    return back(`error=${encodeURIComponent((e as Error).message).slice(0, 300)}`);
  }
  return back("connected=1");
}
