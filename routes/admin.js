const express = require('express');
const router = express.Router();
const Event = require('../models/Event');
const User = require('../models/User');
const Report = require('../models/Report');
const Category = require('../models/Category');
const AdminLog = require('../models/AdminLog');
const Warning = require('../models/Warning');
const Notification = require('../models/Notification');
const { sendEmail } = require('../services/emailService');

// Environment check
const isProduction = process.env.NODE_ENV === 'production';

// Safe error response helper - hides internal details in production
function sendError(res, statusCode, userMessage, err = null) {
  if (err) {
    console.error(`${userMessage}:`, err.message);
  }
  res.status(statusCode).json({ 
    message: userMessage,
    ...((!isProduction && err) && { debug: err.message })
  });
}

// Middleware to check if user is admin
function isAdmin(req, res, next) {
  if (req.session && req.session.userId && req.session.userRole === 'admin') {
    return next();
  }
  res.status(403).json({ message: 'Forbidden: Admin access required.' });
}

// Helper function to log admin actions
async function logAdminAction(adminId, action, targetType, targetId, details, req) {
  try {
    const log = new AdminLog({
      adminId,
      action,
      targetType,
      targetId,
      details,
      ipAddress: req.ip || req.connection.remoteAddress || 'unknown',
      userAgent: req.get('User-Agent')
    });
    await log.save();
  } catch (error) {
    console.error('Failed to log admin action:', error);
  }
}

// ==================== EVENT MODERATION ====================

// PUT /admin/events/:eventId/suspend - Suspend or unsuspend an event (reactive moderation)
router.put('/events/:eventId/suspend', isAdmin, async (req, res) => {
  try {
    const { eventId } = req.params;
    const { action, reason } = req.body;

    if (!['suspend', 'unsuspend', 'remove'].includes(action)) {
      return res.status(400).json({ message: 'Invalid action. Must be suspend, unsuspend, or remove' });
    }

    const event = await Event.findById(eventId).populate('organizer', 'name email');
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    const adminId = req.session.userId;
    const previousStatus = event.status;
    let logAction;

    switch (action) {
      case 'suspend':
        if (event.status === 'suspended') {
          return res.status(400).json({ message: 'Event is already suspended' });
        }
        event.status = 'suspended';
        event.suspensionReason = reason || 'Suspended by admin';
        event.suspendedBy = adminId;
        event.suspendedAt = new Date();
        logAction = 'event_suspended';
        break;

      case 'unsuspend':
        if (event.status !== 'suspended') {
          return res.status(400).json({ message: 'Event is not currently suspended' });
        }
        event.status = 'active';
        event.suspensionReason = '';
        event.suspendedBy = null;
        event.suspendedAt = null;
        logAction = 'event_unsuspended';
        break;

      case 'remove':
        event.status = 'removed';
        event.suspensionReason = reason || 'Removed by admin';
        event.suspendedBy = adminId;
        event.suspendedAt = new Date();
        logAction = 'event_removed';
        break;
    }

    await event.save();

    // Log admin action
    await logAdminAction(adminId, logAction, 'Event', eventId, {
      reason: reason || '',
      previousStatus,
      newStatus: event.status,
      eventTitle: event.title,
      organizerEmail: event.organizer?.email
    }, req);

    res.json({
      message: `Event ${action === 'suspend' ? 'suspended' : action === 'unsuspend' ? 'unsuspended' : 'removed'} successfully`,
      event: {
        _id: event._id,
        title: event.title,
        status: event.status,
        suspensionReason: event.suspensionReason,
        organizer: event.organizer
      }
    });
  } catch (err) {
    console.error('Error updating event status:', err);
    sendError(res, 500, 'Error updating event status', err);
  }
});

