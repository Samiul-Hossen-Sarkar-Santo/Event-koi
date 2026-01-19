const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  category: {
    type: String,
    required: true,
    trim: true
  },
  organizer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  date: {
    type: Date,
    required: true
  },
  time: {
    type: String,
    required: true,
    trim: true
  },
  location: {
    type: String,
    required: true,
    trim: true
  },
  registrationDeadline: {
    type: Date,
    required: false
  },
  prizeInfo: {
    type: String,
    trim: true
  },
  rules: {
    type: String
  },
  coverImage: {
    type: String,
    trim: true
  },
  // External registration only - no in-platform registration
  externalRegistrationUrl: {
    type: String,
    trim: true,
    validate: {
      validator: function(v) {
        if (!v) return true; // Allow empty
        return /^https?:\/\/\S+/.test(v); // Allow http or https URLs
      },
      message: props => `${props.value} is not a valid URL!`
    }
  },
  // Event status (reactive moderation - events go live immediately)
  status: {
    type: String,
    enum: ['active', 'suspended', 'removed'],
    default: 'active'
  },
  // Moderation fields for reactive moderation
  suspensionReason: {
    type: String,
    trim: true
  },
  suspendedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  suspendedAt: {
    type: Date
  },
  // User interest tracking (for favorites)
  interestedUsers: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  ],
  // View tracking for analytics
  viewCount: {
    type: Number,
    default: 0
  },
  // Click tracking for analytics
  clickTracking: {
    totalClicks: { type: Number, default: 0 },
    registrationClicks: { type: Number, default: 0 },
    lastClickAt: Date
  },
  // Extended fields for event details
  schedule: {
    type: String,
    default: ''
  },
  speakers: [{
    name: String,
    title: String,
    bio: String,
    image: String
  }],
  gallery: [{
    type: String
  }],
  sponsors: [{
    name: String,
    logo: String,
    website: String,
    tier: {
      type: String,
      enum: ['gold', 'silver', 'bronze', 'partner'],
      default: 'partner'
    }
  }],
  faqs: [{
    question: String,
    answer: String
  }],
  contactInfo: {
    email: String,
    phone: String,
    website: String
  },
  // Questions from users
  questions: [{
    name: String,
    email: String,
    question: String,
    answer: String,
    submittedAt: {
      type: Date,
      default: Date.now
    },
    answeredAt: Date,
    isPublic: {
      type: Boolean,
      default: false
    },
    status: {
      type: String,
      enum: ['pending', 'answered', 'archived'],
      default: 'pending'
    },
    // Track answer edit history
    editHistory: [{
      previousAnswer: String,
      editedAt: {
        type: Date,
        default: Date.now
      }
    }]
  }],
  // Sponsor inquiries
  sponsorInquiries: [{
    company: String,
    contact: String,
    email: String,
    message: String,
    submittedAt: {
      type: Date,
      default: Date.now
    },
    status: {
      type: String,
      enum: ['pending', 'contacted', 'approved', 'rejected', 'archived'],
      default: 'pending'
    }
  }],
  // SEO fields
  slug: {
    type: String
  },
  metaDescription: {
    type: String,
    trim: true,
    maxlength: 160
  },
  // Social sharing
  socialImage: {
    type: String,
    trim: true
  }
}, {
  timestamps: true
});

// Generate slug from title before saving
eventSchema.pre('save', function(next) {
  if (this.isModified('title') && !this.slug) {
    this.slug = this.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      + '-' + Date.now().toString(36);
  }
  next();
});

// Index for efficient queries
eventSchema.index({ status: 1, date: 1 });
eventSchema.index({ category: 1, status: 1 });
eventSchema.index({ organizer: 1 });
eventSchema.index({ slug: 1 }, { unique: true, sparse: true });

const Event = mongoose.model('Event', eventSchema);

module.exports = Event;