/**
 * Event Service
 * Handles event CRUD, search, and analytics operations
 */

const Event = require('../models/Event');
const { PAGINATION, EVENT_STATUS } = require('../utils/constants');

/**
 * Create a new event
 * @param {Object} eventData - Event data
 * @param {string} organizerId - Organizer user ID
 * @returns {Promise<Object>} Created event
 */
const createEvent = async (eventData, organizerId) => {
  const event = new Event({
    ...eventData,
    organizer: organizerId,
    status: EVENT_STATUS.ACTIVE, // Events go live immediately
    viewCount: 0,
    clickCount: 0,
    shareCount: 0
  });

  await event.save();
  
  // Populate organizer info before returning
  await event.populate('organizer', 'username name profilePicture');
  
  return event;
};

/**
 * Update an event
 * @param {string} eventId - Event ID
 * @param {Object} updateData - Data to update
 * @param {string} userId - User making the update
 * @returns {Promise<Object>} Updated event
 */
const updateEvent = async (eventId, updateData, userId) => {
  const event = await Event.findById(eventId);
  
  if (!event) {
    throw new Error('Event not found');
  }

  // Check ownership (unless admin - handled in route)
  if (event.organizer.toString() !== userId.toString()) {
    throw new Error('Not authorized to update this event');
  }

  // Fields that can be updated
  const allowedFields = [
    'title', 'description', 'category', 'date', 'time',
    'location', 'registrationDeadline', 'prizeInfo', 'rules',
    'coverImage', 'externalRegistrationUrl', 'schedule',
    'speakers', 'gallery', 'sponsors', 'faqs', 'contactInfo'
  ];

  // Apply updates
  for (const field of allowedFields) {
    if (updateData[field] !== undefined) {
      event[field] = updateData[field];
    }
  }

  await event.save();
  await event.populate('organizer', 'username name profilePicture');
  
  return event;
};

/**
 * Delete (soft delete) an event
 * @param {string} eventId - Event ID
 * @param {string} userId - User making the deletion
 * @returns {Promise<boolean>}
 */
const deleteEvent = async (eventId, userId) => {
  const event = await Event.findById(eventId);
  
  if (!event) {
    throw new Error('Event not found');
  }

  // Check ownership (unless admin - handled in route)
  if (event.organizer.toString() !== userId.toString()) {
    throw new Error('Not authorized to delete this event');
  }

  event.status = EVENT_STATUS.REMOVED;
  await event.save();
  
  return true;
};

/**
 * Get events with filters and pagination
 * @param {Object} filters - Filter options
 * @param {number} page - Page number
 * @param {number} limit - Items per page
 * @returns {Promise<{events: Array, total: number}>}
 */
const getEvents = async (filters = {}, page = PAGINATION.DEFAULT_PAGE, limit = PAGINATION.DEFAULT_LIMIT) => {
  const query = { status: EVENT_STATUS.ACTIVE };

  // Apply filters
  if (filters.category && filters.category !== 'all') {
    query.category = filters.category;
  }

  if (filters.search) {
    query.$or = [
      { title: { $regex: filters.search, $options: 'i' } },
      { description: { $regex: filters.search, $options: 'i' } }
    ];
  }

  if (filters.startDate) {
    query.date = { $gte: new Date(filters.startDate) };
  }

  if (filters.endDate) {
    query.date = { ...query.date, $lte: new Date(filters.endDate) };
  }

  if (filters.organizer) {
    query.organizer = filters.organizer;
  }

  // Only show upcoming events by default
  if (filters.upcoming !== false) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    query.date = { ...query.date, $gte: today };
  }

  const skip = (page - 1) * limit;

  const [events, total] = await Promise.all([
    Event.find(query)
      .populate('organizer', 'username name profilePicture')
      .sort({ date: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Event.countDocuments(query)
  ]);

  return { events, total };
};

/**
 * Get a single event by ID
 * @param {string} eventId - Event ID
 * @returns {Promise<Object>} Event with populated data
 */
const getEventById = async (eventId) => {
  const event = await Event.findById(eventId)
    .populate('organizer', 'username name profilePicture bio')
    .populate('interestedUsers', 'username name profilePicture')
    .lean();

  if (!event) {
    throw new Error('Event not found');
  }

  if (event.status === EVENT_STATUS.REMOVED) {
    throw new Error('Event has been removed');
  }

  return event;
};

/**
 * Get events by organizer
 * @param {string} organizerId - Organizer user ID
 * @param {number} page - Page number
 * @param {number} limit - Items per page
 * @returns {Promise<{events: Array, total: number}>}
 */
const getEventsByOrganizer = async (organizerId, page = PAGINATION.DEFAULT_PAGE, limit = PAGINATION.DEFAULT_LIMIT) => {
  const query = { organizer: organizerId };
  const skip = (page - 1) * limit;

  const [events, total] = await Promise.all([
    Event.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Event.countDocuments(query)
  ]);

  return { events, total };
};

/**
 * Track event view
 * @param {string} eventId - Event ID
 * @returns {Promise<Object>} Updated view count
 */
const trackEventView = async (eventId) => {
  const event = await Event.findByIdAndUpdate(
    eventId,
    { $inc: { viewCount: 1 } },
    { new: true }
  ).select('viewCount');

  if (!event) {
    throw new Error('Event not found');
  }

  return {
    viewCount: event.viewCount
  };
};

/**
 * Track registration click
 * @param {string} eventId - Event ID
 * @returns {Promise<Object>} Updated click tracking
 */
const trackRegistrationClick = async (eventId) => {
  const event = await Event.findById(eventId);
  
  if (!event) {
    throw new Error('Event not found');
  }

  if (!event.clickTracking) {
    event.clickTracking = { totalClicks: 0, registrationClicks: 0 };
  }
  
  event.clickTracking.totalClicks += 1;
  event.clickTracking.registrationClicks += 1;
  event.clickTracking.lastClickAt = new Date();
  
  await event.save();

  return event.clickTracking;
};

/**
 * Get event statistics
 * @param {string} eventId - Event ID
 * @returns {Promise<Object>} Event statistics
 */
const getEventStats = async (eventId) => {
  const event = await Event.findById(eventId)
    .select('viewCount clickTracking interestedUsers')
    .lean();

  if (!event) {
    throw new Error('Event not found');
  }

  return {
    viewCount: event.viewCount || 0,
    registrationClicks: event.clickTracking?.registrationClicks || 0,
    totalClicks: event.clickTracking?.totalClicks || 0,
    favoriteCount: event.interestedUsers?.length || 0
  };
};

/**
 * Get organizer dashboard statistics
 * @param {string} organizerId - Organizer user ID
 * @returns {Promise<Object>} Dashboard statistics
 */
const getOrganizerStats = async (organizerId) => {
  const events = await Event.find({ organizer: organizerId }).lean();
  
  const stats = {
    totalEvents: events.length,
    activeEvents: events.filter(e => e.status === EVENT_STATUS.ACTIVE).length,
    totalViews: events.reduce((sum, e) => sum + (e.viewCount || 0), 0),
    totalClicks: events.reduce((sum, e) => sum + (e.clickTracking?.registrationClicks || 0), 0),
    totalFavorites: events.reduce((sum, e) => sum + (e.interestedUsers?.length || 0), 0)
  };

  return stats;
};

module.exports = {
  createEvent,
  updateEvent,
  deleteEvent,
  getEvents,
  getEventById,
  getEventsByOrganizer,
  trackEventView,
  trackRegistrationClick,
  getEventStats,
  getOrganizerStats
};
