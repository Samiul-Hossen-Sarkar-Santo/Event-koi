const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  // Who sent this notification
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  // Notification content
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  message: {
    type: String,
    required: true,
    trim: true,
    maxlength: 2000
  },
  // Target audience
  targetType: {
    type: String,
    enum: ['all', 'all_users', 'all_organizers', 'specific'],
    required: true
  },
  // For specific targeting - array of user IDs
  targetUsers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  // Priority/Type
  priority: {
    type: String,
    enum: ['info', 'warning', 'urgent', 'success'],
    default: 'info'
  },
  // Track who has read it
  readBy: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    readAt: {
      type: Date,
      default: Date.now
    }
  }],
  // Optional: send email along with in-app notification
  sendEmail: {
    type: Boolean,
    default: false
  },
  emailSent: {
    type: Boolean,
    default: false
  },
  // Metadata
  createdAt: {
    type: Date,
    default: Date.now
  },
  expiresAt: {
    type: Date
  },
  isActive: {
    type: Boolean,
    default: true
  }
});

// Index for efficient querying
notificationSchema.index({ targetType: 1, createdAt: -1 });
notificationSchema.index({ targetUsers: 1 });
notificationSchema.index({ 'readBy.user': 1 });

module.exports = mongoose.model('Notification', notificationSchema);
