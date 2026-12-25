import { prisma } from '@/lib/prisma';

/** 記下給過的代號，之後不再配給別人。 */
export const retireCode = code => prisma.printRetiredCode.upsert({ where: { code }, update: {}, create: { code } });

export async function retiredCodes() {
  return (await prisma.printRetiredCode.findMany({ select: { code: true } })).map(r => r.code);
}
