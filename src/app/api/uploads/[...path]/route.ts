import { readFile } from "fs/promises";
import path from "path";

export const runtime = "nodejs";

const CONTENT_TYPES: Record<string, string> = {
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

export async function GET(
  _request: Request,
  context: { params: Promise<{ path: string[] }> }
) {
  try {
    const { path: segments } = await context.params;
    if (!segments || segments.length < 2) {
      return new Response("Not Found", { status: 404 });
    }

    const rootDir = path.resolve(process.cwd(), "public", "uploads");
    const targetPath = path.resolve(rootDir, ...segments);

    if (!targetPath.startsWith(rootDir + path.sep)) {
      return new Response("Forbidden", { status: 403 });
    }

    const fileBuffer = await readFile(targetPath);
    const ext = path.extname(targetPath).toLowerCase();
    const contentType = CONTENT_TYPES[ext] || "application/octet-stream";

    return new Response(fileBuffer, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
      },
    });
  } catch {
    return new Response("Not Found", { status: 404 });
  }
}
