const { body, param, query, validationResult } = require('express-validator');

/**
 * Middleware to check validation results
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map(err => ({
        field: err.path,
        message: err.msg
      }))
    });
  }
  next();
};

/**
 * Sanitize string to prevent NoSQL injection in query params
 */
const sanitizeQuery = (value) => {
  if (typeof value === 'string' && value.startsWith('$')) {
    return '';
  }
  return value;
};

// ===========================================
// Auth Validators
// ===========================================

const validateRegister = [
  body('name')
    .trim()
    .notEmpty().withMessage('Name is required')
    .isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters'),
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Invalid email format')
    .normalizeEmail(),
  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('role')
    .optional()
    .isIn(['user', 'organizer']).withMessage('Invalid role'),
  validate
];

const validateLogin = [
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Invalid email format')
    .normalizeEmail(),
  body('password')
    .notEmpty().withMessage('Password is required'),
  validate
];

// ===========================================
// Event Validators
// ===========================================

const validateCreateEvent = [
  body('title')
    .trim()
    .notEmpty().withMessage('Event title is required')
    .isLength({ min: 3, max: 200 }).withMessage('Title must be between 3 and 200 characters'),
  body('description')
    .trim()
    .notEmpty().withMessage('Description is required')
    .isLength({ min: 10, max: 10000 }).withMessage('Description must be between 10 and 10000 characters'),
  body('category')
    .trim()
    .notEmpty().withMessage('Category is required'),
  body('date')
    .notEmpty().withMessage('Event date is required')
    .isISO8601().withMessage('Invalid date format'),
  body('time')
    .optional()
    .trim(),
  body('location')
    .optional()
    .isObject().withMessage('Location must be an object'),
  body('externalRegistrationUrl')
    .optional()
    .trim()
    .isURL().withMessage('Invalid registration URL'),
  validate
];

const validateUpdateEvent = [
  param('id')
    .isMongoId().withMessage('Invalid event ID'),
  body('title')
    .optional()
    .trim()
    .isLength({ min: 3, max: 200 }).withMessage('Title must be between 3 and 200 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ min: 10, max: 10000 }).withMessage('Description must be between 10 and 10000 characters'),
  body('date')
    .optional()
    .isISO8601().withMessage('Invalid date format'),
  body('externalRegistrationUrl')
    .optional()
    .trim()
    .isURL().withMessage('Invalid registration URL'),
  validate
];

const validateEventId = [
  param('id')
    .isMongoId().withMessage('Invalid event ID'),
  validate
];

// ===========================================
// Report Validators
// ===========================================

const validateReport = [
  body('reason')
    .trim()
    .notEmpty().withMessage('Reason is required')
    .isIn(['spam', 'inappropriate', 'misleading', 'duplicate', 'other'])
    .withMessage('Invalid report reason'),
  body('details')
    .optional()
    .trim()
    .isLength({ max: 1000 }).withMessage('Details must not exceed 1000 characters'),
  validate
];

// ===========================================
// Query Validators
// ===========================================

const validatePagination = [
  query('page')
    .optional()
    .customSanitizer(sanitizeQuery)
    .isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .customSanitizer(sanitizeQuery)
    .isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  validate
];

const validateEventFilters = [
  query('category')
    .optional()
    .customSanitizer(sanitizeQuery)
    .trim(),
  query('search')
    .optional()
    .customSanitizer(sanitizeQuery)
    .trim()
    .isLength({ max: 200 }).withMessage('Search query too long'),
  query('startDate')
    .optional()
    .customSanitizer(sanitizeQuery)
    .isISO8601().withMessage('Invalid start date'),
  query('endDate')
    .optional()
    .customSanitizer(sanitizeQuery)
    .isISO8601().withMessage('Invalid end date'),
  ...validatePagination
];

// ===========================================
// User Validators
// ===========================================

const validateUpdateProfile = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters'),
  body('bio')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('Bio must not exceed 500 characters'),
  body('phone')
    .optional()
    .trim()
    .matches(/^[\d\s\-+()]*$/).withMessage('Invalid phone number format'),
  validate
];

const validateUserId = [
  param('id')
    .isMongoId().withMessage('Invalid user ID'),
  validate
];

module.exports = {
  validate,
  validateRegister,
  validateLogin,
  validateCreateEvent,
  validateUpdateEvent,
  validateEventId,
  validateReport,
  validatePagination,
  validateEventFilters,
  validateUpdateProfile,
  validateUserId
};
