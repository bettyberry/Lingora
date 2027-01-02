import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/onboarding",
  "/practice",
  "/history",
  "/vocabulary",
  "/settings",
  "/admin",
];

const SUPABASE_AUTH_COOKIE_RE = /^sb-.+-auth-token(?:\.(\d+))?$/;
const TOKEN_REFRESH_BUFFER_SECONDS = 60;

function readCombinedSupabaseAuthCookie(request: NextRequest): string | null {
  const matches = request.cookies
    .getAll()
    .map((cookie) => {
      const m = SUPABASE_AUTH_COOKIE_RE.exec(cookie.name);
      if (!m) return null;
      return { index: m[1] ? Number(m[1]) : -1, value: cookie.value };
    })
    .filter((entry): entry is { index: number; value: string } => entry !== null)
    .sort((a, b) => a.index - b.index);

  if (matches.length === 0) {
    return null;
  }

  return matches.map((entry) => entry.value).join("");
}

function decodeBase64Url(input: string): string | null {
  try {
    const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(
      normalized.length + ((4 - (normalized.length % 4)) % 4),
      "="
    );
    return atob(padded);
  } catch {
    return null;
  }
}

/**
 * Checks locally whether the Supabase auth cookie's access token still has
 * time left before expiry. This is ONLY a fast-path to avoid a redundant
 * refresh round-trip in middleware — every protected Server Component and API
 * route still verifies the user cryptographically via supabase.auth.getUser().
 */
function hasFreshAccessToken(rawCookieValue: string): boolean {
  try {
    const jsonText = rawCookieValue.startsWith("base64-")
      ? decodeBase64Url(rawCookieValue.slice("base64-".length))
      : rawCookieValue;
    if (!jsonText) return false;

    const session = JSON.parse(jsonText) as {
      access_token?: string;
      expires_at?: number;
    };

    const nowSeconds = Math.floor(Date.now() / 1000);
    if (typeof session.expires_at === "number") {
      return session.expires_at - nowSeconds > TOKEN_REFRESH_BUFFER_SECONDS;
    }

    if (typeof session.access_token === "string") {
      const parts = session.access_token.split(".");
      if (parts.length !== 3 || !parts[1]) return false;
      const payloadJson = decodeBase64Url(parts[1]);
      if (!payloadJson) return false;
      const payload = JSON.parse(payloadJson) as { exp?: number };
      if (typeof payload.exp === "number") {
        return payload.exp - nowSeconds > TOKEN_REFRESH_BUFFER_SECONDS;
      }
    }

    return false;
  } catch {
    return false;
  }
}

export async function updateSession(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const isProtected = PROTECTED_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix)
  );

  // Never block public routes (landing, /auth/sign-in, /auth/sign-up, etc.)
  // on a Supabase Auth network round-trip.
  if (!isProtected || !isSupabaseConfigured()) {
    return NextResponse.next({ request });
  }

  const rawAuthCookie = readCombinedSupabaseAuthCookie(request);
  if (!rawAuthCookie) {
    const signInUrl = request.nextUrl.clone();
    signInUrl.pathname = "/auth/sign-in";
    signInUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(signInUrl);
  }

  // Skip redundant middleware refresh when the token is still fresh; the
  // protected layout / page / API route still verifies via auth.getUser().
  if (hasFreshAccessToken(rawAuthCookie)) {
    return NextResponse.next({ request });
  }

  let response = NextResponse.next({
    request,
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(
          cookiesToSet: Array<{
            name: string;
            value: string;
            options?: CookieOptions;
          }>
        ) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const signInUrl = request.nextUrl.clone();
    signInUrl.pathname = "/auth/sign-in";
    signInUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(signInUrl);
  }

  return response;
}
