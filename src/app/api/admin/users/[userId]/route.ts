import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  hashPassword,
  parseAllowedSports,
  requireSuperAdmin,
} from "@/lib/auth";
import type { UserRoleType } from "@/lib/auth-token";

const updateUserSchema = z.object({
  displayName: z.string().min(1).max(120).optional(),
  role: z.enum(["SUPER_ADMIN", "PRODUCER", "OPERATOR"]).optional(),
  isEnabled: z.boolean().optional(),
  allowedSports: z.array(z.string()).optional(),
  maxLiveGames: z.number().int().min(1).max(100).optional(),
  newPassword: z.string().min(4).max(128).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ userId: string }> }
) {
  const admin = await requireSuperAdmin();
  if (!admin) {
    return NextResponse.json(
      { error: "Super Admin access required" },
      { status: 403 }
    );
  }

  try {
    const { userId } = await context.params;
    const id = Number(userId);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: "Invalid user ID" }, { status: 400 });
    }

    const existing = await prisma.adminUser.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const body = await request.json();
    const data = updateUserSchema.parse(body);

    // Prevent disabling or demoting the last enabled SUPER_ADMIN
    if (
      existing.role === "SUPER_ADMIN" &&
      ((data.role && data.role !== "SUPER_ADMIN") || data.isEnabled === false)
    ) {
      const otherAdmins = await prisma.adminUser.count({
        where: { role: "SUPER_ADMIN", isEnabled: true, id: { not: id } },
      });
      if (otherAdmins === 0) {
        return NextResponse.json(
          { error: "Cannot demote or disable the last active Super Admin." },
          { status: 400 }
        );
      }
    }

    const nextRole = (data.role ?? existing.role) as UserRoleType;
    const nextAllowedSports =
      data.allowedSports !== undefined
        ? nextRole === "SUPER_ADMIN"
          ? ["*"]
          : parseAllowedSports(data.allowedSports, nextRole)
        : undefined;

    const updated = await prisma.adminUser.update({
      where: { id },
      data: {
        ...(data.displayName !== undefined
          ? { displayName: data.displayName.trim() }
          : {}),
        ...(data.role !== undefined ? { role: data.role } : {}),
        ...(data.isEnabled !== undefined ? { isEnabled: data.isEnabled } : {}),
        ...(nextAllowedSports !== undefined
          ? { allowedSportsJson: nextAllowedSports }
          : {}),
        ...(data.maxLiveGames !== undefined
          ? { maxLiveGames: data.maxLiveGames }
          : {}),
        ...(data.newPassword
          ? { passwordHash: hashPassword(data.newPassword) }
          : {}),
      },
      select: {
        id: true,
        username: true,
        displayName: true,
        role: true,
        isEnabled: true,
        allowedSportsJson: true,
        maxLiveGames: true,
        createdAt: true,
      },
    });

    return NextResponse.json({
      user: {
        ...updated,
        allowedSports: parseAllowedSports(
          updated.allowedSportsJson,
          updated.role as UserRoleType
        ),
        createdAt: updated.createdAt.toISOString(),
      },
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: err.errors.map((e) => e.message).join("; ") },
        { status: 400 }
      );
    }
    console.error("PATCH /api/admin/users/[userId] error:", err);
    return NextResponse.json({ error: "Failed to update user" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ userId: string }> }
) {
  const admin = await requireSuperAdmin();
  if (!admin) {
    return NextResponse.json(
      { error: "Super Admin access required" },
      { status: 403 }
    );
  }

  try {
    const { userId } = await context.params;
    const id = Number(userId);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: "Invalid user ID" }, { status: 400 });
    }

    if (id === admin.id) {
      return NextResponse.json(
        { error: "You cannot delete your own active Super Admin account." },
        { status: 400 }
      );
    }

    const existing = await prisma.adminUser.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (existing.role === "SUPER_ADMIN") {
      const otherAdmins = await prisma.adminUser.count({
        where: { role: "SUPER_ADMIN", isEnabled: true, id: { not: id } },
      });
      if (otherAdmins === 0) {
        return NextResponse.json(
          { error: "Cannot delete the last active Super Admin." },
          { status: 400 }
        );
      }
    }

    await prisma.adminUser.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error("DELETE /api/admin/users/[userId] error:", err);
    return NextResponse.json({ error: "Failed to delete user" }, { status: 500 });
  }
}
