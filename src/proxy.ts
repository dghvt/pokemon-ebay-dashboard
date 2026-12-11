import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Runs before every page: refreshes the login session and sends anyone
// who is not signed in to /login. Each page and action also checks the
// user again on the server (src/lib/auth.ts); this is only the first gate.
export async function proxy(request: NextRequest) {
  // eBay calls this one directly (no login), and it checks eBay's signature itself.
  if (request.nextUrl.pathname.startsWith("/api/ebay/account-deletion")) return NextResponse.next();

  let response = NextResponse.next({ request });

  // If the hosting settings are missing, say which ones instead of crashing.
  // Read each setting by its full name: Next.js only fills in settings
  // that are written out this way in the proxy.
  const missing: string[] = [];
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) missing.push("NEXT_PUBLIC_SUPABASE_URL");
  if (!process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) missing.push("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
  if (missing.length > 0) {
    return setupPage(missing);
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  let signedIn = false;
  try {
    const { data } = await supabase.auth.getClaims();
    signedIn = Boolean(data?.claims?.sub);
  } catch (error) {
    console.error("Could not check the login session", error);
  }
  const path = request.nextUrl.pathname;
  const isLogin = path.startsWith("/login");

  if (!signedIn && !isLogin) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  if (signedIn && isLogin) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return response;
}

function setupPage(missing: string[]) {
  const items = missing.map((name) => `<li><code>${name}</code></li>`).join("");
  const html = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>Setup needed</title></head>
<body style="font-family:system-ui,sans-serif;max-width:32rem;margin:3rem auto;padding:0 1rem;line-height:1.5">
<h1>Almost there: settings missing</h1>
<p>The site is online but can't reach its database yet. In Vercel, open this project, then <b>Settings → Environment Variables</b>, and add:</p>
<ul>${items}</ul>
<p>Then go to <b>Deployments</b>, tap <b>⋯</b> on the newest one and choose <b>Redeploy</b>.</p>
</body></html>`;
  return new NextResponse(html, { status: 503, headers: { "content-type": "text/html; charset=utf-8" } });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
