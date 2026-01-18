const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');

// Validation middleware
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

// Signup validation rules
const signupValidation = [
  body('username')
    .trim()
    .notEmpty().withMessage('Username is required')
    .isLength({ min: 3, max: 30 }).withMessage('Username must be 3-30 characters')
    .matches(/^[a-zA-Z0-9_]+$/).withMessage('Username can only contain letters, numbers, and underscores'),
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Invalid email format')
    .normalizeEmail(),
  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/).withMessage('Password must contain uppercase, lowercase, and number'),
  body('role')
    .optional()
    .isIn(['user', 'organizer']).withMessage('Invalid role'),
  validate
];

// Login validation rules
const loginValidation = [
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Invalid email format')
    .normalizeEmail(),
  body('password')
    .notEmpty().withMessage('Password is required'),
  validate
];

// Simple middleware to check if user is authenticated
function isAuthenticated(req, res, next) {
  if (req.session && req.session.userId) {
    return next();
  }
  res.status(401).json({ message: 'Unauthorized. Please log in.' });
}

// POST /signup - User Registration
router.post('/signup', signupValidation, async (req, res) => {
  const {
    username,
    email,
    password,
    role
  } = req.body;

  try {
    // Check if user already exists
    let user = await User.findOne({
      email
    });
    if (user) {
      return res.status(400).json({
        msg: 'User already exists'
      });
    }

    // Hash password
    const salt = await bcrypt.genSalt(12); // Increased from 10 to 12 for better security
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create new user
    user = new User({
      username,
      email,
      password: hashedPassword,
      role: role || 'user', // Default to 'user' if role is not provided
    });

    await user.save();

    req.session.userId = user.id;
    req.session.userRole = user.role;
    req.session.userName = user.name;
    req.session.username = user.username;
    req.session.userEmail = user.email;


    res.status(201).json({
      msg: 'User registered successfully'
    });

  } catch (err) {
    console.error('Signup error:', err.message);
    res.status(500).json({ message: 'Server Error' });
  }
});

// POST /login - User Login
router.post('/login', loginValidation, async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check if user exists
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({
        message: 'Invalid credentials'
      });
    }

    // Compare passwords
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({
        message: 'Invalid credentials'
      });
    }

    // Check account status
    if (user.accountStatus === 'banned') {
      return res.status(403).json({
        message: 'Your account has been banned.',
        reason: user.statusReason || 'Violation of platform policies',
        bannedAt: user.statusChangedAt,
        canAppeal: true,
        accountStatus: 'banned'
      });
    }

    if (user.accountStatus === 'suspended') {
      return res.status(403).json({
        message: 'Your account has been suspended.',
        reason: user.statusReason || 'Temporary suspension for policy violation',
        suspendedAt: user.statusChangedAt,
        accountStatus: 'suspended'
      });
    }

    // Regenerate session to prevent session fixation attacks
    const regenerateSession = () => {
      return new Promise((resolve, reject) => {
        req.session.regenerate((err) => {
          if (err) reject(err);
          else resolve();
        });
      });
    };

    await regenerateSession();

    req.session.userId = user._id;
    req.session.userRole = user.role;
    req.session.userName = user.name;
    req.session.username = user.username;
    req.session.userEmail = user.email;

    // Set admin flag for admin users
    if (user.role === 'admin') {
      req.session.isAdmin = true;
      req.session.adminLoginTime = new Date();
    }

    // Update last login
    user.lastLogin = new Date();
    user.loginCount = (user.loginCount || 0) + 1;
    await user.save();

    // Save the session explicitly after regeneration
    await new Promise((resolve, reject) => {
      req.session.save((err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    res.json({
      message: 'User logged in successfully',
      role: user.role,
      userId: user._id,
      username: user.username
    });

  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ 
      message: 'Server Error'
    });
  }
});

// GET /check-session - Check if user has a valid session
router.get('/check-session', (req, res) => {
  if (req.session && req.session.userId) {
    res.json({
      userId: req.session.userId,
      role: req.session.userRole,
      username: req.session.username,
      name: req.session.userName,
      email: req.session.userEmail,
      authenticated: true
    });
  } else {
    res.status(401).json({
      authenticated: false,
      message: 'No valid session found'
    });
  }
});

// POST /logout - User Logout
router.post('/logout', (req, res) => {
  req.session.destroy(err => {
    if (err) {
      return res.status(500).json({ message: 'Failed to logout' });
    }
    res.clearCookie('connect.sid'); // Clear the session cookie
    res.json({ message: 'Logged out successfully' });
  });
});

// POST /admin-register - Admin Registration (invitation-only)
router.post('/admin-register', async (req, res) => {
  try {
    const { username, email, password, name, adminInviteCode } = req.body;

    // Check if admin invite code is configured
    if (!process.env.ADMIN_INVITE_CODE) {
      console.error('ADMIN_INVITE_CODE environment variable is not set');
      return res.status(500).json({ message: 'Admin registration is not configured. Contact system administrator.' });
    }

    // Check if the admin invite code is valid
    if (adminInviteCode !== process.env.ADMIN_INVITE_CODE) {
      return res.status(403).json({ 
        message: 'Invalid admin invitation code. Admin registration is by invitation only.' 
      });
    }

    // Check if email already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'Admin with this email already exists' });
    }

    // Hash the password (using 12 rounds for stronger security)
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create new admin user
    const newAdmin = new User({
      username,
      email,
      password: hashedPassword,
      name,
      role: 'admin' // Force admin role
    });

    await newAdmin.save();

    // Don't create session automatically for admin registration
    res.status(201).json({ 
      message: 'Admin account created successfully. Please login through the admin portal.',
      adminId: newAdmin._id 
    });

  } catch (err) {
    console.error('Admin registration error:', err);
    res.status(500).json({ message: 'Server Error' });
  }
});

