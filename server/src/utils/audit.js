import AuditLog from '../models/AuditLog.js';

export async function recordAudit({ actor, action, targetType, targetId = '', reason = '', metadata = {} }) {
  try {
    await AuditLog.create({
      actorId: actor?._id || null,
      actorEmail: actor?.email || 'system',
      actorRole: actor?.role || 'system',
      action,
      targetType,
      targetId: String(targetId || ''),
      reason,
      metadata
    });
  } catch (err) {
    console.error('[AUDIT] Failed to record audit log:', err.message);
  }
}
