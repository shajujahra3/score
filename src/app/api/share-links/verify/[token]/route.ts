import { NextResponse } from "next/server";
import { validateControlShareToken } from "@/lib/auth";

export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const result = await validateControlShareToken(token);

  if (!result.valid || !result.link) {
    return NextResponse.json(
      { valid: false, reason: result.reason || "Invalid control link" },
      { status: 403 }
    );
  }

  return NextResponse.json({
    valid: true,
    link: {
      id: result.link.id,
      label: result.link.label,
      matchId: result.link.matchId,
      expiresAt: result.link.expiresAt?.toISOString() ?? null,
    },
  });
}
