const ActivityLog = require('../models/ActivityLog');

const logActivity = async (userId, action, entityType = null, entityId = null, req = null) => {
  try {
    // Get IP address (works on Render because of the proxy)
    const ipAddress = req ? (req.headers['x-forwarded-for'] || req.socket.remoteAddress) : 'Unknown';
    
    await ActivityLog.create({
      user_id: userId,
      action,
      entity_type: entityType,
      entity_id: entityId,
      ip_address: ipAddress
    });
  } catch (error) {
    // We use console.error so it doesn't crash the app if logging fails
    console.error('Failed to log activity:', error);
  }
};

module.exports = logActivity;