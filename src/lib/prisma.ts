import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@prisma/client";
import path from "path";

function resolveDbUrl(): string {
  const envUrl = process.env.DATABASE_URL;

  if (envUrl) {
    // If it's an absolute path like file:/data/crownchef.db, use as-is
    if (envUrl.startsWith("file:/") && !envUrl.startsWith("file:./")) {
      return envUrl;
    }
    // Relative path like file:./crownchef.db — resolve relative to prisma dir
    if (envUrl.startsWith("file:./")) {
      const relPath = envUrl.replace("file:./", "");
      return `file:${path.join(process.cwd(), "prisma", relPath)}`;
    }
    return envUrl;
  }

  // Default fallback
  return `file:${path.join(process.cwd(), "prisma", "crownchef.db")}`;
}

const dbUrl = resolveDbUrl();

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient() {
  const adapter = new PrismaBetterSqlite3({ url: dbUrl });
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
