/**
 * Authentication Middleware
 * Reusable middleware functions for route protection
 */

/**
 * Check if user is authenticated
 */
const isAuthenticated = (req, res, next) => {
  if (req.session && req.session.userId) {
    return next();
  }
  res.status(401).json({ 
    success: false, 
    message: 'Unauthorized: Please log in.' 
  });
};

/**
 * Check if user is an organizer
 */
const isOrganizer = (req, res, next) => {
  if (req.session && req.session.userId && req.session.userRole === 'organizer') {
    return next();
  }
  res.status(403).json({ 
    success: false, 
    message: 'Forbidden: Organizer access required.' 
  });
};

/**
 * Check if user is an admin
 */
const isAdmin = (req, res, next) => {
  if (req.session && req.session.userId && req.session.userRole === 'admin') {
    return next();
  }
  res.status(403).json({ 
    success: false, 
    message: 'Forbidden: Admin access required.' 
  });
};

/**
 * Check if user is the owner of a resource or an admin
 * @param {Function} getOwnerId - Function that extracts owner ID from request (req) => ownerId
 */
const isOwnerOrAdmin = (getOwnerId) => {
  return async (req, res, next) => {
    if (!req.session || !req.session.userId) {
      return res.status(401).json({ 
        success: false, 
        message: 'Unauthorized: Please log in.' 
      });
    }

    // Admins can access anything
    if (req.session.userRole === 'admin') {
      return next();
    }

    try {
      const ownerId = await getOwnerId(req);
      if (ownerId && ownerId.toString() === req.session.userId.toString()) {
        return next();
      }
      
      res.status(403).json({ 
        success: false, 
        message: 'Forbidden: You do not have permission to access this resource.' 
      });
    } catch (error) {
      res.status(500).json({ 
        success: false, 
        message: 'Error checking permissions.' 
      });
    }
  };
};

/**
 * Optional authentication - attaches user info if logged in, but doesn't require it
 */
const optionalAuth = (req, res, next) => {
  // Just continue - session info will be available if user is logged in
  next();
};

module.exports = {
  isAuthenticated,
  isOrganizer,
  isAdmin,
  isOwnerOrAdmin,
  optionalAuth
};
