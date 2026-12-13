import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession, hashPassword, verifyPassword } from "@/lib/auth";
import {
  ADMIN_SESSION_COOKIE,
  signAdminSessionToken,
} from "@/lib/auth-token";

const updateCredsSchema = z.object({
  currentPassword: z.string().min(1),
  newUsername: z.string().min(2).max(64).optional(),
  displayName: z.string().min(1).max(120).optional(),
  newPassword: z.string().min(4).max(128).optional(),
});

export async function PATCH(request: Request) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const data = updateCredsSchema.parse(body);

    const user = await prisma.adminUser.findUnique({
      where: { id: session.uid },
    });
    if (!user) {
      return NextResponse.json({ error: "Account not found" }, { status: 404 });
    }

    if (!verifyPassword(data.currentPassword, user.passwordHash)) {
      return NextResponse.json(
        { error: "Current password is incorrect" },
        { status: 403 }
      );
    }

    const updated = await prisma.adminUser.update({
      where: { id: user.id },
      data: {
        ...(data.newUsername?.trim()
          ? { username: data.newUsername.trim() }
          : {}),
        ...(data.displayName?.trim()
          ? { displayName: data.displayName.trim() }
          : {}),
        ...(data.newPassword
          ? { passwordHash: hashPassword(data.newPassword) }
          : {}),
      },
      select: { id: true, username: true, displayName: true },
    });

    const token = await signAdminSessionToken({
      uid: updated.id,
      username: updated.username,
    });

    const isHttps =
      process.env.COOKIE_SECURE === "true" ||
      request.headers.get("x-forwarded-proto") === "https" ||
      request.url.startsWith("https://");

    const response = NextResponse.json({ user: updated });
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
      return NextResponse.json({ error: err.errors[0]?.message || "Invalid input" }, { status: 400 });
    }
    console.error("PATCH /api/auth/credentials error:", err);
    return NextResponse.json(
      { error: "Could not update credentials (username may already exist)." },
      { status: 500 }
    );
  }
}