// GET /admin/events/moderation-queue - Get events for moderation (reported/suspended)
router.get('/events/moderation-queue', isAdmin, async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      status = 'all', // all, suspended, reported, active
      search
    } = req.query;

    let query = {};

    // Status filter
    if (status === 'suspended') {
      query.status = 'suspended';
    } else if (status === 'reported') {
      // Events that have reports - we'll need to join with Report model
      const reportedEventIds = await Report.distinct('targetId', { 
        targetType: 'Event', 
        status: 'pending' 
      });
      query._id = { $in: reportedEventIds };
    } else if (status === 'active') {
      query.status = 'active';
    }
    // 'all' shows all events

    // Search filter
    if (search && search.trim()) {
      const searchRegex = new RegExp(search.trim(), 'i');
      query.$or = [
        { title: searchRegex },
        { description: searchRegex },
        { location: searchRegex }
      ];
    }

    const skip = (page - 1) * limit;
    const events = await Event.find(query)
      .populate('organizer', 'name email username')
      .populate('suspendedBy', 'name')
      .sort({ suspendedAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Event.countDocuments(query);

    // Get report counts for each event
    const eventIds = events.map(e => e._id);
    const reportCounts = await Report.aggregate([
      { $match: { targetId: { $in: eventIds }, targetType: 'Event' } },
      { $group: { _id: '$targetId', count: { $sum: 1 }, pendingCount: { 
        $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } 
      } } }
    ]);

    const reportMap = reportCounts.reduce((acc, r) => {
      acc[r._id.toString()] = { total: r.count, pending: r.pendingCount };
      return acc;
    }, {});

    const eventsWithReports = events.map(event => ({
      ...event.toObject(),
      reportCount: reportMap[event._id.toString()]?.total || 0,
      pendingReportCount: reportMap[event._id.toString()]?.pending || 0
    }));

    res.json({
      events: eventsWithReports,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    console.error('Error fetching moderation queue:', err);
    sendError(res, 500, 'Error fetching moderation queue', err);
  }
});

// ==================== USER MODERATION ====================

// GET /admin/users/management - Get all users with moderation info
router.get('/users/management', isAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 20, status = 'all', role = 'all' } = req.query;

    let query = {};
    if (status !== 'all') query.accountStatus = status;
    if (role !== 'all') query.role = role;

    const users = await User.find(query)
      .select('-password')
      .populate('statusChangedBy', 'name username')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await User.countDocuments(query);

    // Get additional stats for each user
    const usersWithStats = await Promise.all(users.map(async (user) => {
      const [eventCount, warningCount, reportCount] = await Promise.all([
        Event.countDocuments({ organizer: user._id }),
        Warning.countDocuments({ userId: user._id, status: 'active' }),
        Report.countDocuments({ reportedBy: user._id })
      ]);

      return {
        ...user.toObject(),
        stats: {
          eventsCreated: eventCount,
          activeWarnings: warningCount,
          reportsSubmitted: reportCount
        }
      };
    }));

    res.json({
      users: usersWithStats,
      pagination: {
        current: Number(page),
        total: Math.ceil(total / limit),
        count: users.length,
        totalUsers: total
      }
    });
  } catch (err) {
    console.error('Error fetching user management data:', err);
    sendError(res, 500, 'Error fetching users', err);
  }
});

// POST /admin/users/:userId/warn - Issue a warning to a user
router.post('/users/:userId/warn', isAdmin, async (req, res) => {
  try {
    const { userId } = req.params;
    const { reason, description, severity, category, relatedReport } = req.body;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const adminId = req.session.userId;

    // Create warning
    const warning = new Warning({
      userId,
      issuedBy: adminId,
      reason,
      description,
      severity,
      category,
      relatedReport,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
    });

    await warning.save();

    // Update user warning count
    user.warningCount = (user.warningCount || 0) + 1;
    user.lastWarningAt = new Date();
    await user.save();

    // Log admin action
    await logAdminAction(adminId, 'user_warned', 'User', userId, {
      reason,
      severity,
      warningCount: user.warningCount
    }, req);

    res.json({
      message: 'Warning issued successfully',
      warning: {
        id: warning._id,
        severity,
        reason
      }
    });
  } catch (err) {
    console.error('Error issuing warning:', err);
    sendError(res, 500, 'Error issuing warning', err);
  }
});

