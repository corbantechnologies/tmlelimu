import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

/** Nobody sees an internal page without signing in. */
export async function middleware(req: NextRequest) {
  const secret = process.env.NEXTAUTH_SECRET;
  // NextAuth names its cookie by whether NEXTAUTH_URL is https, so accept either name.
  const token =
    (await getToken({ req, secret, secureCookie: true })) ?? (await getToken({ req, secret, secureCookie: false }));
  if (token?.token) return NextResponse.next();
  return NextResponse.redirect(new URL("/login", req.url));
}

// Route groups such as (private) are not part of the URL, so list the real paths.
// A new top-level folder in app/(private) must be added here.
export const config = {
  matcher: ["/hr/:path*", "/manager/:path*", "/employee/:path*", "/hod/:path*", "/trainer/:path*", "/sops/:path*", "/home/:path*", "/places/:path*", "/reports/:path*"],
};
