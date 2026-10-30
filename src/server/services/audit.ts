import "server-only";
import { Types } from "mongoose";
import { connectDB } from "../db";
import { AuditLog, Notification, type INotification } from "../models/misc";

/** Record an administrative or security-relevant action. Never throws. */
export async function audit(entry: {
  actorId: string | null;
  action: string;
  summary: string;
  targetType?: string;
  targetId?: string | null;
  ip?: string;
}) {
  try {
    await connectDB();
    await AuditLog.create({
      actor: entry.actorId ? new Types.ObjectId(entry.actorId) : null,
      action: entry.action,
      summary: entry.summary.slice(0, 500),
      targetType: entry.targetType,
      targetId: entry.targetId && Types.ObjectId.isValid(entry.targetId) ? new Types.ObjectId(entry.targetId) : null,
      ip: entry.ip,
    });
  } catch (err) {
    console.error("[audit] failed to write", err);
  }
}

/** Create an in-app notification. Never throws. */
export async function notify(userId: string | Types.ObjectId, n: { kind: INotification["kind"]; title: string; body: string; link?: string }) {
  try {
    await connectDB();
    await Notification.create({
      user: new Types.ObjectId(String(userId)),
      kind: n.kind,
      title: n.title.slice(0, 140),
      body: n.body.slice(0, 2000),
      link: n.link,
    });
  } catch (err) {
    console.error("[notify] failed", err);
  }
}
