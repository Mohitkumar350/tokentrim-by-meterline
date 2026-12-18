import { PrismaClient } from '@prisma/client';
import { env } from '../config/env.js';

declare global {
  var __tokentrimPrisma: PrismaClient | undefined;
}

export function isDatabaseConfigured(): boolean {
  return Boolean(env.DATABASE_URL && env.DATABASE_URL.trim().length > 0);
}

export function getPrisma(): PrismaClient | null {
  if (!isDatabaseConfigured()) {
    return null;
  }

  if (!globalThis.__tokentrimPrisma) {
    globalThis.__tokentrimPrisma = new PrismaClient({
      log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
    });
  }

  return globalThis.__tokentrimPrisma;
}

export async function disconnectPrisma(): Promise<void> {
  if (globalThis.__tokentrimPrisma) {
    await globalThis.__tokentrimPrisma.$disconnect();
    globalThis.__tokentrimPrisma = undefined;
  }
}
