import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  ALL_SPORT_SLUGS,
  hashPassword,
  parseAllowedSports,
  requireSuperAdmin,
} from "@/lib/auth";
import type { UserRoleType } from "@/lib/auth-token";

const createUserSchema = z.object({
  username: z
    .string()
    .min(3)
    .max(64)
    .regex(/^[a-zA-Z0-9._-]+$/, "Only letters, numbers, ., _, - allowed"),
  password: z.string().min(4).max(128),
  displayName: z.string().min(1).max(120),
  role: z.enum(["SUPER_ADMIN", "PRODUCER", "OPERATOR"]).default("OPERATOR"),
  isEnabled: z.boolean().default(true),
  allowedSports: z.array(z.string()).default([...ALL_SPORT_SLUGS]),
  maxLiveGames: z.number().int().min(1).max(100).default(5),
});

export async function GET() {
  const admin = await requireSuperAdmin();
  if (!admin) {
    return NextResponse.json(
      { error: "Super Admin access required" },
      { status: 403 }
    );
  }

  try {
    const users = await prisma.adminUser.findMany({
      orderBy: [{ role: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        username: true,
        displayName: true,
        role: true,
        isEnabled: true,
        allowedSportsJson: true,
        maxLiveGames: true,
        createdAt: true,
        _count: {
          select: {
            ownedMatches: true,
            assignedMatches: true,
            teams: true,
            templates: true,
          },
        },
      },
    });

    return NextResponse.json({
      users: users.map((u) => {
        const role = u.role as UserRoleType;
        return {
          id: u.id,
          username: u.username,
          displayName: u.displayName,
          role,
          isEnabled: u.isEnabled,
          allowedSports: parseAllowedSports(u.allowedSportsJson, role),
          maxLiveGames: u.maxLiveGames,
          createdAt: u.createdAt.toISOString(),
          counts: u._count,
        };
      }),
    });
  } catch (err) {
    console.error("GET /api/admin/users error:", err);
    return NextResponse.json({ error: "Failed to load users" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const admin = await requireSuperAdmin();
  if (!admin) {
    return NextResponse.json(
      { error: "Super Admin access required" },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const data = createUserSchema.parse(body);
    const username = data.username.trim().toLowerCase();

    const existing = await prisma.adminUser.findUnique({
      where: { username },
      select: { id: true },
    });
    if (existing) {
      return NextResponse.json(
        { error: `Username "${username}" is already taken.` },
        { status: 409 }
      );
    }

    const allowedSports =
      data.role === "SUPER_ADMIN"
        ? ["*"]
        : parseAllowedSports(data.allowedSports, data.role);

    const created = await prisma.adminUser.create({
      data: {
        username,
        passwordHash: hashPassword(data.password),
        displayName: data.displayName.trim(),
        role: data.role,
        isEnabled: data.isEnabled,
        allowedSportsJson: allowedSports,
        maxLiveGames: data.maxLiveGames,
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

    return NextResponse.json(
      {
        user: {
          ...created,
          allowedSports,
          createdAt: created.createdAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: err.errors.map((e) => e.message).join("; ") },
        { status: 400 }
      );
    }
    console.error("POST /api/admin/users error:", err);
    return NextResponse.json({ error: "Failed to create user" }, { status: 500 });
  }
}
