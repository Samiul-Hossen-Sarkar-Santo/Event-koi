/**
 * Admin Service
 * Handles admin dashboard, user management, and moderation
 */

const User = require('../models/User');
const Event = require('../models/Event');
const Report = require('../models/Report');
const AdminLog = require('../models/AdminLog');
const { PAGINATION, ACCOUNT_STATUS, EVENT_STATUS, REPORT_STATUS } = require('../utils/constants');

/**
 * Get admin dashboard statistics
 * @returns {Promise<Object>} Dashboard stats
 */
const getDashboardStats = async () => {
  const [
    totalUsers,
    totalOrganizers,
    totalEvents,
    activeEvents,
    pendingReports
  ] = await Promise.all([
    User.countDocuments({ role: 'user' }),
    User.countDocuments({ role: 'organizer' }),
    Event.countDocuments(),
    Event.countDocuments({ status: EVENT_STATUS.ACTIVE }),
    Report.countDocuments({ status: REPORT_STATUS.PENDING })
  ]);

  return {
    users: {
      total: totalUsers,
      organizers: totalOrganizers
    },
    events: {
      total: totalEvents,
      active: activeEvents
    },
    reports: {
      pending: pendingReports
    }
  };
};

/**
 * Get users with filters
 * @param {Object} filters - Filter options
 * @param {number} page - Page number
 * @param {number} limit - Items per page
 * @returns {Promise<{users: Array, total: number}>}
 */
const getUsers = async (filters = {}, page = PAGINATION.DEFAULT_PAGE, limit = PAGINATION.DEFAULT_LIMIT) => {
  const query = {};

  if (filters.role) {
    query.role = filters.role;
  }

  if (filters.status) {
    query.accountStatus = filters.status;
  }

  if (filters.search) {
    query.$or = [
      { username: { $regex: filters.search, $options: 'i' } },
      { name: { $regex: filters.search, $options: 'i' } },
      { email: { $regex: filters.search, $options: 'i' } }
    ];
  }

  const skip = (page - 1) * limit;

  const [users, total] = await Promise.all([
    User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    User.countDocuments(query)
  ]);

  return { users, total };
};

/**
 * Get detailed user info (admin)
 * @param {string} userId - User ID
 * @returns {Promise<Object>} User details with stats
 */
const getUserDetails = async (userId) => {
  const user = await User.findById(userId).select('-password').lean();
  
  if (!user) {
    throw new Error('User not found');
  }

  // Get additional stats
  const [eventCount, reportCount] = await Promise.all([
    Event.countDocuments({ organizer: userId }),
    Report.countDocuments({ reportedBy: userId })
  ]);

  return {
    ...user,
    stats: {
      eventsCreated: eventCount,
      reportsSubmitted: reportCount,
      favoriteCount: user.favoriteEvents?.length || 0
    }
  };
};

/**
 * Ban a user
 * @param {string} userId - User ID to ban
 * @param {string} reason - Reason for ban
 * @param {string} adminId - Admin user ID
 * @returns {Promise<Object>} Updated user
 */
const banUser = async (userId, reason, adminId) => {
  const user = await User.findById(userId);
  
  if (!user) {
    throw new Error('User not found');
  }

  if (user.role === 'admin') {
    throw new Error('Cannot ban an admin user');
  }

  user.accountStatus = ACCOUNT_STATUS.BANNED;
  user.statusReason = reason;
  user.statusChangedAt = new Date();
  user.statusChangedBy = adminId;

  await user.save();

  // Log admin action
  await logAdminAction(adminId, 'ban_user', 'user', userId, `Banned user: ${reason}`);

  const userObj = user.toObject();
  delete userObj.password;
  return userObj;
};

/**
 * Unban a user
 * @param {string} userId - User ID to unban
 * @param {string} adminId - Admin user ID
 * @returns {Promise<Object>} Updated user
 */
const unbanUser = async (userId, adminId) => {
  const user = await User.findById(userId);
  
  if (!user) {
    throw new Error('User not found');
  }

  user.accountStatus = ACCOUNT_STATUS.ACTIVE;
  user.statusReason = '';
  user.statusChangedAt = new Date();
  user.statusChangedBy = adminId;

  await user.save();

  // Log admin action
  await logAdminAction(adminId, 'unban_user', 'user', userId, 'Unbanned user');

  const userObj = user.toObject();
  delete userObj.password;
  return userObj;
};

/**
 * Remove an event (admin moderation)
 * @param {string} eventId - Event ID
 * @param {string} reason - Reason for removal
 * @param {string} adminId - Admin user ID
 * @returns {Promise<Object>} Updated event
 */
const removeEvent = async (eventId, reason, adminId) => {
  const event = await Event.findById(eventId);
  
  if (!event) {
    throw new Error('Event not found');
  }

  event.status = EVENT_STATUS.REMOVED;
  event.adminRemarks = reason;

  await event.save();

  // Log admin action
  await logAdminAction(adminId, 'remove_event', 'event', eventId, `Removed event: ${reason}`);

  return event;
};

/**
 * Get admin action logs
 * @param {Object} filters - Filter options
 * @param {number} page - Page number
 * @param {number} limit - Items per page
 * @returns {Promise<{logs: Array, total: number}>}
 */
const getAdminLogs = async (filters = {}, page = PAGINATION.DEFAULT_PAGE, limit = PAGINATION.DEFAULT_LIMIT) => {
  const query = {};

  if (filters.adminId) {
    query.adminId = filters.adminId;
  }

  if (filters.action) {
    query.action = filters.action;
  }

  if (filters.targetType) {
    query.targetType = filters.targetType;
  }

  const skip = (page - 1) * limit;

  const [logs, total] = await Promise.all([
    AdminLog.find(query)
      .populate('adminId', 'username name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    AdminLog.countDocuments(query)
  ]);

  return { logs, total };
};

/**
 * Helper function to log admin actions
 */
const logAdminAction = async (adminId, action, targetType, targetId, details) => {
  try {
    const log = new AdminLog({
      adminId,
      action,
      targetType,
      targetId,
      details
    });
    await log.save();
  } catch (error) {
    console.error('Failed to log admin action:', error);
  }
};

module.exports = {
  getDashboardStats,
  getUsers,
  getUserDetails,
  banUser,
  unbanUser,
  removeEvent,
  getAdminLogs,
  logAdminAction
};