// PUT /admin/users/:userId/status - Update user account status
router.put('/users/:userId/status', isAdmin, async (req, res) => {
  try {
    const { userId } = req.params;
    const { status, reason, duration, restrictions } = req.body;

    if (!['active', 'suspended', 'banned', 'restricted'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Prevent admins from changing other admin statuses (except themselves)
    if (user.role === 'admin' && req.session.userId !== userId) {
      return res.status(403).json({ message: 'Cannot modify other admin accounts' });
    }

    const adminId = req.session.userId;
    const previousStatus = user.accountStatus;

    // Update user status
    user.accountStatus = status;
    user.statusReason = reason;
    user.statusChangedAt = new Date();
    user.statusChangedBy = adminId;

    // Handle restrictions
    if (status === 'restricted' && restrictions) {
      user.restrictions = { ...user.restrictions, ...restrictions };
      if (duration) {
        user.restrictionsExpireAt = new Date(Date.now() + parseInt(duration) * 24 * 60 * 60 * 1000);
      }
    }

    await user.save();

    // Log admin action
    const logAction = status === 'active' ? 'user_account_restored' :
      status === 'suspended' ? 'user_suspended' :
        status === 'banned' ? 'user_banned' : 'user_restricted';

    await logAdminAction(adminId, logAction, 'User', userId, {
      reason,
      previousStatus,
      newStatus: status,
      duration
    }, req);

    res.json({
      message: `User ${status} successfully`,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        status: user.accountStatus
      }
    });
  } catch (err) {
    console.error('Error updating user status:', err);
    sendError(res, 500, 'Error updating user status', err);
  }
});

// ==================== REPORTS MANAGEMENT ====================

// GET /admin/reports - Get all reports with filtering
router.get('/reports', isAdmin, async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      status = 'all',
      type = 'all',
      priority = 'all'
    } = req.query;

    let query = {};
    if (status !== 'all') query.status = status;
    if (type !== 'all') query.reportType = type;
    if (priority !== 'all') query.priority = priority;

    // Get reports with populated reportedBy field
    const reports = await Report.find(query)
      .populate('reportedBy', 'name username email')
      .populate('resolvedBy', 'name username')
      .sort({ priority: -1, createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .lean();

    // Populate the reportedEntity field based on reportedEntityModel
    const populatedReports = await Promise.all(reports.map(async (report) => {
      if (report.reportedEntityModel === 'User') {
        const user = await User.findById(report.reportedEntity).select('name username email').lean();
        report.reportedEntityData = user;
        report.reportedEntityName = user ? (user.name || user.username || user.email) : 'Unknown User';
      } else if (report.reportedEntityModel === 'Event') {
        const event = await Event.findById(report.reportedEntity).select('title description').lean();
        report.reportedEntityData = event;
        report.reportedEntityName = event ? event.title : 'Unknown Event';
      }

      // Format reporter name
      report.reporterName = report.reportedBy ?
        (report.reportedBy.name || report.reportedBy.username || report.reportedBy.email) : 'Anonymous';

      return report;
    }));

    const total = await Report.countDocuments(query);

    // Simple status stats without aggregation
    const statusStats = {
      pending: await Report.countDocuments({ ...query, status: 'pending' }),
      investigating: await Report.countDocuments({ ...query, status: 'investigating' }),
      resolved: await Report.countDocuments({ ...query, status: 'resolved' }),
      dismissed: await Report.countDocuments({ ...query, status: 'dismissed' })
    };

    res.json({
      reports: populatedReports,
      stats: statusStats,
      pagination: {
        current: Number(page),
        total: Math.ceil(total / limit),
        count: populatedReports.length,
        totalReports: total
      }
    });
  } catch (err) {
    console.error('Error fetching reports:', err);
    sendError(res, 500, 'Error fetching reports', err);
  }
});

// PUT /admin/reports/:reportId/resolve - Resolve a report
router.put('/reports/:reportId/resolve', isAdmin, async (req, res) => {
  try {
    const { reportId } = req.params;
    const { action, adminNotes, resolutionAction } = req.body;

    const report = await Report.findById(reportId)
      .populate('reportedBy', 'name email');

    if (!report) {
      return res.status(404).json({ message: 'Report not found' });
    }

    const adminId = req.session.userId;

    // Update report
    report.status = action; // 'resolved' or 'dismissed'
    report.adminNotes = adminNotes;
    report.resolutionAction = resolutionAction;
    report.resolvedBy = adminId;
    report.resolvedAt = new Date();

    await report.save();

    // Log admin action
    await logAdminAction(adminId, 'report_resolved', 'Report', reportId, {
      action,
      resolutionAction,
      reportType: report.reportType
    }, req);

    res.json({
      message: 'Report resolved successfully',
      report: {
        id: report._id,
        status: report.status,
        resolutionAction: report.resolutionAction
      }
    });
  } catch (err) {
    console.error('Error resolving report:', err);
    sendError(res, 500, 'Error resolving report', err);
  }
});

// ==================== CATEGORY MANAGEMENT ====================

// GET /admin/categories/pending - Get pending category suggestions
router.get('/categories/pending', isAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 20, status = 'pending' } = req.query;

    const query = status === 'all' ? {} : { status };

    const categories = await Category.find(query)
      .populate('suggestedBy', 'name username email')
      .populate('approvedBy', 'name username')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Category.countDocuments(query);

    res.json({
      categories,
      pagination: {
        current: Number(page),
        total: Math.ceil(total / limit),
        count: categories.length,
        totalCategories: total
      }
    });
  } catch (err) {
    console.error('Error fetching categories:', err);
    sendError(res, 500, 'Error fetching categories', err);
  }
});