// POST /admin-login - Secure Admin Login
router.post('/admin-login', async (req, res) => {
  try {
    const { email, password, adminSecurityCode } = req.body;

    // Check if admin security code is configured
    if (!process.env.ADMIN_SECURITY_CODE) {
      console.error('ADMIN_SECURITY_CODE environment variable is not set');
      return res.status(500).json({ message: 'Admin login is not configured. Contact system administrator.' });
    }

    // Additional security layer for admin login
    if (adminSecurityCode !== process.env.ADMIN_SECURITY_CODE) {
      return res.status(403).json({ 
        message: 'Invalid security code. Access denied.' 
      });
    }

    // Find user by email
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: 'Invalid admin credentials' });
    }

    // Verify user is actually an admin
    if (user.role !== 'admin') {
      return res.status(403).json({ 
        message: 'Access denied. Admin privileges required.' 
      });
    }

    // Compare password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid admin credentials' });
    }

    // Regenerate session to prevent session fixation attacks
    const regenerateSession = () => {
      return new Promise((resolve, reject) => {
        req.session.regenerate((err) => {
          if (err) reject(err);
          else resolve();
        });
      });
    };

    await regenerateSession();

    // Create admin session with enhanced security
    req.session.userId = user._id;
    req.session.userRole = user.role;
    req.session.userName = user.name;
    req.session.username = user.username;
    req.session.userEmail = user.email;
    req.session.isAdmin = true;
    req.session.adminLoginTime = new Date();

    // Save the session explicitly after regeneration
    await new Promise((resolve, reject) => {
      req.session.save((err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    res.json({ 
      message: 'Admin login successful',
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        name: user.name,
        role: user.role
      }
    });

  } catch (err) {
    console.error('Admin login error:', err);
    res.status(500).json({ message: 'Server Error' });
  }
});

// GET /admin-check - Verify admin session
router.get('/admin-check', (req, res) => {
  if (req.session && req.session.userId && req.session.userRole === 'admin' && req.session.isAdmin) {
    res.json({
      userId: req.session.userId,
      role: req.session.userRole,
      isAdmin: true,
      authenticated: true,
      loginTime: req.session.adminLoginTime
    });
  } else {
    res.status(401).json({
      authenticated: false,
      isAdmin: false,
      message: 'Admin session not found or expired'
    });
  }
});

// GET /auth/check - Check authentication status
router.get('/check', (req, res) => {
  if (req.session && req.session.userId) {
    const user = {
      id: req.session.userId,
      role: req.session.userRole,
      name: req.session.userName,
      username: req.session.username,
      email: req.session.userEmail
    };
    
    res.json({
      authenticated: true,
      userRole: req.session.userRole,
      user: user
    });
  } else {
    res.json({
      authenticated: false,
      userRole: null,
      user: null
    });
  }
});

// POST /appeal-ban - Submit ban appeal
router.post('/appeal-ban', async (req, res) => {
  try {
    const { email, reason, details } = req.body;

    if (!email || !reason || !details) {
      return res.status(400).json({
        message: 'All fields are required for appeal submission.'
      });
    }

    // Check if user exists and is banned
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({
        message: 'User not found.'
      });
    }

    if (user.accountStatus !== 'banned') {
      return res.status(400).json({
        message: 'Only banned users can submit appeals.'
      });
    }

    // Create appeal using Report model (reusing for appeals)
    const Report = require('../models/Report');
    const appeal = new Report({
      reportType: 'user', // Using existing report type
      reportedBy: user._id,
      reportedEntity: user._id,
      reportedEntityModel: 'User',
      reason: 'ban_appeal',
      description: `Appeal Reason: ${reason}\n\nDetails: ${details}`,
      category: 'other',
      status: 'pending',
      priority: 'medium',
      adminNotes: `Ban appeal submitted. Original ban reason: ${user.statusReason || 'Not specified'}`
    });

    await appeal.save();

    // Log the appeal for admin dashboard
    const AdminLog = require('../models/AdminLog');
    const logEntry = new AdminLog({
      adminId: null, // System action, no admin involved
      action: 'ban_appeal_submitted',
      targetType: 'User',
      targetId: user._id,
      details: {
        reason: `User ${user.email} submitted ban appeal`,
        additionalNotes: `Appeal Reason: ${reason}`,
        appealId: appeal._id.toString(),
        appealReason: reason
      },
      ipAddress: req.ip || req.connection.remoteAddress || 'unknown',
      userAgent: req.get('User-Agent')
    });
    await logEntry.save();

    res.json({
      message: 'Appeal submitted successfully. An admin will review your case.',
      appealId: appeal._id
    });

  } catch (error) {
    console.error('Error submitting ban appeal:', error);
    res.status(500).json({
      message: 'Internal server error while submitting appeal.'
    });
  }
});

module.exports = router;