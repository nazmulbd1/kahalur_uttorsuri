import jwt from "jsonwebtoken";
import crypto from "crypto";
import type { CookieOptions, Request, Response } from "express";
import { env } from "../config/env";
import type { UserRole } from "../models/User";

export interface JwtPayload {
  userId: string;
  role: UserRole;
}

export const ACCESS_COOKIE_NAME = "accessToken";
export const REFRESH_COOKIE_NAME = "refreshToken";

// ব্রাউজার বন্ধ করলেও সেশন টিকে থাকার জন্য দীর্ঘমেয়াদী ও স্লাইডিং মেয়াদ (৩৬৫ দিন)
export const ACCESS_TOKEN_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
export const REFRESH_TOKEN_MAX_AGE_MS = 365 * 24 * 60 * 60 * 1000;

export function signAccessToken(payload: JwtPayload): string {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, { expiresIn: "7d" });
}

export function signRefreshToken(payload: JwtPayload): string {
  return jwt.sign(payload, env.JWT_REFRESH_SECRET, { expiresIn: "365d" });
}

export function verifyAccessToken(token: string): JwtPayload {
  return jwt.verify(token, env.JWT_ACCESS_SECRET) as JwtPayload;
}

export function verifyRefreshToken(token: string): JwtPayload {
  return jwt.verify(token, env.JWT_REFRESH_SECRET) as JwtPayload;
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function isCrossSiteRequest(req?: Request): boolean {
  if (!req) return env.IS_PROD;
  const origin = req.headers.origin;
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  if (!origin || !host) return false;
  try {
    const originHost = new URL(origin).host;
    const targetHost = Array.isArray(host) ? host[0] : host;
    return originHost !== targetHost;
  } catch {
    return env.IS_PROD;
  }
}

function getCookieBaseOptions(req?: Request): CookieOptions {
  const crossSite = isCrossSiteRequest(req);
  const isHttps =
    env.IS_PROD || req?.secure || req?.headers["x-forwarded-proto"] === "https";

  return {
    httpOnly: true,
    secure: Boolean(isHttps && (crossSite || env.IS_PROD)),
    sameSite: crossSite && isHttps ? "none" : "lax",
    path: "/",
  };
}

export function setAccessCookie(
  res: Response,
  accessToken: string,
  req?: Request
) {
  const base = getCookieBaseOptions(req);
  res.cookie(ACCESS_COOKIE_NAME, accessToken, {
    ...base,
    maxAge: ACCESS_TOKEN_MAX_AGE_MS,
  });
}

export function setAuthCookies(
  res: Response,
  accessToken: string,
  refreshToken: string,
  req?: Request
) {
  const base = getCookieBaseOptions(req);
  res.cookie(ACCESS_COOKIE_NAME, accessToken, {
    ...base,
    maxAge: ACCESS_TOKEN_MAX_AGE_MS,
  });
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
    ...base,
    maxAge: REFRESH_TOKEN_MAX_AGE_MS,
  });
}

export function clearAuthCookies(res: Response, req?: Request) {
  const base = getCookieBaseOptions(req);
  res.clearCookie(ACCESS_COOKIE_NAME, base);
  res.clearCookie(REFRESH_COOKIE_NAME, base);
}