// PUT /admin/categories/:categoryId/moderate - Approve/Reject category
router.put('/categories/:categoryId/moderate', isAdmin, async (req, res) => {
  try {
    const { categoryId } = req.params;
    const { action, rejectionReason } = req.body;

    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({ message: 'Invalid action' });
    }

    const category = await Category.findById(categoryId);
    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }

    const adminId = req.session.userId;

    if (action === 'approve') {
      category.status = 'approved';
      category.isActive = true;
      category.approvedBy = adminId;
    } else {
      category.status = 'rejected';
      category.rejectionReason = rejectionReason;
    }

    await category.save();

    // Log admin action
    await logAdminAction(adminId, 'category_' + action + 'd', 'Category', categoryId, {
      categoryName: category.name,
      reason: rejectionReason || ''
    }, req);

    res.json({
      message: `Category ${action}d successfully`,
      category: {
        id: category._id,
        name: category.name,
        status: category.status
      }
    });
  } catch (err) {
    console.error('Error moderating category:', err);
    sendError(res, 500, 'Error moderating category', err);
  }
});

// ==================== ADMIN DASHBOARD STATS ====================

// GET /admin/dashboard/stats - Get comprehensive dashboard statistics
router.get('/dashboard/stats', isAdmin, async (req, res) => {
  try {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [
      totalUsers,
      totalEvents,
      suspendedEvents,
      activeReports,
      pendingCategories,
      totalReports,
      recentWarnings,
      allEvents,
      newUsersThisMonth,
      newEventsThisMonth
    ] = await Promise.all([
      User.countDocuments(),
      Event.countDocuments(),
      Event.countDocuments({ status: 'suspended' }),
      Report.countDocuments({ status: { $in: ['pending', 'investigating'] } }),
      Category.countDocuments({ status: 'pending' }),
      Report.countDocuments(),
      Warning.countDocuments({
        createdAt: { $gte: sevenDaysAgo }
      }),
      Event.find({}).select('viewCount clickTracking createdAt status category'),
      User.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),
      Event.countDocuments({ createdAt: { $gte: thirtyDaysAgo } })
    ]);

    // Calculate platform-wide analytics
    const totalViews = allEvents.reduce((sum, e) => sum + (e.viewCount || 0), 0);
    const totalClicks = allEvents.reduce((sum, e) => sum + (e.clickTracking?.registrationClicks || 0), 0);
    const activeEvents = allEvents.filter(e => e.status === 'active').length;

    // Get user stats by role
    const usersByRole = await User.aggregate([
      { $group: { _id: '$role', count: { $sum: 1 } } }
    ]);

    // Get events by status (using new status field)
    const eventsByStatus = await Event.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    // Get reports by priority
    const reportsByPriority = await Report.aggregate([
      { $group: { _id: '$priority', count: { $sum: 1 } } }
    ]);

    // Calculate events over the last 6 months for chart
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const eventsOverTime = [];
    for (let i = 5; i >= 0; i--) {
      const targetMonth = (currentMonth - i + 12) % 12;
      const targetYear = currentYear - (currentMonth - i < 0 ? 1 : 0);
      
      const eventsInMonth = allEvents.filter(event => {
        const eventDate = new Date(event.createdAt);
        return eventDate.getMonth() === targetMonth && eventDate.getFullYear() === targetYear;
      });
      
      eventsOverTime.push({
        month: monthNames[targetMonth],
        events: eventsInMonth.length
      });
    }

    // Calculate events by category
    const categoryData = {};
    allEvents.filter(e => e.status === 'active').forEach(event => {
      const category = event.category || 'Other';
      categoryData[category] = (categoryData[category] || 0) + 1;
    });

    res.json({
      overview: {
        totalUsers,
        totalEvents,
        activeEvents,
        suspendedEvents,
        activeReports,
        pendingCategories,
        totalReports,
        recentWarnings,
        // Platform analytics
        totalViews,
        totalClicks,
        newUsersThisMonth,
        newEventsThisMonth
      },
      breakdown: {
        usersByRole: usersByRole.reduce((acc, curr) => {
          acc[curr._id] = curr.count;
          return acc;
        }, {}),
        eventsByStatus: eventsByStatus.reduce((acc, curr) => {
          acc[curr._id] = curr.count;
          return acc;
        }, {}),
        reportsByPriority: reportsByPriority.reduce((acc, curr) => {
          acc[curr._id] = curr.count;
          return acc;
        }, {})
      },
      charts: {
        eventsOverTime,
        eventsByCategory: Object.entries(categoryData).map(([category, count]) => ({
          category,
          count
        }))
      }
    });
  } catch (err) {
    console.error('Error fetching dashboard stats:', err);
    sendError(res, 500, 'Error fetching dashboard stats', err);
  }
});

// ==================== ACCOUNTABILITY LOG ====================

