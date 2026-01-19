const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Event = require('../models/Event');
const Notification = require('../models/Notification');
const multer = require('multer');
const { uploadFile, deleteFile, getFileUrl } = require('../utils/storage');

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

// Middleware to check if the user is authenticated
function isAuthenticated(req, res, next) {
  if (req.session && req.session.userId) {
    return next();
  }
  res.status(401).json({ message: 'You must be logged in to access this resource.' });
}

// Middleware to check if the user is the profile owner or an admin
async function isOwnerOrAdmin(req, res, next) {
  if (!req.session || !req.session.userId) {
    return res.status(401).json({ message: 'You must be logged in to access this resource.' });
  }

  try {
    const user = await User.findById(req.session.userId);
    if (!user) {
      return res.status(404).json({ message: 'Authenticated user not found.' });
    }

    // Check if the requested profile ID matches the authenticated user's ID
    if (req.params.id === req.session.userId) {
      return next();
    }

    // Check if the authenticated user is an admin
    if (user.role === 'admin') {
      return next();
    }

    // If neither, deny access
    res.status(403).send('You are not authorized to view this profile.');

  } catch (err) {
    console.error(err);
    res.status(500).send('Server error.');
  }
}

// Configure multer for memory storage (files processed via storage abstraction)
const profileUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 2 * 1024 * 1024 // 2MB limit
  },
  fileFilter: (req, file, cb) => {
    // Only allow image files
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'), false);
    }
  }
});

// GET /users/user-profile - Get user profile data (renamed to avoid conflict)
router.get('/user-profile', isAuthenticated, async (req, res) => {
  try {
    const user = await User.findById(req.session.userId).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user);
  } catch (err) {
    console.error('Error fetching user profile:', err);
    sendError(res, 500, 'Error fetching profile', err);
  }
});

// PUT /users/user-profile - Update user profile (renamed to avoid conflict)
router.put('/user-profile', isAuthenticated, async (req, res) => {
  try {
    const { 
      name, 
      username, 
      email, 
      bio, 
      university, 
      yearOfStudy, 
      skills, 
      interests,
      personalInfo,
      notifications
    } = req.body;
    
    const updateData = {
      name,
      email, // Don't update username as it should be immutable
      bio,
      university,
      yearOfStudy,
      skills: Array.isArray(skills) ? skills : (skills ? skills.split(',').map(skill => skill.trim()) : []),
      interests: Array.isArray(interests) ? interests : (interests ? interests.split(',').map(interest => interest.trim()) : [])
    };

    // Handle personalInfo if provided
    if (personalInfo) {
      updateData.personalInfo = {
        ...updateData.personalInfo,
        ...personalInfo
      };
    }

    // Handle notifications if provided
    if (notifications) {
      updateData.notifications = {
        ...updateData.notifications,
        ...notifications
      };
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.session.userId, 
      updateData, 
      { new: true, runValidators: true }
    ).select('-password');

    res.json({ 
      message: 'Profile updated successfully',
      user: updatedUser 
    });
  } catch (err) {
    console.error('Error updating profile:', err);
    sendError(res, 500, 'Error updating profile', err);
  }
});

// PUT /users/change-password - Change user password
const bcrypt = require('bcrypt');

router.put('/change-password', isAuthenticated, async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;
    
    // Validate input
    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({ message: 'All fields are required' });
    }
    
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ message: 'New passwords do not match' });
    }
    
    if (newPassword.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters' });
    }
    
    // Check password complexity
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/;
    if (!passwordRegex.test(newPassword)) {
      return res.status(400).json({ message: 'Password must contain uppercase, lowercase, and number' });
    }
    
    // Get user with password
    const user = await User.findById(req.session.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Verify current password
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }
    
    // Check if new password is same as current
    const isSamePassword = await bcrypt.compare(newPassword, user.password);
    if (isSamePassword) {
      return res.status(400).json({ message: 'New password must be different from current password' });
    }
    
    // Hash new password
    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(newPassword, salt);
    
    // Update password
    user.password = hashedPassword;
    await user.save();
    
    res.json({ message: 'Password changed successfully' });
  } catch (err) {
    console.error('Error changing password:', err);
    sendError(res, 500, 'Error changing password', err);
  }
});

