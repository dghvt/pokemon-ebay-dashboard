import { createHash, createVerify } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createClient as createPlainClient } from "@supabase/supabase-js";
import { appToken } from "@/lib/ebay/oauth";
import { DELETION_PATH, EBAY_HOSTS, deletionVerificationToken } from "@/lib/ebay/config";

// eBay requires every app to accept "this eBay user deleted their account" notices.
// GET answers eBay's one-time check; POST erases what we stored for that eBay user.



export async function GET(request: NextRequest) {
  const challenge = request.nextUrl.searchParams.get("challenge_code");
  if (!challenge) return NextResponse.json({ error: "missing challenge_code" }, { status: 400 });
  const token = deletionVerificationToken();
  if (!token) return NextResponse.json({ error: "eBay isn't set up yet" }, { status: 503 });
  const endpoint = `${request.nextUrl.origin}${DELETION_PATH}`; // the exact address given to eBay
  const challengeResponse = createHash("sha256").update(challenge).update(token).update(endpoint).digest("hex");
  return NextResponse.json({ challengeResponse });
}

const keyCache = new Map<string, string>();

async function publicKey(kid: string) {
  const cached = keyCache.get(kid);
  if (cached) return cached;
  const { access_token } = await appToken();
  const res = await fetch(`${EBAY_HOSTS.api}/commerce/notification/v1/public_key/${encodeURIComponent(kid)}`, {
    headers: { Authorization: `Bearer ${access_token}` },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`public key lookup failed (${res.status})`);
  const { key } = (await res.json()) as { key: string };
  const pem = key
    .replace("-----BEGIN PUBLIC KEY-----", "-----BEGIN PUBLIC KEY-----\n")
    .replace("-----END PUBLIC KEY-----", "\n-----END PUBLIC KEY-----");
  keyCache.set(kid, pem);
  return pem;
}

async function signatureIsValid(raw: string, header: string | null) {
  if (!header) return false;
  const sig = JSON.parse(Buffer.from(header, "base64").toString("utf8")) as { kid: string; signature: string };
  const pem = await publicKey(sig.kid);
  const check = (text: string) => createVerify("sha1").update(text).verify(pem, sig.signature, "base64");
  return check(raw) || check(JSON.stringify(JSON.parse(raw)));
}

export async function POST(request: NextRequest) {
  const raw = await request.text();
  try {
    if (!(await signatureIsValid(raw, request.headers.get("x-ebay-signature")))) {
      return new NextResponse(null, { status: 412 });
    }
  } catch (e) {
    console.error("eBay deletion notice: signature check failed", e);
    return new NextResponse(null, { status: 412 });
  }

  const body = JSON.parse(raw) as { notification?: { data?: { userId?: string; username?: string } } };
  const who = body.notification?.data ?? {};
  // Server-only key: this notice has no signed-in user, and it must erase rows for whoever matches.
  const admin = createPlainClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false },
  });
  const owners = new Set<string>();
  for (const [column, value] of [["ebay_user_id", who.userId], ["ebay_username", who.username]] as const) {
    if (!value) continue;
    const { data, error } = await admin.from("ebay_connections").select("user_id").eq(column, value);
    if (error) {
      console.error("eBay deletion notice: lookup failed", error.message);
      return new NextResponse(null, { status: 500 });
    }
    for (const row of data ?? []) owners.add(row.user_id as string);
  }
  for (const user_id of owners) {
    await admin.from("ebay_listings").delete().eq("user_id", user_id);
    await admin.from("ebay_order_lines").delete().eq("user_id", user_id);
    await admin.from("ebay_connections").delete().eq("user_id", user_id);
  }
  return new NextResponse(null, { status: 204 });
}
