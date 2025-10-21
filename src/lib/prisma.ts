import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prismaMain?: PrismaClient;
  branchClients?: Record<string, PrismaClient>;
};

export const prismaMain =
  globalForPrisma.prismaMain ?? new PrismaClient();

if (!globalForPrisma.prismaMain) globalForPrisma.prismaMain = prismaMain;

export function getBranchClient(town: string): PrismaClient {
  const url = process.env[`MYSQL_URL_BRANCH_${town}`];
  if (!url) throw new Error(`Missing MYSQL_URL_BRANCH_${town}`);
  const map = (globalForPrisma.branchClients ??= {});
  if (!map[town]) {
    map[town] = new PrismaClient({ datasources: { db: { url } } });
  }
  return map[town];
}


