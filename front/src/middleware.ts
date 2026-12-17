import { jwtDecode } from "jwt-decode";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { IUser } from "./interfaces/user";
import { Perms, toPerms } from "./interfaces/perms";

/**
 * Roles allowed to open each protected page.
 * This check only improves navigation (UX): the token is decoded without
 * verifying its signature, so the real access control is done by the
 * backend guards (AuthGuard, PermsGuard) on every API request.
 */
const PROTECTED_ROUTES: Record<string, Perms[]> = {
  "/rentals": [Perms.R, Perms.A],
  "/games": [Perms.A],
  "/users": [Perms.A],
};

/**
 * Reads permissions from the Authorization cookie.
 * @param {string | undefined} token - JWT stored in the cookie
 * @returns {Perms | null} permissions or null for a missing, invalid or expired token
 */
const readPermissions = (token: string | undefined): Perms | null => {
  if (!token) return null;
  try {
    const payload = jwtDecode<IUser>(token);
    if (!payload.exp || Date.now() >= payload.exp * 1000) return null;
    return toPerms(payload.permissions);
  } catch {
    return null;
  }
};

export function middleware(request: NextRequest) {
  const perms = readPermissions(request.cookies.get("Authorization")?.value);
  const path = request.nextUrl.pathname;

  if (["/register", "/login"].includes(path) && perms) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  const allowed = PROTECTED_ROUTES[path];
  if (allowed && (!perms || !allowed.includes(perms))) {
    return NextResponse.redirect(new URL(perms ? "/" : "/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/login", "/register", "/rentals", "/games", "/users"],
};
