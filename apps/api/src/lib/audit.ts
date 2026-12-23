import type { Request } from "express";
import { prisma } from "../prisma.js";

export interface AuditInput {
  action: string;
  actor?: string | null;
  detail?: Record<string, unknown>;
  req?: Request;
  status?: number;
}

/**
 * Persist an audit event. Never throws: a failed audit write must not break the
 * request, but it is logged so the gap is visible.
 */
export async function recordAudit(input: AuditInput): Promise<void> {
  try {
    await prisma.auditEvent.create({
      data: {
        action: input.action,
        actor: input.actor ?? null,
        method: input.req?.method ?? null,
        path: input.req?.originalUrl?.split("?")[0] ?? null,
        status: input.status ?? null,
        ip: input.req?.ip ?? null,
        detail: (input.detail ?? {}) as object,
      },
    });
  } catch (err) {
    console.error("[audit] failed to persist event", input.action, err);
  }
}