// GET /admin/logs - Get admin action logs
router.get('/logs', isAdmin, async (req, res) => {
  try {
    const {
      page = 1,
      limit = 50,
      adminId = 'all',
      action = 'all',
      severity = 'all',
      days = 30
    } = req.query;

    let query = {};
    if (adminId !== 'all') query.adminId = adminId;
    if (action !== 'all') query.action = action;
    if (severity !== 'all') query.severity = severity;

    // Filter by date range
    const dateFilter = new Date(Date.now() - parseInt(days) * 24 * 60 * 60 * 1000);
    query.createdAt = { $gte: dateFilter };

    const logs = await AdminLog.find(query)
      .populate('adminId', 'name username email')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await AdminLog.countDocuments(query);

    res.json({
      logs,
      pagination: {
        current: Number(page),
        total: Math.ceil(total / limit),
        count: logs.length,
        totalLogs: total
      }
    });
  } catch (err) {
    console.error('Error fetching admin logs:', err);
    sendError(res, 500, 'Error fetching admin logs', err);
  }
});

// ==================== RECENT ACTIVITY ====================

// GET /admin/dashboard/recent-activity - Get recent admin activities
router.get('/dashboard/recent-activity', isAdmin, async (req, res) => {
  try {
    const { limit = 10 } = req.query;

    // Get recent admin logs
    const recentLogs = await AdminLog.find()
      .populate('adminId', 'name username')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));

    // Format activities for display
    const activities = recentLogs.map(log => {
      const admin = log.adminId ? (log.adminId.name || log.adminId.username) : 'Unknown Admin';
      const timeAgo = getTimeAgo(log.createdAt);

      let message, icon, color;

      switch (log.action) {
        case 'event_approved':
          message = `${admin} approved event "${log.details.eventTitle || 'Unknown Event'}"}`;
          icon = 'check-circle';
          color = 'green';
          break;
        case 'event_rejected':
          message = `${admin} rejected event "${log.details.eventTitle || 'Unknown Event'}"}`;
          icon = 'times-circle';
          color = 'red';
          break;
        case 'user_warned':
          message = `${admin} warned user "${log.details.username || 'Unknown User'}"}`;
          icon = 'exclamation-triangle';
          color = 'yellow';
          break;
        case 'user_suspended':
          message = `${admin} suspended user "${log.details.username || 'Unknown User'}"}`;
          icon = 'pause-circle';
          color = 'orange';
          break;
        case 'user_banned':
          message = `${admin} banned user "${log.details.username || 'Unknown User'}"}`;
          icon = 'ban';
          color = 'red';
          break;
        case 'report_resolved':
          message = `${admin} resolved a report`;
          icon = 'flag';
          color = 'blue';
          break;
        case 'category_approved':
          message = `${admin} approved category "${log.details.categoryName || 'Unknown Category'}"}`;
          icon = 'tags';
          color = 'purple';
          break;
        default:
          message = `${admin} performed ${log.action.replace('_', ' ')}`;
          icon = 'info-circle';
          color = 'gray';
      }

      return {
        type: log.action,
        message,
        time: timeAgo,
        icon,
        color
      };
    });

    res.json(activities);
  } catch (err) {
    console.error('Error fetching recent activity:', err);
    sendError(res, 500, 'Error fetching recent activity', err);
  }
});

// Helper function to calculate time ago
function getTimeAgo(date) {
  const now = new Date();
  const diff = now - new Date(date);
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
  if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  if (days < 7) return `${days} day${days > 1 ? 's' : ''} ago`;
  return new Date(date).toLocaleDateString();
}

// ==================== EVENT DELETION QUEUE ====================

// GET /admin/events/deletion-queue - Get events with deletion requests
router.get('/events/deletion-queue', isAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 20, status = 'deletion_requested' } = req.query;

    const query = status === 'all' ?
      { deletionStatus: { $in: ['deletion_requested', 'deletion_approved', 'deletion_rejected'] } } :
      { deletionStatus: status };

    const events = await Event.find(query)
      .populate('organizer', 'name username email')
      .populate('deletionRequestedBy', 'name username email')
      .sort({ deletionRequestedAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const totalEvents = await Event.countDocuments(query);

    res.json({
      events,
      totalPages: Math.ceil(totalEvents / limit),
      currentPage: page,
      totalEvents
    });
  } catch (err) {
    console.error('Error fetching deletion queue:', err);
    sendError(res, 500, 'Error fetching deletion queue', err);
  }
});

