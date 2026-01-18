const rateLimit = require('express-rate-limit');

/**
 * General API rate limiter
 * 100 requests per 15 minutes
 */
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { 
    success: false, 
    error: 'Too many requests, please try again later.' 
  },
  standardHeaders: true,
  legacyHeaders: false
});

/**
 * Auth routes rate limiter (stricter)
 * 50 requests per 15 minutes (increased for development)
 * TODO: Reduce to 10 for production
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  message: { 
    success: false, 
    error: 'Too many authentication attempts, please try again later.' 
  },
  standardHeaders: true,
  legacyHeaders: false
});

/**
 * Event creation rate limiter
 * 5 events per 24 hours per user
 */
const eventCreationLimiter = rateLimit({
  windowMs: 24 * 60 * 60 * 1000,
  max: 5,
  message: { 
    success: false, 
    error: 'Daily event creation limit reached. Please try again tomorrow.' 
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => !req.session?.userId,
  keyGenerator: (req) => req.session?.userId?.toString() || 'anonymous'
});

/**
 * Report submission rate limiter
 * 10 reports per hour per user
 */
const reportLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  message: { 
    success: false, 
    error: 'Too many reports submitted. Please try again later.' 
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => !req.session?.userId,
  keyGenerator: (req) => req.session?.userId?.toString() || 'anonymous'
});

module.exports = {
  generalLimiter,
  authLimiter,
  eventCreationLimiter,
  reportLimiter
};
