var Activity = require('../models/Activity');

async function logActivity(payload) {
  try {
    await Activity.create({
      actor: payload.actor || null,
      actorEmail: payload.actorEmail || '',
      action: payload.action || 'UNKNOWN_ACTION',
      targetType: payload.targetType || 'UNKNOWN_TARGET',
      targetId: payload.targetId ? String(payload.targetId) : '',
      message: payload.message || '',
      metadata: payload.metadata || {}
    });
  } catch (err) {
    console.error('Activity logging failed:', err.message);
  }
}

module.exports = {
  logActivity: logActivity
};