// PUT /admin/events/:eventId/deletion - Handle event deletion requests
router.put('/events/:eventId/deletion', isAdmin, async (req, res) => {
  try {
    const { eventId } = req.params;
    const { action, reason } = req.body; // action: 'approve_deletion', 'reject_deletion'

    if (!['approve_deletion', 'reject_deletion'].includes(action)) {
      return res.status(400).json({ message: 'Invalid action' });
    }

    const event = await Event.findById(eventId).populate('organizer', 'name email');
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    if (event.deletionStatus !== 'deletion_requested') {
      return res.status(400).json({ message: 'Event is not pending deletion review' });
    }

    const adminId = req.session.userId;
    let logAction, newStatus;

    if (action === 'approve_deletion') {
      // Actually delete the event
      await Event.findByIdAndDelete(eventId);

      logAction = 'event_deletion_approved';

      // Log admin action
      await logAdminAction(adminId, logAction, 'Event', eventId, {
        reason: reason || 'Deletion approved',
        eventTitle: event.title,
        organizerEmail: event.organizer.email
      }, req);

      res.json({
        message: 'Event deletion approved and event removed',
        deleted: true
      });
    } else {
      // Reject deletion request
      newStatus = 'active';
      event.deletionStatus = newStatus;
      event.deletionRemarks = reason || 'Deletion rejected by admin';
      event.deletionReviewedBy = adminId;
      event.deletionReviewedAt = new Date();

      await event.save();

      logAction = 'event_deletion_rejected';

      // Log admin action
      await logAdminAction(adminId, logAction, 'Event', eventId, {
        reason: reason || 'Deletion rejected',
        eventTitle: event.title,
        organizerEmail: event.organizer.email
      }, req);

      res.json({
        message: 'Event deletion rejected successfully',
        event: {
          id: event._id,
          title: event.title,
          deletionStatus: event.deletionStatus
        }
      });
    }
  } catch (err) {
    console.error('Error handling deletion request:', err);
    sendError(res, 500, 'Error handling deletion request', err);
  }
});

// ==================== BAN APPEALS MANAGEMENT ====================

// GET /admin/banned-warned - Get banned, warned, and suspended users with appeals
router.get('/banned-warned', isAdmin, async (req, res) => {
  try {
    const {
      status = 'banned',
      days = 'all',
      page = 1,
      limit = 20
    } = req.query;

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    let query = {};
    let dateFilter = {};

    if (status === 'appeals') {
      query.appealText = { $exists: true, $ne: null };
      query.accountStatus = 'banned';
    } else if (status !== 'all') {
      query.accountStatus = status;
    } else {
      query.accountStatus = { $in: ['banned', 'suspended', 'warned'] };
    }

    // Apply date filter
    if (days !== 'all') {
      const daysAgo = new Date();
      daysAgo.setDate(daysAgo.getDate() - parseInt(days));

      if (status === 'appeals') {
        dateFilter.appealSubmittedAt = { $gte: daysAgo };
      } else {
        dateFilter.statusChangedAt = { $gte: daysAgo };
      }
      query = { ...query, ...dateFilter };
    }

    const users = await User.find(query)
      .select('username email accountStatus banReason appealText appealSubmittedAt statusChangedAt createdAt warnings')
      .sort({ statusChangedAt: -1, appealSubmittedAt: -1 })
      .skip(skip)
      .limit(limitNum);

    const total = await User.countDocuments(query);

    // Get warning counts for each user
    const usersWithWarnings = await Promise.all(users.map(async (user) => {
      const warningCount = await Warning.countDocuments({ userId: user._id });
      return {
        ...user.toObject(),
        warningCount
      };
    }));

    res.json({
      success: true,
      users: usersWithWarnings,
      pagination: {
        current: pageNum,
        total: Math.ceil(total / limitNum),
        count: users.length,
        totalUsers: total
      }
    });

  } catch (err) {
    console.error('Error fetching banned/warned users:', err);
    sendError(res, 500, 'Error fetching banned/warned users', err);
  }
});

