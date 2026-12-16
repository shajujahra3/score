import { prisma } from "@/lib/prisma";
import { MULTI_SPORT_SEED_CONFIGS } from "@/sports/registry";

export async function ensureSport(slug: string = "soccer") {
  const normalized = slug.toLowerCase().trim() || "soccer";
  const existing = await prisma.sport.findUnique({
    where: { slug: normalized },
  });
  if (existing) return existing;

  const seedCfg = MULTI_SPORT_SEED_CONFIGS.find((s) => s.slug === normalized);
  return prisma.sport.create({
    data: {
      slug: normalized,
      name: seedCfg?.name ?? normalized.charAt(0).toUpperCase() + normalized.slice(1),
      configJson: (seedCfg?.configJson ?? {
        periods: 2,
        halfDurationMinutes: 45,
        extraTimeDurationMinutes: 15,
        maxStarters: 11,
      }) as object,
    },
  });
}

export function formatApiError(err: unknown, fallback: string): string {
  if (err && typeof err === "object") {
    const msg = "message" in err ? String((err as { message: unknown }).message) : "";
    if (msg.includes("Can't reach database server")) {
      return "Cannot connect to the MySQL database server. Check DATABASE_URL and ensure MySQL is running, then run `npm run db:setup`.";
    }
    if (msg.includes("does not exist in the current database")) {
      return "Database tables not initialized yet. Run `npm run db:setup`.";
    }
  }
  return fallback;
}
