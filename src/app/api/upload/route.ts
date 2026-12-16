import { NextResponse } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import crypto from "crypto";

export const runtime = "nodejs";

const ALLOWED_CATEGORIES = new Set([
  "teams",
  "players",
  "sponsors",
  "branding",
  "backgrounds",
]);
const ALLOWED_MIME_EXT: Record<string, string> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/webp": ".webp",
  "image/svg+xml": ".svg",
  "image/gif": ".gif",
};

const MAX_BYTES = 12 * 1024 * 1024; // 12MB for high-res 1080p/4K PNG backgrounds & banners

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const rawCategory = String(formData.get("category") ?? "teams").toLowerCase();

    if (!ALLOWED_CATEGORIES.has(rawCategory)) {
      return NextResponse.json(
        { error: "Invalid upload category. Use teams, players, sponsors, branding, or backgrounds." },
        { status: 400 }
      );
    }

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "File exceeds 12MB limit" },
        { status: 400 }
      );
    }

    const ext =
      ALLOWED_MIME_EXT[file.type] ||
      path.extname(file.name).toLowerCase();

    if (![".png", ".jpg", ".jpeg", ".webp", ".svg", ".gif"].includes(ext)) {
      return NextResponse.json(
        { error: "Unsupported image type. Use PNG, JPG, WebP, SVG, or GIF." },
        { status: 400 }
      );
    }

    const safeBase = file.name
      .replace(/\.[^.]+$/, "")
      .replace(/[^a-zA-Z0-9_-]/g, "-")
      .slice(0, 32)
      .toLowerCase();
    const token = crypto.randomBytes(5).toString("hex");
    const filename = `${safeBase || "asset"}-${token}${ext}`;

    const uploadDir = path.join(process.cwd(), "public", "uploads", rawCategory);
    await mkdir(uploadDir, { recursive: true });

    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(path.join(uploadDir, filename), buffer);

    return NextResponse.json(
      {
        url: `/uploads/${rawCategory}/${filename}`,
        filename,
        category: rawCategory,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/upload error:", err);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
