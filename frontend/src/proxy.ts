import { NextRequest, NextResponse } from "next/server";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSession =
    Boolean(request.cookies.get("accessToken")?.value) ||
    Boolean(request.cookies.get("refreshToken")?.value) ||
    Boolean(request.cookies.get("auth_token")?.value);

  const isProtected = [
    "/admin",
    "/profile",
    "/chat",
    "/account-deletion-pending",
  ].some((p) => pathname.startsWith(p));

  if (!isProtected) return NextResponse.next();

  if (!hasSession) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/profile/:path*",
    "/chat/:path*",
    "/account-deletion-pending",
  ],
};
