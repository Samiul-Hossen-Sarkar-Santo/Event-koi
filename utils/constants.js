/**
 * Application Constants
 */

const USER_ROLES = {
  USER: 'user',
  ORGANIZER: 'organizer',
  ADMIN: 'admin'
};

const EVENT_STATUS = {
  ACTIVE: 'active',
  REMOVED: 'removed'
};

const REPORT_STATUS = {
  PENDING: 'pending',
  REVIEWED: 'reviewed',
  RESOLVED: 'resolved',
  DISMISSED: 'dismissed'
};

const REPORT_REASONS = {
  SPAM: 'spam',
  INAPPROPRIATE: 'inappropriate',
  MISLEADING: 'misleading',
  DUPLICATE: 'duplicate',
  OTHER: 'other'
};

const ACCOUNT_STATUS = {
  ACTIVE: 'active',
  SUSPENDED: 'suspended',
  BANNED: 'banned'
};

const TRACKING_TYPES = {
  VIEW: 'view',
  CLICK: 'click',
  SHARE: 'share'
};

// Pagination defaults
const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100
};

module.exports = {
  USER_ROLES,
  EVENT_STATUS,
  REPORT_STATUS,
  REPORT_REASONS,
  ACCOUNT_STATUS,
  TRACKING_TYPES,
  PAGINATION
};
