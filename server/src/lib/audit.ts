import { prisma } from "./prisma";

export async function logEvent(
  userId: string | null,
  action: string,
  resource: string | null,
  ip: string | undefined
) {
  try {
    await prisma.auditLog.create({
      data: { user_id: userId, action, resource, ip_address: ip ?? null },
    });
  } catch (e) {
    console.error("Audit log failed:", e);
  }
}