// GET /users/favorites - Get user's favorite events
router.get('/favorites', isAuthenticated, async (req, res) => {
  try {
    const user = await User.findById(req.session.userId).populate({
      path: 'favoriteEvents',
      match: { status: 'active' },
      select: 'title date time location category coverImage description externalRegistrationUrl'
    });

    // Sort favorites chronologically by event date (upcoming first)
    const sortedFavorites = (user.favoriteEvents || []).sort((a, b) => {
      return new Date(a.date) - new Date(b.date);
    });

    res.json(sortedFavorites);
  } catch (err) {
    console.error('Error fetching favorites:', err);
    sendError(res, 500, 'Error fetching favorites', err);
  }
});

// ==================== USER NOTIFICATIONS ====================
// IMPORTANT: These routes MUST be before /:id route to avoid conflicts

// GET /users/notifications/count - Get unread notification count
router.get('/notifications/count', isAuthenticated, async (req, res) => {
  try {
    const userId = req.session.userId;
    const userRole = req.session.userRole;

    const query = {
      isActive: true,
      'readBy.user': { $ne: userId },
      $or: [
        { targetType: 'all' },
        { targetType: userRole === 'organizer' ? 'all_organizers' : 'all_users' },
        { targetType: 'specific', targetUsers: userId }
      ]
    };

    const count = await Notification.countDocuments(query);
    res.json({ unreadCount: count });
  } catch (err) {
    console.error('Error fetching notification count:', err);
    sendError(res, 500, 'Error fetching notification count', err);
  }
});

// PUT /users/notifications/read-all - Mark all notifications as read
router.put('/notifications/read-all', isAuthenticated, async (req, res) => {
  try {
    const userId = req.session.userId;
    const userRole = req.session.userRole;

    // Find all unread notifications for this user
    const query = {
      isActive: true,
      'readBy.user': { $ne: userId },
      $or: [
        { targetType: 'all' },
        { targetType: userRole === 'organizer' ? 'all_organizers' : 'all_users' },
        { targetType: 'specific', targetUsers: userId }
      ]
    };

    await Notification.updateMany(query, {
      $push: { readBy: { user: userId, readAt: new Date() } }
    });

    res.json({ message: 'All notifications marked as read' });
  } catch (err) {
    console.error('Error marking all notifications as read:', err);
    sendError(res, 500, 'Error updating notifications', err);
  }
});

// GET /users/notifications - Get notifications for the current user
router.get('/notifications', isAuthenticated, async (req, res) => {
  try {
    const userId = req.session.userId;
    const userRole = req.session.userRole;
    const { unreadOnly } = req.query;

    // Build query for notifications targeting this user
    const query = {
      isActive: true,
      $or: [
        { targetType: 'all' },
        { targetType: userRole === 'organizer' ? 'all_organizers' : 'all_users' },
        { targetType: 'specific', targetUsers: userId }
      ]
    };

    let notifications = await Notification.find(query)
      .populate('sender', 'name')
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    // Add read status to each notification
    notifications = notifications.map(notif => {
      const readEntry = notif.readBy?.find(r => r.user?.toString() === userId);
      return {
        ...notif,
        isRead: !!readEntry,
        readAt: readEntry?.readAt || null
      };
    });

    // Filter to unread only if requested
    if (unreadOnly === 'true') {
      notifications = notifications.filter(n => !n.isRead);
    }

    const unreadCount = notifications.filter(n => !n.isRead).length;

    res.json({ notifications, unreadCount });
  } catch (err) {
    console.error('Error fetching user notifications:', err);
    sendError(res, 500, 'Error fetching notifications', err);
  }
});

// PUT /users/notifications/:id/read - Mark a notification as read
router.put('/notifications/:id/read', isAuthenticated, async (req, res) => {
  try {
    const userId = req.session.userId;
    const notificationId = req.params.id;

    const notification = await Notification.findById(notificationId);
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    // Check if already read
    const alreadyRead = notification.readBy.some(r => r.user?.toString() === userId);
    if (!alreadyRead) {
      notification.readBy.push({ user: userId, readAt: new Date() });
      await notification.save();
    }

    res.json({ message: 'Notification marked as read' });
  } catch (err) {
    console.error('Error marking notification as read:', err);
    sendError(res, 500, 'Error updating notification', err);
  }
});

