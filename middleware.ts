import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const path = req.nextUrl.pathname;

    if (token) {
      if (token.status === "DISABLED") {
        return NextResponse.redirect(new URL("/login?error=AccountDisabled", req.url));
      }

      if (path.startsWith("/admin") && token.role !== "ADMIN") {
        return NextResponse.rewrite(new URL("/403", req.url));
      }
    }
  },
  {
    callbacks: {
      authorized: ({ token }) => !!token,
    },
    pages: {
      signIn: "/login",
    }
  }
);

export const config = {
  matcher: [
    "/((?!api/auth|login|register|403|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|woff|woff2)$).*)",
  ],
};
