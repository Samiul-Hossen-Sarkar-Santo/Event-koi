/**
 * Authentication Service
 * Handles user registration, login, and session management
 */

const bcrypt = require('bcrypt');
const User = require('../models/User');
const { ACCOUNT_STATUS } = require('../utils/constants');

const SALT_ROUNDS = 10;

/**
 * Register a new user
 * @param {Object} userData - User registration data
 * @returns {Promise<Object>} Created user (without password)
 */
const register = async (userData) => {
  const { username, email, password, role = 'user', name } = userData;

  // Check if user already exists
  const existingUser = await User.findOne({
    $or: [{ email: email.toLowerCase() }, { username }]
  });

  if (existingUser) {
    if (existingUser.email === email.toLowerCase()) {
      throw new Error('Email already registered');
    }
    throw new Error('Username already taken');
  }

  // Hash password
  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  // Create user
  const user = new User({
    username,
    email: email.toLowerCase(),
    password: hashedPassword,
    role: role === 'organizer' ? 'organizer' : 'user',
    name: name || username,
    accountStatus: ACCOUNT_STATUS.ACTIVE
  });

  await user.save();

  // Return user without password
  const userObj = user.toObject();
  delete userObj.password;
  return userObj;
};

/**
 * Login user
 * @param {string} email - User email
 * @param {string} password - User password
 * @returns {Promise<Object>} User object (without password)
 */
const login = async (email, password) => {
  const user = await User.findOne({ email: email.toLowerCase() });

  if (!user) {
    throw new Error('Invalid email or password');
  }

  // Check account status
  if (user.accountStatus === ACCOUNT_STATUS.BANNED) {
    throw new Error('Your account has been banned. Please contact support.');
  }

  if (user.accountStatus === ACCOUNT_STATUS.SUSPENDED) {
    throw new Error('Your account is suspended. Please contact support.');
  }

  // Verify password
  const isValidPassword = await bcrypt.compare(password, user.password);
  if (!isValidPassword) {
    throw new Error('Invalid email or password');
  }

  // Update login stats
  user.lastLogin = new Date();
  user.loginCount = (user.loginCount || 0) + 1;
  await user.save();

  // Return user without password
  const userObj = user.toObject();
  delete userObj.password;
  return userObj;
};

/**
 * Get user by ID
 * @param {string} userId - User ID
 * @returns {Promise<Object|null>} User object (without password)
 */
const getUserById = async (userId) => {
  const user = await User.findById(userId).select('-password');
  return user;
};

/**
 * Check if email exists
 * @param {string} email - Email to check
 * @returns {Promise<boolean>}
 */
const checkEmailExists = async (email) => {
  const user = await User.findOne({ email: email.toLowerCase() });
  return !!user;
};

/**
 * Check if username exists
 * @param {string} username - Username to check
 * @returns {Promise<boolean>}
 */
const checkUsernameExists = async (username) => {
  const user = await User.findOne({ username });
  return !!user;
};

/**
 * Update user password
 * @param {string} userId - User ID
 * @param {string} currentPassword - Current password
 * @param {string} newPassword - New password
 * @returns {Promise<boolean>}
 */
const updatePassword = async (userId, currentPassword, newPassword) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new Error('User not found');
  }

  const isValidPassword = await bcrypt.compare(currentPassword, user.password);
  if (!isValidPassword) {
    throw new Error('Current password is incorrect');
  }

  user.password = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await user.save();
  return true;
};

module.exports = {
  register,
  login,
  getUserById,
  checkEmailExists,
  checkUsernameExists,
  updatePassword
};