// GET /users/:id - View a user profile (owner or admin only)
// IMPORTANT: This catch-all route MUST be after all specific routes
router.get('/:id', isAuthenticated, isOwnerOrAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password'); // Exclude password
    if (!user) {
      return res.status(404).send('User not found.');
    }
    res.status(200).json(user);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error.');
  }
});

// POST /users/favorite/:eventId - Add event to favorites
router.post('/favorite/:eventId', isAuthenticated, async (req, res) => {
  try {
    const eventId = req.params.eventId;
    const user = await User.findById(req.session.userId);
    
    if (!user.favoriteEvents) {
      user.favoriteEvents = [];
    }

    if (!user.favoriteEvents.includes(eventId)) {
      user.favoriteEvents.push(eventId);
      await user.save();
      res.json({ message: 'Event added to favorites' });
    } else {
      res.json({ message: 'Event already in favorites' });
    }
  } catch (err) {
    console.error('Error adding to favorites:', err);
    sendError(res, 500, 'Error adding to favorites', err);
  }
});

// DELETE /users/favorite/:eventId - Remove event from favorites
router.delete('/favorite/:eventId', isAuthenticated, async (req, res) => {
  try {
    const eventId = req.params.eventId;
    const user = await User.findById(req.session.userId);
    
    if (user.favoriteEvents) {
      user.favoriteEvents = user.favoriteEvents.filter(id => id.toString() !== eventId);
      await user.save();
    }

    res.json({ message: 'Event removed from favorites' });
  } catch (err) {
    console.error('Error removing from favorites:', err);
    sendError(res, 500, 'Error removing from favorites', err);
  }
});

// ADMIN ROUTES

// Middleware to check if user is an admin
function isAdmin(req, res, next) {
  if (req.session && req.session.userId && req.session.userRole === 'admin') {
    return next();
  }
  res.status(403).json({ message: 'Forbidden: Admin access required.' });
}

