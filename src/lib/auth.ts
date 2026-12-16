import crypto from "crypto";
import { cookies } from "next/headers";
import { prisma } from "./prisma";
import {
  ADMIN_SESSION_COOKIE,
  CONTROLLER_TOKEN_HEADER,
  verifyAdminSessionToken,
  type AdminSessionPayload,
  type UserRoleType,
} from "./auth-token";

export const ALL_SPORT_SLUGS = [
  "soccer",
  "cricket",
  "padel",
  "badminton",
  "volleyball",
  "basketball",
] as const;

export type SupportedSportSlug = (typeof ALL_SPORT_SLUGS)[number];

export interface AuthenticatedUser {
  id: number;
  username: string;
  displayName: string;
  role: UserRoleType;
  isEnabled: boolean;
  allowedSports: string[];
  maxLiveGames: number;
}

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

export function parseAllowedSports(raw: unknown, role: UserRoleType): string[] {
  if (role === "SUPER_ADMIN") return ["*"];
  if (Array.isArray(raw)) {
    const cleaned = raw
      .map((s) => String(s).toLowerCase().trim())
      .filter((s) => s === "*" || (ALL_SPORT_SLUGS as readonly string[]).includes(s));
    if (cleaned.length > 0) return Array.from(new Set(cleaned));
  }
  return [...ALL_SPORT_SLUGS];
}

export function isSportAllowed(
  user: Pick<AuthenticatedUser, "role" | "allowedSports">,
  sportSlug: string
): boolean {
  if (user.role === "SUPER_ADMIN") return true;
  if (user.allowedSports.includes("*")) return true;
  return user.allowedSports.includes(sportSlug.toLowerCase());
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
      role: "SUPER_ADMIN",
      isEnabled: true,
      allowedSportsJson: ["*"],
      maxLiveGames: 20,
    },
  });
}

export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  return verifyAdminSessionToken(token);
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const session = await getAdminSession();
  if (!session) return null;

  const user = await prisma.adminUser.findUnique({
    where: { id: session.uid },
    select: {
      id: true,
      username: true,
      displayName: true,
      role: true,
      isEnabled: true,
      allowedSportsJson: true,
      maxLiveGames: true,
    },
  });

  if (!user || !user.isEnabled) return null;

  const role = (user.role as UserRoleType) || "OPERATOR";
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    role,
    isEnabled: user.isEnabled,
    allowedSports: parseAllowedSports(user.allowedSportsJson, role),
    maxLiveGames: user.maxLiveGames ?? 5,
  };
}

export async function requireSuperAdmin(): Promise<AuthenticatedUser | null> {
  const user = await getCurrentUser();
  if (!user || user.role !== "SUPER_ADMIN") return null;
  return user;
}

export async function canUserAccessMatch(
  user: AuthenticatedUser,
  matchId: number
): Promise<boolean> {
  if (user.role === "SUPER_ADMIN") return true;

  const match = await prisma.match.findUnique({
    where: { id: matchId },
    select: {
      ownerId: true,
      controllers: {
        where: { userId: user.id },
        select: { id: true },
        take: 1,
      },
    },
  });

  if (!match) return false;
  if (match.ownerId === user.id) return true;
  if (match.controllers.length > 0) return true;
  // Legacy unowned matches are accessible to producers
  if (match.ownerId === null && user.role === "PRODUCER") return true;
  return false;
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
 * Checks whether an incoming API request is authorized as an authenticated user
 * (Super Admin, Match Owner, or Assigned MatchController) OR via a valid Control Share Link (`x-control-token`).
 */
export async function checkControlAccess(
  request: Request,
  matchId?: number
): Promise<{
  authorized: boolean;
  role: "admin" | "controller" | "none";
  user?: AuthenticatedUser;
  error?: string;
}> {
  const user = await getCurrentUser();
  if (user) {
    if (matchId === undefined) {
      return {
        authorized: true,
        role: user.role === "SUPER_ADMIN" ? "admin" : "controller",
        user,
      };
    }
    const allowed = await canUserAccessMatch(user, matchId);
    if (allowed) {
      return {
        authorized: true,
        role: user.role === "SUPER_ADMIN" ? "admin" : "controller",
        user,
      };
    }
    return {
      authorized: false,
      role: "none",
      error: "You do not have control access to this match.",
    };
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
