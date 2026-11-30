import jwt from "jsonwebtoken";
import type { CookieOptions } from "express";
import { env } from "../config/env";

export interface TokenUser {
  id: number;
  email: string;
}

const UNIT_MS: Record<string, number> = {
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
};

/** "7d" -> milidetik, dipakai untuk masa berlaku cookie. */
function durationToMs(value: string): number {
  const match = /^(\d+)([smhd])$/.exec(value);
  if (!match) return UNIT_MS.d * 7;
  return Number(match[1]) * UNIT_MS[match[2]];
}

export function signToken(user: TokenUser): string {
  return jwt.sign({ uid: user.id, email: user.email }, env.JWT_SECRET, {
    algorithm: "HS256",
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions["expiresIn"],
  });
}

export function verifyToken(token: string): TokenUser | null {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] });
    if (typeof decoded === "string") return null;
    if (typeof decoded.uid !== "number" || typeof decoded.email !== "string") return null;
    return { id: decoded.uid, email: decoded.email };
  } catch {
    return null;
  }
}

export function authCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAMESITE,
    maxAge: durationToMs(env.JWT_EXPIRES_IN),
    path: "/",
  };
}

export function clearCookieOptions(): CookieOptions {
  const { maxAge: _maxAge, ...rest } = authCookieOptions();
  return rest;
}
