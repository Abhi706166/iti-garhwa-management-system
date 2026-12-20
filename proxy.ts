
import { createServerClient } from "@supabase/ssr";
import {
  NextResponse,
  type NextRequest,
} from "next/server";

// Preserve refreshed authentication cookies
// when redirecting to another page.
function secureRedirect(
  request: NextRequest,
  response: NextResponse,
  destination: string
) {
  const redirect = NextResponse.redirect(
    new URL(destination, request.url)
  );

for (const cookie of response.cookies.getAll()) {
  redirect.cookies.set(cookie);
}

  for (const header of [
    "cache-control",
    "expires",
    "pragma",
  ]) {
    const value = response.headers.get(header);

    if (value) {
      redirect.headers.set(header, value);
    }
  }

  redirect.headers.set(
    "Cache-Control",
    "private, no-store"
  );

  return redirect;
}

export async function proxy(request: NextRequest) {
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

        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });

          response = NextResponse.next({
            request,
          });

          cookiesToSet.forEach(
            ({ name, value, options }) => {
              response.cookies.set(
                name,
                value,
                options
              );
            }
          );
        },
      },
    }
  );

  // Verify the session with Supabase Auth.
  // Never authorize from sessionStorage.
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return secureRedirect(
      request,
      response,
      "/login"
    );
  }

  // Retrieve the user's role from the
  // protected database function.
  const {
    data: profile,
    error: profileError,
  } = await supabase
    .rpc("get_my_admin_profile")
    .maybeSingle();

    const adminProfile = profile as
    {
        role: "admin" | "super_admin";
    } | null;

    if (
    profileError ||
    !adminProfile ||
    !["admin", "super_admin"].includes(adminProfile.role)
    ) {

    return secureRedirect(
      request,
      response,
      "/login"
    );
  }

  const pathname = request.nextUrl.pathname;

  // Only Super Admin can open Super Admin routes.
    if (
        pathname.startsWith("/dashboard/super_admin") &&
        adminProfile.role !== "super_admin"
    ) {

    return secureRedirect(
      request,
      response,
      "/dashboard"
    );
  }

  response.headers.set(
    "Cache-Control",
    "private, no-store"
  );

  return response;
}

// Apply protection to all dashboard URLs.
export const config = {
  matcher: ["/dashboard/:path*"],
};