// PUT /admin/handle-appeal/:userId - Handle ban appeal (approve/reject)
router.put('/handle-appeal/:userId', isAdmin, async (req, res) => {
  try {
    const { userId } = req.params;
    const { action, adminResponse } = req.body; // action: 'approve' or 'reject'
    const adminId = req.session.userId;

    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({ message: 'Invalid action. Must be approve or reject.' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (!user.appealText) {
      return res.status(400).json({ message: 'No appeal found for this user' });
    }

    if (action === 'approve') {
      // Restore user account
      user.accountStatus = 'active';
      user.banReason = null;
      user.appealText = null;
      user.appealSubmittedAt = null;
      user.statusChangedAt = new Date();

      await user.save();

      // Log admin action
      await logAdminAction(adminId, 'appeal_approved', 'User', userId, {
        username: user.username,
        adminResponse,
        originalBanReason: user.banReason
      }, req);

      res.json({ message: 'Ban appeal approved. User account restored.', user: { id: user._id, username: user.username, accountStatus: user.accountStatus } });

    } else {
      // Reject appeal
      user.appealText = null;
      user.appealSubmittedAt = null;

      await user.save();

      // Log admin action
      await logAdminAction(adminId, 'appeal_rejected', 'User', userId, {
        username: user.username,
        adminResponse,
        banReason: user.banReason
      }, req);

      res.json({ message: 'Ban appeal rejected.', user: { id: user._id, username: user.username, accountStatus: user.accountStatus } });
    }

  } catch (err) {
    console.error('Error handling appeal:', err);
    sendError(res, 500, 'Error handling appeal', err);
  }
});

// PUT /admin/unban-user/:userId - Directly unban a user (without appeal)
router.put('/unban-user/:userId', isAdmin, async (req, res) => {
  try {
    const { userId } = req.params;
    const { reason } = req.body;
    const adminId = req.session.userId;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.accountStatus !== 'banned') {
      return res.status(400).json({ message: 'User is not banned' });
    }

    const oldBanReason = user.banReason;

    user.accountStatus = 'active';
    user.banReason = null;
    user.appealText = null;
    user.appealSubmittedAt = null;
    user.statusChangedAt = new Date();

    await user.save();

    // Log admin action
    await logAdminAction(adminId, 'user_unbanned', 'User', userId, {
      username: user.username,
      reason: reason || 'Admin decision',
      originalBanReason: oldBanReason
    }, req);

    res.json({ message: 'User unbanned successfully', user: { id: user._id, username: user.username, accountStatus: user.accountStatus } });

  } catch (err) {
    console.error('Error unbanning user:', err);
    sendError(res, 500, 'Error unbanning user', err);
  }
});

// ==================== USER WARNING HISTORY ====================

// GET /admin/users/:userId/warnings - Get user warning history
router.get('/users/:userId/warnings', isAdmin, async (req, res) => {
  try {
    const { userId } = req.params;

    const warnings = await Warning.find({ userId })
      .sort({ createdAt: -1 })
      .populate('issuedBy', 'username');

    res.json({
      success: true,
      warnings
    });

  } catch (err) {
    console.error('Error fetching user warnings:', err);
    sendError(res, 500, 'Error fetching user warnings', err);
  }
});

// ==================== ADMIN USERS LIST ====================

// GET /admin/admins-list - Get list of admin users for filtering
router.get('/admins-list', isAdmin, async (req, res) => {
  try {
    const admins = await User.find({ role: 'admin' }).select('name username email').lean();
    res.json(admins);
  } catch (error) {
    console.error('Error fetching admin list:', error);
    sendError(res, 500, 'Error fetching admin list', error);
  }
});

// ==================== NOTIFICATION SYSTEM ====================

// GET /admin/notifications - Get all notifications sent by admins
router.get('/notifications', isAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    
    const notifications = await Notification.find()
      .populate('sender', 'name email')
      .populate('targetUsers', 'name email role')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .lean();

    const total = await Notification.countDocuments();

    res.json({
      notifications,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / limit),
        total
      }
    });
  } catch (err) {
    console.error('Error fetching notifications:', err);
    sendError(res, 500, 'Error fetching notifications', err);
  }
});

// POST /admin/notifications - Create and send a new notification
router.post('/notifications', isAdmin, async (req, res) => {
  try {
    const { title, message, targetType, targetUsers, priority, sendEmail: shouldSendEmail } = req.body;
    const adminId = req.session.userId;

    // Validation
    if (!title || !message || !targetType) {
      return res.status(400).json({ message: 'Title, message, and target type are required' });
    }

    if (targetType === 'specific' && (!targetUsers || targetUsers.length === 0)) {
      return res.status(400).json({ message: 'Please select at least one recipient for specific targeting' });
    }

    // Create notification
    const notification = new Notification({
      sender: adminId,
      title,
      message,
      targetType,
      targetUsers: targetType === 'specific' ? targetUsers : [],
      priority: priority || 'info',
      sendEmail: shouldSendEmail || false
    });

    await notification.save();

    // Send emails if requested
    if (shouldSendEmail) {
      let recipients = [];
      
      if (targetType === 'all') {
        recipients = await User.find({ role: { $in: ['user', 'organizer'] } }).select('email name').lean();
      } else if (targetType === 'all_users') {
        recipients = await User.find({ role: 'user' }).select('email name').lean();
      } else if (targetType === 'all_organizers') {
        recipients = await User.find({ role: 'organizer' }).select('email name').lean();
      } else if (targetType === 'specific') {
        recipients = await User.find({ _id: { $in: targetUsers } }).select('email name').lean();
      }

      // Send emails asynchronously (don't block response)
      const emailPromises = recipients.map(recipient => 
        sendNotificationEmail(recipient.email, recipient.name, title, message, priority)
      );
      
      Promise.all(emailPromises).then(() => {
        Notification.findByIdAndUpdate(notification._id, { emailSent: true }).exec();
      }).catch(err => {
        console.error('Error sending notification emails:', err);
      });
    }

    // Log admin action
    await AdminLog.create({
      admin: adminId,
      action: 'send_notification',
      targetType: 'Notification',
      targetId: notification._id,
      details: `Sent notification "${title}" to ${targetType}${targetType === 'specific' ? ` (${targetUsers.length} users)` : ''}`
    });

    res.status(201).json({ 
      message: 'Notification sent successfully', 
      notification,
      recipientCount: targetType === 'specific' ? targetUsers.length : 'all matching users'
    });
  } catch (err) {
    console.error('Error creating notification:', err);
    sendError(res, 500, 'Error sending notification', err);
  }
});

