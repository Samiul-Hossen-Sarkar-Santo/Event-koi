/**
 * User Service
 * Handles user profile, favorites, and related operations
 */

const User = require('../models/User');
const Event = require('../models/Event');
const { PAGINATION } = require('../utils/constants');

/**
 * Get user profile
 * @param {string} userId - User ID
 * @returns {Promise<Object>} User profile
 */
const getProfile = async (userId) => {
  const user = await User.findById(userId)
    .select('-password')
    .lean();

  if (!user) {
    throw new Error('User not found');
  }

  return user;
};

/**
 * Update user profile
 * @param {string} userId - User ID
 * @param {Object} updateData - Profile data to update
 * @returns {Promise<Object>} Updated user profile
 */
const updateProfile = async (userId, updateData) => {
  // Fields that can be updated
  const allowedFields = [
    'name', 'bio', 'university', 'yearOfStudy', 
    'skills', 'interests', 'profilePicture',
    'personalInfo', 'notifications'
  ];

  // Filter out non-allowed fields
  const filteredData = {};
  for (const field of allowedFields) {
    if (updateData[field] !== undefined) {
      filteredData[field] = updateData[field];
    }
  }

  const user = await User.findByIdAndUpdate(
    userId,
    { $set: filteredData },
    { new: true, runValidators: true }
  ).select('-password');

  if (!user) {
    throw new Error('User not found');
  }

  return user;
};

/**
 * Update user profile picture
 * @param {string} userId - User ID
 * @param {string} pictureUrl - URL of the profile picture
 * @returns {Promise<Object>} Updated user profile
 */
const updateProfilePicture = async (userId, pictureUrl) => {
  const user = await User.findByIdAndUpdate(
    userId,
    { $set: { profilePicture: pictureUrl } },
    { new: true }
  ).select('-password');

  if (!user) {
    throw new Error('User not found');
  }

  return user;
};

/**
 * Get user's favorite events
 * @param {string} userId - User ID
 * @param {number} page - Page number
 * @param {number} limit - Items per page
 * @returns {Promise<{events: Array, total: number}>}
 */
const getFavorites = async (userId, page = PAGINATION.DEFAULT_PAGE, limit = PAGINATION.DEFAULT_LIMIT) => {
  const user = await User.findById(userId)
    .populate({
      path: 'favoriteEvents',
      match: { status: { $ne: 'removed' } },
      options: {
        skip: (page - 1) * limit,
        limit: limit,
        sort: { date: 1 }
      },
      populate: {
        path: 'organizer',
        select: 'username name profilePicture'
      }
    })
    .select('favoriteEvents');

  if (!user) {
    throw new Error('User not found');
  }

  // Get total count
  const userWithCount = await User.findById(userId).select('favoriteEvents');
  const total = userWithCount.favoriteEvents?.length || 0;

  return {
    events: user.favoriteEvents || [],
    total
  };
};

/**
 * Add event to favorites
 * @param {string} userId - User ID
 * @param {string} eventId - Event ID
 * @returns {Promise<boolean>}
 */
const addFavorite = async (userId, eventId) => {
  // Check if event exists
  const event = await Event.findById(eventId);
  if (!event) {
    throw new Error('Event not found');
  }

  // Add to user's favorites
  const user = await User.findByIdAndUpdate(
    userId,
    { $addToSet: { favoriteEvents: eventId } },
    { new: true }
  );

  if (!user) {
    throw new Error('User not found');
  }

  // Add user to event's interested users
  await Event.findByIdAndUpdate(
    eventId,
    { $addToSet: { interestedUsers: userId } }
  );

  return true;
};

/**
 * Remove event from favorites
 * @param {string} userId - User ID
 * @param {string} eventId - Event ID
 * @returns {Promise<boolean>}
 */
const removeFavorite = async (userId, eventId) => {
  const user = await User.findByIdAndUpdate(
    userId,
    { $pull: { favoriteEvents: eventId } },
    { new: true }
  );

  if (!user) {
    throw new Error('User not found');
  }

  // Remove user from event's interested users
  await Event.findByIdAndUpdate(
    eventId,
    { $pull: { interestedUsers: userId } }
  );

  return true;
};

/**
 * Check if event is in user's favorites
 * @param {string} userId - User ID
 * @param {string} eventId - Event ID
 * @returns {Promise<boolean>}
 */
const isFavorite = async (userId, eventId) => {
  const user = await User.findById(userId).select('favoriteEvents');
  if (!user) {
    return false;
  }
  return user.favoriteEvents.includes(eventId);
};

/**
 * Get user stats
 * @param {string} userId - User ID
 * @returns {Promise<Object>} User statistics
 */
const getUserStats = async (userId) => {
  const user = await User.findById(userId)
    .select('favoriteEvents role')
    .lean();

  if (!user) {
    throw new Error('User not found');
  }

  const stats = {
    favoriteCount: user.favoriteEvents?.length || 0
  };

  // If organizer, get event count
  if (user.role === 'organizer') {
    const eventCount = await Event.countDocuments({ 
      organizer: userId,
      status: { $ne: 'removed' }
    });
    stats.eventCount = eventCount;
  }

  return stats;
};

module.exports = {
  getProfile,
  updateProfile,
  updateProfilePicture,
  getFavorites,
  addFavorite,
  removeFavorite,
  isFavorite,
  getUserStats
};
