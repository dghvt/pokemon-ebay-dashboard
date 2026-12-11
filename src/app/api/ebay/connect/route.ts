import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { authorizeUrl } from "@/lib/ebay/oauth";
import { missingEbaySettings } from "@/lib/ebay/config";

// Sends the owner to eBay's own sign-in page. This site never sees the eBay password.
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) return NextResponse.redirect(new URL("/login", request.url));
  if (missingEbaySettings().length) return NextResponse.redirect(new URL("/ebay?error=setup", request.url));

  const state = randomBytes(24).toString("base64url");
  const res = NextResponse.redirect(authorizeUrl(state));
  res.cookies.set("ebay_oauth_state", state, { httpOnly: true, secure: true, sameSite: "lax", path: "/api/ebay", maxAge: 600 });
  return res;
}
