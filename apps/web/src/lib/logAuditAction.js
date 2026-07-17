import pb from '@/lib/pocketbaseClient.js';

/**
 * Logs an action to the audit_logs PocketBase collection.
 * Silently fails if the collection doesn't exist yet — audit logging
 * must never block the main action.
 *
 * @param {object} params
 * @param {string} params.action      - e.g. "UPDATE_STATUS", "DELETE", "CREATE", "LOGIN"
 * @param {string} params.resource    - e.g. "registrations", "users", "orders"
 * @param {string} [params.resourceId]  - PocketBase record ID
 * @param {string} [params.details]     - Human-readable description
 * @param {string} [params.userEmail]   - Actor email
 * @param {string} [params.userRole]    - Actor role
 */
export const logAuditAction = async ({
  action,
  resource,
  resourceId = '',
  details = '',
  userEmail = '',
  userRole = '',
}) => {
  try {
    await pb.collection('audit_logs').create(
      {
        action,
        resource,
        resourceId,
        details,
        userEmail,
        userRole,
      },
      { $autoCancel: false }
    );
  } catch (e) {
    // Silently fail — audit logging must never block the main action
    console.warn('[AuditLog] Failed to log action:', e);
  }
};
