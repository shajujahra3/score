import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  ensureDefaultAdminUser,
  parseAllowedSports,
  verifyPassword,
} from "@/lib/auth";
import {
  ADMIN_SESSION_COOKIE,
  signAdminSessionToken,
  type UserRoleType,
} from "@/lib/auth-token";

const loginSchema = z.object({
  username: z.string().min(1).max(64),
  password: z.string().min(1).max(128),
});

export async function POST(request: Request) {
  try {
    await ensureDefaultAdminUser();
    const body = await request.json();
    const { username, password } = loginSchema.parse(body);

    const user = await prisma.adminUser.findUnique({
      where: { username: username.trim() },
    });

    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json(
        { error: "Invalid username or password" },
        { status: 401 }
      );
    }

    if (!user.isEnabled) {
      return NextResponse.json(
        { error: "This user account has been disabled by the administrator." },
        { status: 403 }
      );
    }

    const role = (user.role as UserRoleType) || "OPERATOR";
    const allowedSports = parseAllowedSports(user.allowedSportsJson, role);

    const token = await signAdminSessionToken({
      uid: user.id,
      username: user.username,
      role,
    });

    const response = NextResponse.json({
      authenticated: true,
      user: {
        id: user.id,
        username: user.username,
        displayName: user.displayName,
        role,
        allowedSports,
        maxLiveGames: user.maxLiveGames,
      },
    });

    const isHttps =
      process.env.COOKIE_SECURE === "true" ||
      request.headers.get("x-forwarded-proto") === "https" ||
      request.url.startsWith("https://");

    response.cookies.set(ADMIN_SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Username and password are required" },
        { status: 400 }
      );
    }
    console.error("POST /api/auth/login error:", err);
    return NextResponse.json({ error: "Login failed" }, { status: 500 });
  }
}