// GET /admin/notifications/:id - Get single notification details
router.get('/notifications/:id', isAdmin, async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id)
      .populate('sender', 'name email')
      .populate('targetUsers', 'name email role')
      .populate('readBy.user', 'name email')
      .lean();

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    res.json(notification);
  } catch (err) {
    console.error('Error fetching notification:', err);
    sendError(res, 500, 'Error fetching notification', err);
  }
});

// DELETE /admin/notifications/:id - Delete a notification
router.delete('/notifications/:id', isAdmin, async (req, res) => {
  try {
    const notification = await Notification.findByIdAndDelete(req.params.id);
    
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    res.json({ message: 'Notification deleted successfully' });
  } catch (err) {
    console.error('Error deleting notification:', err);
    sendError(res, 500, 'Error deleting notification', err);
  }
});

// GET /admin/users-for-notification - Get users/organizers for targeting
router.get('/users-for-notification', isAdmin, async (req, res) => {
  try {
    const { search, role } = req.query;
    
    let query = { role: { $in: ['user', 'organizer'] } };
    
    if (role && role !== 'all') {
      query.role = role;
    }
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { username: { $regex: search, $options: 'i' } }
      ];
    }

    const users = await User.find(query)
      .select('name email username role profilePicture')
      .sort({ name: 1 })
      .limit(100)
      .lean();

    res.json(users);
  } catch (err) {
    console.error('Error fetching users for notification:', err);
    sendError(res, 500, 'Error fetching users', err);
  }
});

// Helper function to send notification email
async function sendNotificationEmail(email, name, title, message, priority) {
  const priorityColors = {
    info: '#3b82f6',
    success: '#16a34a',
    warning: '#f59e0b',
    urgent: '#dc2626'
  };

  const priorityLabels = {
    info: 'Information',
    success: 'Good News',
    warning: 'Important Notice',
    urgent: 'Urgent'
  };

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: linear-gradient(135deg, #dc2626 0%, #991b1b 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
        <h1 style="color: white; margin: 0; font-size: 28px;">Event Koi?!</h1>
        <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0;">Platform Notification</p>
      </div>
      
      <div style="background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none;">
        <div style="background: ${priorityColors[priority]}20; border-left: 4px solid ${priorityColors[priority]}; padding: 10px 15px; margin-bottom: 20px;">
          <span style="color: ${priorityColors[priority]}; font-weight: 600;">${priorityLabels[priority]}</span>
        </div>
        
        <p style="font-size: 16px;">Dear ${name},</p>
        
        <h2 style="color: #1f2937; margin: 20px 0 10px 0;">${title}</h2>
        
        <div style="background: #f9fafb; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <p style="margin: 0; white-space: pre-wrap;">${message}</p>
        </div>
        
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
        
        <p style="color: #6b7280; font-size: 14px;">
          Best regards,<br>
          <strong>The Event Koi?! Team</strong>
        </p>
      </div>
      
      <div style="background: #f3f4f6; padding: 20px; text-align: center; border-radius: 0 0 10px 10px; border: 1px solid #e5e7eb; border-top: none;">
        <p style="margin: 0; color: #6b7280; font-size: 12px;">
          This notification was sent from Event Koi?! platform.<br>
          Please do not reply directly to this email.
        </p>
      </div>
    </body>
    </html>
  `;

  return sendEmail(email, `[Event Koi?!] ${title}`, html, `${title}\n\n${message}`);
}

module.exports = router;
