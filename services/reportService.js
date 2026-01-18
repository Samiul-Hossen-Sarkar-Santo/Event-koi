/**
 * Report Service
 * Handles event/user reporting functionality
 */

const Report = require('../models/Report');
const Event = require('../models/Event');
const { PAGINATION, REPORT_STATUS } = require('../utils/constants');

/**
 * Create a new report
 * @param {Object} reportData - Report data
 * @param {string} reporterId - User ID of reporter
 * @returns {Promise<Object>} Created report
 */
const createReport = async (reportData, reporterId) => {
  const { eventId, reason, details } = reportData;

  // Check if event exists
  const event = await Event.findById(eventId);
  if (!event) {
    throw new Error('Event not found');
  }

  // Check if user already reported this event
  const existingReport = await Report.findOne({
    reportedBy: reporterId,
    reportedEntity: eventId,
    status: { $in: [REPORT_STATUS.PENDING, REPORT_STATUS.REVIEWED] }
  });

  if (existingReport) {
    throw new Error('You have already reported this event');
  }

  const report = new Report({
    reportType: 'event',
    reportedBy: reporterId,
    reportedEntity: eventId,
    reportedEntityModel: 'Event',
    reason,
    description: details || '',
    status: REPORT_STATUS.PENDING
  });

  await report.save();
  
  return report;
};

/**
 * Get reports with filters (admin)
 * @param {Object} filters - Filter options
 * @param {number} page - Page number
 * @param {number} limit - Items per page
 * @returns {Promise<{reports: Array, total: number}>}
 */
const getReports = async (filters = {}, page = PAGINATION.DEFAULT_PAGE, limit = PAGINATION.DEFAULT_LIMIT) => {
  const query = {};

  if (filters.status) {
    query.status = filters.status;
  }

  if (filters.reportType) {
    query.reportType = filters.reportType;
  }

  const skip = (page - 1) * limit;

  const [reports, total] = await Promise.all([
    Report.find(query)
      .populate('reportedBy', 'username name email')
      .populate('reportedEntity')
      .populate('resolvedBy', 'username name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Report.countDocuments(query)
  ]);

  return { reports, total };
};

/**
 * Get a single report by ID
 * @param {string} reportId - Report ID
 * @returns {Promise<Object>} Report with populated data
 */
const getReportById = async (reportId) => {
  const report = await Report.findById(reportId)
    .populate('reportedBy', 'username name email')
    .populate('reportedEntity')
    .populate('resolvedBy', 'username name')
    .lean();

  if (!report) {
    throw new Error('Report not found');
  }

  return report;
};

/**
 * Resolve a report (admin)
 * @param {string} reportId - Report ID
 * @param {Object} resolution - Resolution data
 * @param {string} adminId - Admin user ID
 * @returns {Promise<Object>} Updated report
 */
const resolveReport = async (reportId, resolution, adminId) => {
  const { status, adminNotes, action } = resolution;

  const report = await Report.findById(reportId);
  if (!report) {
    throw new Error('Report not found');
  }

  report.status = status;
  report.adminNotes = adminNotes || '';
  report.resolvedBy = adminId;
  report.resolvedAt = new Date();
  report.resolution = action || 'reviewed';

  await report.save();

  // If action is to remove event, update event status
  if (action === 'remove_event' && report.reportedEntityModel === 'Event') {
    await Event.findByIdAndUpdate(report.reportedEntity, {
      status: 'removed'
    });
  }

  return report;
};

/**
 * Get reports for a specific event
 * @param {string} eventId - Event ID
 * @returns {Promise<Array>} Reports for the event
 */
const getReportsByEvent = async (eventId) => {
  const reports = await Report.find({
    reportedEntity: eventId,
    reportedEntityModel: 'Event'
  })
    .populate('reportedBy', 'username name')
    .sort({ createdAt: -1 })
    .lean();

  return reports;
};

/**
 * Get pending reports count
 * @returns {Promise<number>} Count of pending reports
 */
const getPendingReportsCount = async () => {
  return Report.countDocuments({ status: REPORT_STATUS.PENDING });
};

module.exports = {
  createReport,
  getReports,
  getReportById,
  resolveReport,
  getReportsByEvent,
  getPendingReportsCount
};