// GET /users/admin/all - Get all users (admin only)
router.get('/admin/all', isAuthenticated, isAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 20, search = '', role = '', status = '' } = req.query;
    
    // Build search query
    let query = {};
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { username: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }
    if (role && role !== 'all') {
      query.role = role;
    }
    if (status && status !== 'all') {
      query.accountStatus = status;
    }

    const users = await User.find(query)
      .select('-password') // Exclude password field
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await User.countDocuments(query);

    // Get additional stats for each user
    const usersWithStats = await Promise.all(users.map(async (user) => {
      const eventCount = await Event.countDocuments({ organizer: user._id });
      
      return {
        ...user.toObject(),
        stats: {
          eventsCreated: eventCount,
          lastActive: user.lastLogin || user.createdAt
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
    console.error('Error fetching users for admin:', err);
    sendError(res, 500, 'Error fetching users', err);
  }
});

// PUT /users/admin/:userId/status - Update user status (admin only)
router.put('/admin/:userId/status', isAuthenticated, isAdmin, async (req, res) => {
  try {
    const { userId } = req.params;
    const { status, reason } = req.body; // status: 'active', 'suspended', 'banned'
    
    if (!['active', 'suspended', 'banned'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status. Must be active, suspended, or banned.' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Prevent admins from changing other admin statuses
    if (user.role === 'admin' && req.session.userId !== userId) {
      return res.status(403).json({ message: 'Cannot modify other admin accounts' });
    }

    user.accountStatus = status;
    if (reason) {
      user.statusReason = reason;
    }
    user.statusChangedAt = new Date();
    user.statusChangedBy = req.session.userId;

    await user.save();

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

// PUT /users/admin/:userId/role - Update user role (admin only)
router.put('/admin/:userId/role', isAuthenticated, isAdmin, async (req, res) => {
  try {
    const { userId } = req.params;
    const { role } = req.body; // role: 'user', 'organizer', 'admin'
    
    if (!['user', 'organizer', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role. Must be user, organizer, or admin.' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Prevent demoting the last admin
    if (user.role === 'admin' && role !== 'admin') {
      const adminCount = await User.countDocuments({ role: 'admin' });
      if (adminCount <= 1) {
        return res.status(400).json({ message: 'Cannot demote the last admin user.' });
      }
    }

    // Prevent self-demotion from admin
    if (user._id.toString() === req.session.userId && user.role === 'admin' && role !== 'admin') {
      return res.status(400).json({ message: 'You cannot demote yourself from admin role.' });
    }

    user.role = role;
    await user.save();

    res.json({ 
      message: `User role updated to ${role} successfully`,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role
      }
    });
  } catch (err) {
    console.error('Error updating user role:', err);
    sendError(res, 500, 'Error updating user role', err);
  }
});

// GET /users/admin/stats - Get user statistics (admin only)
router.get('/admin/stats', isAuthenticated, isAdmin, async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const activeUsers = await User.countDocuments({ accountStatus: { $ne: 'banned' } });
    const adminUsers = await User.countDocuments({ role: 'admin' });
    const organizerUsers = await User.countDocuments({ role: 'organizer' });
    const regularUsers = await User.countDocuments({ role: 'user' });
    
    // Recent registrations (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recentUsers = await User.countDocuments({ 
      createdAt: { $gte: thirtyDaysAgo } 
    });

    res.json({
      total: totalUsers,
      active: activeUsers,
      recent: recentUsers,
      byRole: {
        admin: adminUsers,
        organizer: organizerUsers,
        user: regularUsers
      }
    });
  } catch (err) {
    console.error('Error fetching user stats:', err);
    sendError(res, 500, 'Error fetching user statistics', err);
  }
});

// ==================== USER NOTICES & NOTIFICATIONS ====================

// GET /users/notices - Get user's notices/notifications
router.get('/notices', isAuthenticated, async (req, res) => {
  try {
    const userId = req.session.userId;
    
    // For now, we'll create a simple notices system
    // In a full implementation, you'd have a Notice model
    const mockNotices = [
      {
        _id: 'notice1',
        title: 'Event Status Update',
        message: 'Your event "Tech Workshop 2025" has been approved by admin.',
        type: 'event_status',
        isRead: false,
        createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
        actionUrl: '/event_page.html?id=someEventId'
      },
      {
        _id: 'notice2',
        title: 'Registration Reminder',
        message: 'Registration for "Web Development Workshop" closes in 3 days. Don\'t miss out!',
        type: 'system',
        isRead: false,
        createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago
        actionUrl: '/event_page.html?id=anotherEventId'
      },
      {
        _id: 'notice3',
        title: 'Account Warning',
        message: 'Please review our community guidelines to ensure your events comply with our policies.',
        type: 'admin_action',
        isRead: true,
        createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 1 week ago
        actionUrl: null
      },
      {
        _id: 'notice4',
        title: 'New Features Available',
        message: 'We\'ve added new filtering options to help you find events more easily. Check them out!',
        type: 'system',
        isRead: true,
        createdAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000), // 2 weeks ago
        actionUrl: null
      }
    ];
    
    const unreadCount = mockNotices.filter(notice => !notice.isRead).length;
    
    res.json({
      success: true,
      notices: mockNotices,
      unreadCount
    });
    
  } catch (err) {
    console.error('Error fetching user notices:', err);
    sendError(res, 500, 'Error fetching notices', err);
  }
});

// PUT /users/notices/:noticeId/read - Mark a notice as read
router.put('/notices/:noticeId/read', isAuthenticated, async (req, res) => {
  try {
    const { noticeId } = req.params;
    const userId = req.session.userId;
    
    // In a real implementation, you'd update the notice in the database
    // For now, we'll just return success
    
    res.json({
      success: true,
      message: 'Notice marked as read'
    });
    
  } catch (err) {
    console.error('Error marking notice as read:', err);
    sendError(res, 500, 'Error marking notice as read', err);
  }
});

// PUT /users/notices/read-all - Mark all notices as read
router.put('/notices/read-all', isAuthenticated, async (req, res) => {
  try {
    const userId = req.session.userId;
    
    // In a real implementation, you'd update all notices for the user
    
    res.json({
      success: true,
      message: 'All notices marked as read'
    });
    
  } catch (err) {
    console.error('Error marking all notices as read:', err);
    sendError(res, 500, 'Error marking all notices as read', err);
  }
});

// GET /users/recent-activity - Get user's recent activity
router.get('/recent-activity', isAuthenticated, async (req, res) => {
  try {
    const userId = req.session.userId;
    
    // Get user for profile updates and favorite events
    const user = await User.findById(userId)
      .populate({
        path: 'favoriteEvents',
        select: 'title date',
        options: { sort: { date: -1 }, limit: 5 }
      });
    
    // Create activity timeline
    const activities = [];
    
    // Add favorite event activities (since we removed platform registration)
    if (user.favoriteEvents && user.favoriteEvents.length > 0) {
      user.favoriteEvents.forEach(event => {
        if (event) {
          activities.push({
            type: 'favorited',
            description: `Added "${event.title}" to favorites`,
            date: event.date,
            relatedId: event._id
          });
        }
      });
    }
    
    // Add profile update activity if recently updated
    if (user.updatedAt) {
      const daysSinceUpdate = (new Date() - user.updatedAt) / (1000 * 60 * 60 * 24);
      if (daysSinceUpdate <= 7) {
        activities.push({
          type: 'profile_updated',
          description: 'Updated your profile information',
          date: user.updatedAt
        });
      }
    }
    
    // Sort by date (most recent first)
    activities.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    res.json(activities.slice(0, 10)); // Return last 10 activities
    
  } catch (err) {
    sendError(res, 500, 'Error fetching recent activity', err);
  }
});

// POST /users/profile-picture - Upload profile picture
router.post('/profile-picture', isAuthenticated, (req, res) => {
  profileUpload.single('profilePicture')(req, res, async (err) => {
    if (err) {
      console.error('Profile picture upload error:', err);
      return res.status(400).json({ message: 'File upload error' });
    }

    try {
      if (!req.file) {
        return res.status(400).json({ message: 'No file uploaded' });
      }

      // Get the user's current profile picture to delete it
      const user = await User.findById(req.session.userId);
      if (user.profilePicture) {
        try {
          await deleteFile(user.profilePicture, 'profiles');
        } catch (deleteErr) {
          console.error('Error deleting old profile picture:', deleteErr);
        }
      }

      // Upload new profile picture via storage abstraction
      const uploadResult = await uploadFile(req.file, 'profiles');
      const profilePictureUrl = uploadResult.url || `/uploads/profiles/${uploadResult.filename}`;
      
      // Update user's profile picture path
      const updatedUser = await User.findByIdAndUpdate(
        req.session.userId,
        { profilePicture: profilePictureUrl },
        { new: true }
      ).select('-password');

      res.json({
        message: 'Profile picture uploaded successfully',
        profilePictureUrl: profilePictureUrl,
        user: updatedUser
      });
    } catch (error) {
      console.error('Error updating profile picture:', error);
      sendError(res, 500, 'Error updating profile picture', error);
    }
  });
});

// DELETE /users/profile-picture - Remove profile picture
router.delete('/profile-picture', isAuthenticated, async (req, res) => {
  try {
    const user = await User.findById(req.session.userId);
    
    if (user.profilePicture) {
      // Delete the file via storage abstraction
      try {
        await deleteFile(user.profilePicture, 'profiles');
      } catch (deleteErr) {
        console.error('Error deleting profile picture file:', deleteErr);
      }

      // Update user record
      const updatedUser = await User.findByIdAndUpdate(
        req.session.userId,
        { $unset: { profilePicture: "" } },
        { new: true }
      ).select('-password');

      res.json({
        message: 'Profile picture removed successfully',
        user: updatedUser
      });
    } else {
      res.json({ message: 'No profile picture to remove' });
    }
  } catch (error) {
    console.error('Error removing profile picture:', error);
    sendError(res, 500, 'Error removing profile picture', error);
  }
});

module.exports = router;