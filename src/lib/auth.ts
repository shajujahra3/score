import crypto from "crypto";
import { cookies } from "next/headers";
import { prisma } from "./prisma";
import {
  ADMIN_SESSION_COOKIE,
  CONTROLLER_TOKEN_HEADER,
  verifyAdminSessionToken,
  type AdminSessionPayload,
} from "./auth-token";

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, keyHex] = stored.split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function generateShareToken(): string {
  return crypto.randomBytes(20).toString("base64url");
}

export async function ensureDefaultAdminUser() {
  const count = await prisma.adminUser.count();
  if (count > 0) return;

  const username = (process.env.ADMIN_USERNAME || "admin").trim();
  const password = process.env.ADMIN_PASSWORD || "score1234";

  await prisma.adminUser.create({
    data: {
      username,
      passwordHash: hashPassword(password),
      displayName: "Main Broadcast Admin",
    },
  });
}

export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  return verifyAdminSessionToken(token);
}

export async function validateControlShareToken(
  token: string | null | undefined,
  requiredMatchId?: number
): Promise<{
  valid: boolean;
  reason?: string;
  link?: {
    id: number;
    token: string;
    label: string;
    matchId: number | null;
    isEnabled: boolean;
    expiresAt: Date | null;
  };
}> {
  if (!token || token.trim().length < 10) {
    return { valid: false, reason: "Missing share token" };
  }

  const link = await prisma.controlShareLink.findUnique({
    where: { token: token.trim() },
  });

  if (!link) {
    return { valid: false, reason: "Control link not found" };
  }
  if (!link.isEnabled) {
    return {
      valid: false,
      reason: "This control link has been disabled by the main administrator.",
    };
  }
  if (link.expiresAt && link.expiresAt.getTime() < Date.now()) {
    return {
      valid: false,
      reason: "This temporary control link has expired.",
    };
  }
  if (
    requiredMatchId !== undefined &&
    link.matchId !== null &&
    link.matchId !== requiredMatchId
  ) {
    return {
      valid: false,
      reason: "This link is restricted to a different match.",
    };
  }

  // Update lastUsedAt asynchronously (non-blocking)
  prisma.controlShareLink
    .update({
      where: { id: link.id },
      data: { lastUsedAt: new Date() },
    })
    .catch(() => {
      // ignore non-critical timestamp update error
    });

  return { valid: true, link };
}

/**
 * Checks whether an incoming API request is authorized as Main Admin
 * OR via a valid, enabled Control Share Link token header (`x-control-token`).
 */
export async function checkControlAccess(
  request: Request,
  matchId?: number
): Promise<{
  authorized: boolean;
  role: "admin" | "controller" | "none";
  error?: string;
}> {
  const admin = await getAdminSession();
  if (admin) {
    return { authorized: true, role: "admin" };
  }

  const shareToken = request.headers.get(CONTROLLER_TOKEN_HEADER);
  if (shareToken) {
    const check = await validateControlShareToken(shareToken, matchId);
    if (check.valid) {
      return { authorized: true, role: "controller" };
    }
    return {
      authorized: false,
      role: "none",
      error: check.reason || "Control link disabled",
    };
  }

  return {
    authorized: false,
    role: "none",
    error: "Authentication required",
  };
}
