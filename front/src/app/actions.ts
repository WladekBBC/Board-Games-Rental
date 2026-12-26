"use server";

import { cookies } from "next/headers";

/*
 * Server Actions for the session cookie. The cookie is httpOnly, so the
 * browser scripts cannot read it directly; it is set and read on the
 * Next.js server.
 */

/**
 * Reads a cookie
 * @param {string} name - cookie name
 * @returns cookie or undefined
 */
export const getCookie = async (name: string) => (await cookies()).get(name);

/**
 * Sets an httpOnly cookie that expires together with the JWT
 * @param {string} name - cookie name
 * @param {string} value - cookie value
 * @param {number} exp - expiry time in seconds since 1970 (the JWT exp claim)
 */
export const setCookie = async (name: string, value: string, exp: number) => {
  (await cookies()).set(name, value, {
    expires: new Date(exp * 1000),
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
};

/**
 * Deletes a cookie (logout)
 * @param {string} name - cookie name
 */
export const deleteCookie = async (name: string) => {
  (await cookies()).delete(name);
};

/**
 * Checks whether a cookie exists
 * @param {string} name - cookie name
 * @returns {Promise<boolean>} true when it exists
 */
export const checkCookie = async (name: string) => (await cookies()).has(name);
