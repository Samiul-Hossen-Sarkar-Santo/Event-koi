const express = require('express');
const mongoose = require('mongoose');
const Event = require('../models/Event');
const Category = require('../models/Category');
const AdminLog = require('../models/AdminLog');
const Report = require('../models/Report');
const multer = require('multer');
const path = require('path');
const router = express.Router();
const { uploadFile, deleteFile, getFileUrl } = require('../utils/storage');
const { sendSponsorInquiryNotification, sendQuestionResponseNotification } = require('../services/emailService');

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

// Middleware to check if user is authenticated
function isAuthenticated(req, res, next) {
  if (req.session && req.session.userId) {
    return next();
  }
  res.status(401).json({ message: 'Unauthorized: Please log in.' });
}

// Middleware to check if user is an organizer
function isOrganizer(req, res, next) {
  if (req.session && req.session.userId && req.session.userRole === 'organizer') {
    return next();
  }
  res.status(403).json({ message: 'Forbidden: Organizer access required.' });
}

// Middleware to check if user is an admin
function isAdmin(req, res, next) {
  if (req.session && req.session.userId && req.session.userRole === 'admin') {
    return next();
  }
  res.status(403).json({ message: 'Forbidden: Admin access required.' });
}

// Configure multer for memory storage (files processed via storage abstraction)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit for cover images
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

// Create a middleware that handles both file uploads and form data
const handleFormData = (req, res, next) => {
  upload.single('coverImage')(req, res, (err) => {
    if (err) {
      console.error('Multer error:', err);
      return res.status(400).json({ message: 'File upload error' });
    }
    next();
  });
};


// GET all events (active events only)
router.get('/', async (req, res) => {
  try {
    // Query for active events only (reactive moderation)
    const events = await Event.find({ status: 'active' })
      .populate('organizer', 'username name');
    res.status(200).json(events);
  } catch (err) {
    sendError(res, 500, 'Error fetching events', err);
  }
});

// GET organizer's own events
router.get('/my-events', isAuthenticated, isOrganizer, async (req, res) => {
  try {
    const organizerId = req.session.userId;
    const events = await Event.find({ 
      organizer: organizerId
    }).populate('organizer', 'username name email');
    
    const now = new Date();
    
    // Group events by status
    const groupedEvents = {
      active: events.filter(event => event.status === 'active' && new Date(event.date) >= now),
      past: events.filter(event => event.status === 'active' && new Date(event.date) < now),
      suspended: events.filter(event => event.status === 'suspended')
    };
    
    res.status(200).json(groupedEvents);
  } catch (err) {
    console.error('Error fetching organizer events:', err);
    sendError(res, 500, 'Error fetching your events', err);
  }
});

// GET organizer dashboard stats
router.get('/dashboard-stats', isAuthenticated, isOrganizer, async (req, res) => {
  try {
    const organizerId = req.session.userId;
    const events = await Event.find({ organizer: organizerId });
    
    const now = new Date();
    const totalEvents = events.length;
    const activeEvents = events.filter(event => 
      event.status === 'active' && new Date(event.date) >= now
    ).length;
    
    // Calculate total clicks (registration link clicks)
    const totalClicks = events.reduce((sum, event) => 
      sum + (event.clickTracking?.registrationClicks || 0), 0
    );
    
    // Calculate sponsor inquiries and questions
    const totalSponsorInquiries = events.reduce((sum, event) => 
      sum + (event.sponsorInquiries?.length || 0), 0
    );
    const totalQuestions = events.reduce((sum, event) => 
      sum + (event.questions?.length || 0), 0
    );
    
    res.status(200).json({
      totalEvents,
      activeEvents,
      totalClicks,
      totalSponsorInquiries,
      totalQuestions
    });
  } catch (err) {
    console.error('Error fetching dashboard stats:', err);
    sendError(res, 500, 'Error fetching dashboard stats', err);
  }
});

// GET sponsor inquiries for organizer's events
router.get('/sponsor-inquiries', isAuthenticated, isOrganizer, async (req, res) => {
  try {
    const organizerId = req.session.userId;
    const showArchived = req.query.showArchived === 'true';
    const events = await Event.find({ organizer: organizerId }).populate('organizer', 'username name');
    
    let allInquiries = [];
    events.forEach(event => {
      if (event.sponsorInquiries && event.sponsorInquiries.length > 0) {
        event.sponsorInquiries.forEach(inquiry => {
          // Filter: show archived only OR show non-archived only
          const isArchived = inquiry.status === 'archived';
          if (showArchived && !isArchived) return; // Toggle ON: skip non-archived
          if (!showArchived && isArchived) return;  // Toggle OFF: skip archived
          allInquiries.push({
            ...inquiry.toObject(),
            eventTitle: event.title,
            eventId: event._id
          });
        });
      }
    });
    
    // Sort by submission date, newest first
    allInquiries.sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
    
    res.status(200).json(allInquiries);
  } catch (err) {
    console.error('Error fetching sponsor inquiries:', err);
    sendError(res, 500, 'Error fetching sponsor inquiries', err);
  }
});

// GET questions for organizer's events
router.get('/questions', isAuthenticated, isOrganizer, async (req, res) => {
  try {
    const organizerId = req.session.userId;
    const showArchived = req.query.showArchived === 'true';
    const events = await Event.find({ organizer: organizerId }).populate('organizer', 'username name');
    
    let allQuestions = [];
    events.forEach(event => {
      if (event.questions && event.questions.length > 0) {
        event.questions.forEach(question => {
          // Filter: show archived only OR show non-archived only
          const isArchived = question.status === 'archived';
          if (showArchived && !isArchived) return; // Toggle ON: skip non-archived
          if (!showArchived && isArchived) return;  // Toggle OFF: skip archived
          allQuestions.push({
            ...question.toObject(),
            eventTitle: event.title,
            eventId: event._id
          });
        });
      }
    });
    
    // Sort by submission date, newest first
    allQuestions.sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
    
    res.status(200).json(allQuestions);
  } catch (err) {
    console.error('Error fetching questions:', err);
    sendError(res, 500, 'Error fetching questions', err);
  }
});

// GET analytics data for organizer dashboard charts
router.get('/analytics-data', isAuthenticated, isOrganizer, async (req, res) => {
  try {
    const organizerId = req.session.userId;
    const events = await Event.find({ organizer: organizerId });
    
    // Get current date for filtering
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    
    // Filter events by status
    const activeEvents = events.filter(event => event.status === 'active' && new Date(event.date) >= now);
    const pastEvents = events.filter(event => event.status === 'active' && new Date(event.date) < now);
    
    // Calculate events created over the last 6 months for chart
    const monthlyData = [];
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    for (let i = 5; i >= 0; i--) {
      const targetMonth = (currentMonth - i + 12) % 12;
      const targetYear = currentYear - (currentMonth - i < 0 ? 1 : 0);
      
      const eventsInMonth = events.filter(event => {
        const eventDate = new Date(event.createdAt || event.date);
        return eventDate.getMonth() === targetMonth && eventDate.getFullYear() === targetYear;
      });
      
      monthlyData.push({
        month: monthNames[targetMonth],
        events: eventsInMonth.length
      });
    }
    
    // Calculate events by category for pie chart
    const categoryData = {};
    events.filter(e => e.status === 'active').forEach(event => {
      const category = event.category || 'Other';
      categoryData[category] = (categoryData[category] || 0) + 1;
    });
    
    // Calculate total clicks (registration link clicks)
    const totalClicks = events.reduce((sum, event) => 
      sum + (event.clickTracking?.registrationClicks || 0), 0
    );
    
    // Calculate total views
    const totalViews = events.reduce((sum, event) => 
      sum + (event.viewCount || 0), 0
    );
    
    // Events created this month
    const monthlyEvents = events.filter(event => {
      const eventDate = new Date(event.createdAt || event.date);
      return eventDate.getMonth() === currentMonth && eventDate.getFullYear() === currentYear;
    }).length;
    
    // Generate real recent activity
    const recentActivity = [];
    
    // Recent event creation
    const recentEvents = events
      .sort((a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date))
      .slice(0, 2);
    
    recentEvents.forEach(event => {
      recentActivity.push({
        type: 'event_created',
        title: 'New event created',
        description: `${event.title}`,
        time: new Date(event.createdAt || event.date).toLocaleDateString(),
        icon: 'fas fa-plus'
      });
    });

    // Total views summary
    if (totalViews > 0) {
      recentActivity.push({
        type: 'views',
        title: `${totalViews} page views`,
        description: `Across all your events`,
        time: 'Updated now',
        icon: 'fas fa-eye'
      });
    }

    // Total clicks summary
    if (totalClicks > 0) {
      recentActivity.push({
        type: 'clicks',
        title: `${totalClicks} registration clicks`,
        description: `Across all your ${activeEvents.length} active events`,
        time: 'Updated now',
        icon: 'fas fa-mouse-pointer'
      });
    }

    // Dashboard update
    recentActivity.push({
      type: 'status_update',
      title: 'Dashboard updated',
      description: 'Analytics refreshed with latest data',
      time: new Date().toLocaleString(),
      icon: 'fas fa-chart-line'
    });

    res.status(200).json({
      totalEvents: events.length,
      activeEvents: activeEvents.length,
      totalClicks,
      totalViews,
      monthlyEvents,
      chartData: {
        eventsOverTime: monthlyData,
        eventsByCategory: Object.entries(categoryData).map(([category, count]) => ({
          category,
          count
        }))
      },
      recentActivity: recentActivity.slice(0, 5)
    });
  } catch (err) {
    console.error('Error fetching analytics data:', err);
    sendError(res, 500, 'Error fetching analytics data', err);
  }
});

// GET a single event by ID - MUST BE AFTER SPECIFIC ROUTES
router.get('/:id', async (req, res) => {
  try {
    const eventId = req.params.id;
    
    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      return res.status(400).json({ message: 'Invalid event ID format' });
    }
    
    const event = await Event.findById(eventId).populate('organizer', 'username name email');
    
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Ensure all required fields exist as arrays, even if empty
    const eventResponse = event.toObject();
    eventResponse.speakers = eventResponse.speakers || [];
    eventResponse.gallery = eventResponse.gallery || [];
    eventResponse.sponsors = eventResponse.sponsors || [];
    eventResponse.faqs = eventResponse.faqs || [];
    
    res.status(200).json(eventResponse);
  } catch (err) {
    console.error('Error fetching event:', err);
    sendError(res, 500, 'Error fetching event', err);
  }
});

// POST a new event (requires authentication) - Events go live immediately
router.post('/', isAuthenticated, handleFormData, async (req, res) => {
  try {
    // Validate required fields (removed registrationMethod - external only now)
    const requiredFields = ['title', 'description', 'category', 'date', 'time', 'location'];
    for (const field of requiredFields) {
      if (!req.body[field] || req.body[field].trim() === '') {
        return res.status(400).json({ message: `${field} is required` });
      }
    }

    let categoryToUse = req.body.category;

    // Handle custom categories (simplified - just use the category name)
    if (req.body.category === 'other' && req.body.customCategory) {
      const customCategoryName = req.body.customCategory.trim();
      
      // Check if the custom category already exists
      let existingCategory = await Category.findOne({ 
        name: { $regex: new RegExp(`^${customCategoryName}$`, 'i') }
      });

      if (!existingCategory) {
        // Create new category (auto-approved for simplicity)
        const newCategory = new Category({
          name: customCategoryName,
          description: `Category suggested by organizer for event: ${req.body.title}`,
          suggestedBy: req.session.userId,
          status: 'approved',
          isActive: true
        });
        await newCategory.save();
      }
      
      categoryToUse = customCategoryName;
    }

    const eventData = {
      title: req.body.title,
      description: req.body.description,
      category: categoryToUse,
      date: req.body.date,
      time: req.body.time,
      location: req.body.location,
      registrationDeadline: req.body.registrationDeadline || null,
      prizeInfo: req.body.prizeInfo || '',
      rules: req.body.rules || '',
      externalRegistrationUrl: req.body.externalRegistrationUrl || null,
      organizer: req.session.userId,
      coverImage: null,
      status: 'active' // Events go live immediately
    };

    // Handle cover image upload via storage abstraction
    if (req.file) {
      try {
        const uploadResult = await uploadFile(req.file, 'events');
        eventData.coverImage = uploadResult.url || uploadResult.filename;
      } catch (uploadError) {
        console.error('Error uploading cover image:', uploadError);
        // Continue without image rather than failing the entire request
      }
    }

    const newEvent = new Event(eventData);
    await newEvent.save();

    res.status(201).json(newEvent);
  } catch (err) {
    console.error('Error creating event:', err);
    sendError(res, 500, 'Error creating event', err);
  }
});

// POST sponsor inquiry for an event
router.post('/:id/sponsor-inquiry', async (req, res) => {
  try {
    const eventId = req.params.id;
    const { company, contact, email, message } = req.body;

    // Validate required fields
    if (!company || !contact || !email || !message) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Add the sponsor inquiry to the event
    event.sponsorInquiries.push({
      company,
      contact,
      email,
      message
    });

    await event.save();
    res.status(201).json({ message: 'Sponsor inquiry submitted successfully' });
  } catch (err) {
    console.error('Error submitting sponsor inquiry:', err);
    sendError(res, 500, 'Error submitting sponsor inquiry', err);
  }
});

// POST question for an event
router.post('/:id/question', async (req, res) => {
  try {
    const eventId = req.params.id;
    const { name, email, question } = req.body;

    // Validate required fields
    if (!name || !email || !question) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Add the question to the event
    event.questions.push({
      name,
      email,
      question
    });

    await event.save();
    res.status(201).json({ message: 'Question submitted successfully' });
  } catch (err) {
    console.error('Error submitting question:', err);
    sendError(res, 500, 'Error submitting question', err);
  }
});

// GET public Q&A for an event (only answered and marked as public)
router.get('/:eventId/public-qna', async (req, res) => {
  try {
    const { eventId } = req.params;
    
    const event = await Event.findById(eventId).select('questions title');
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Filter to only public, answered questions
    const publicQuestions = event.questions
      .filter(q => q.isPublic && q.status === 'answered' && q.answer)
      .map(q => ({
        _id: q._id,
        question: q.question,
        answer: q.answer,
        askedBy: q.name.charAt(0).toUpperCase() + '***', // Partially anonymize the name
        answeredAt: q.answeredAt,
        editHistory: q.editHistory || []
      }))
      .sort((a, b) => new Date(b.answeredAt) - new Date(a.answeredAt));

    res.status(200).json({
      eventTitle: event.title,
      questions: publicQuestions,
      count: publicQuestions.length
    });
  } catch (err) {
    console.error('Error fetching public Q&A:', err);
    sendError(res, 500, 'Error fetching public Q&A', err);
  }
});

// PUT mark question as answered (with optional response)
router.put('/questions/:questionId/answered', isAuthenticated, isOrganizer, async (req, res) => {
  try {
    const { questionId } = req.params;
    const answer = req.body?.answer; // Optional answer text - req.body may be undefined
    const organizerId = req.session.userId;
    
    console.log('[Question] Marking as answered:', { questionId, organizerId });

    // Find the event containing this question that belongs to this organizer
    // Convert organizerId to ObjectId for proper comparison
    const mongoose = require('mongoose');
    const orgId = new mongoose.Types.ObjectId(organizerId);
    
    const event = await Event.findOne({
      organizer: orgId,
      'questions._id': questionId
    });

    if (!event) {
      return res.status(404).json({ message: 'Question not found or unauthorized' });
    }

    // Find and update the question
    const question = event.questions.id(questionId);
    if (!question) {
      return res.status(404).json({ message: 'Question not found' });
    }

    question.status = 'answered';
    question.answeredAt = new Date();
    
    // If an answer was provided, save it
    if (answer && answer.trim()) {
      const newAnswer = answer.trim();
      
      // If there was a previous answer, save it to edit history
      if (question.answer && question.answer !== newAnswer) {
        if (!question.editHistory) {
          question.editHistory = [];
        }
        question.editHistory.push({
          previousAnswer: question.answer,
          editedAt: new Date()
        });
      }
      
      question.answer = newAnswer;
      
      // Send email notification if question has an email
      if (question.email) {
        try {
          await sendQuestionResponseNotification(question, event, newAnswer);
          console.log(`[Question] Email notification sent to ${question.email}`);
        } catch (emailErr) {
          console.error('[Question] Failed to send email notification:', emailErr.message);
        }
      }
    }
    
    await event.save();

    res.status(200).json({ message: 'Question marked as answered', question });
  } catch (err) {
    console.error('Error marking question as answered:', err);
    sendError(res, 500, 'Error updating question', err);
  }
});

// PUT mark question as unanswered (revert to pending)
router.put('/questions/:questionId/unanswered', isAuthenticated, isOrganizer, async (req, res) => {
  try {
    const { questionId } = req.params;
    const organizerId = req.session.userId;
    const mongoose = require('mongoose');
    const orgId = new mongoose.Types.ObjectId(organizerId);

    const event = await Event.findOne({
      organizer: orgId,
      'questions._id': questionId
    });

    if (!event) {
      return res.status(404).json({ message: 'Question not found or unauthorized' });
    }

    const question = event.questions.id(questionId);
    if (!question) {
      return res.status(404).json({ message: 'Question not found' });
    }

    question.status = 'pending';
    question.answeredAt = null;
    await event.save();

    res.status(200).json({ message: 'Question marked as unanswered', question });
  } catch (err) {
    console.error('Error marking question as unanswered:', err);
    sendError(res, 500, 'Error updating question', err);
  }
});

// PUT archive question
router.put('/questions/:questionId/archive', isAuthenticated, isOrganizer, async (req, res) => {
  try {
    const { questionId } = req.params;
    const organizerId = req.session.userId;
    const mongoose = require('mongoose');
    const orgId = new mongoose.Types.ObjectId(organizerId);

    const event = await Event.findOne({
      organizer: orgId,
      'questions._id': questionId
    });

    if (!event) {
      return res.status(404).json({ message: 'Question not found or unauthorized' });
    }

    const question = event.questions.id(questionId);
    if (!question) {
      return res.status(404).json({ message: 'Question not found' });
    }

    question.status = 'archived';
    await event.save();

    res.status(200).json({ message: 'Question archived', question });
  } catch (err) {
    console.error('Error archiving question:', err);
    sendError(res, 500, 'Error archiving question', err);
  }
});

// PUT toggle question public visibility
router.put('/questions/:questionId/toggle-public', isAuthenticated, isOrganizer, async (req, res) => {
  try {
    const { questionId } = req.params;
    const { isPublic } = req.body;
    const organizerId = req.session.userId;
    const mongoose = require('mongoose');
    const orgId = new mongoose.Types.ObjectId(organizerId);

    const event = await Event.findOne({
      organizer: orgId,
      'questions._id': questionId
    });

    if (!event) {
      return res.status(404).json({ message: 'Question not found or unauthorized' });
    }

    const question = event.questions.id(questionId);
    if (!question) {
      return res.status(404).json({ message: 'Question not found' });
    }

    // Only answered questions can be made public
    if (isPublic && question.status !== 'answered') {
      return res.status(400).json({ message: 'Only answered questions can be made public' });
    }

    question.isPublic = isPublic;
    await event.save();

    res.status(200).json({ 
      message: isPublic ? 'Question is now public' : 'Question is now private', 
      question 
    });
  } catch (err) {
    console.error('Error toggling question visibility:', err);
    sendError(res, 500, 'Error updating question visibility', err);
  }
});

// PUT update sponsor inquiry status
router.put('/sponsor-inquiries/:inquiryId/status', isAuthenticated, isOrganizer, async (req, res) => {
  try {
    const { inquiryId } = req.params;
    const { status } = req.body;
    const organizerId = req.session.userId;

    // Validate status
    const validStatuses = ['pending', 'contacted', 'approved', 'rejected'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid status. Must be one of: ' + validStatuses.join(', ') });
    }

    const event = await Event.findOne({
      organizer: organizerId,
      'sponsorInquiries._id': inquiryId
    });

    if (!event) {
      return res.status(404).json({ message: 'Sponsor inquiry not found or unauthorized' });
    }

    const inquiry = event.sponsorInquiries.id(inquiryId);
    if (!inquiry) {
      return res.status(404).json({ message: 'Sponsor inquiry not found' });
    }

    const previousStatus = inquiry.status;
    inquiry.status = status;
    await event.save();

    // Send email notification for status changes (contacted, approved, rejected)
    if (inquiry.email && ['contacted', 'approved', 'rejected'].includes(status) && previousStatus !== status) {
      try {
        await sendSponsorInquiryNotification(inquiry, event, status);
        console.log(`[Sponsor Inquiry] Email notification sent to ${inquiry.email} for status: ${status}`);
      } catch (emailErr) {
        console.error('[Sponsor Inquiry] Failed to send email notification:', emailErr.message);
        // Don't fail the request if email fails
      }
    }

    res.status(200).json({ message: `Sponsor inquiry marked as ${status}`, inquiry });
  } catch (err) {
    console.error('Error updating sponsor inquiry status:', err);
    sendError(res, 500, 'Error updating sponsor inquiry', err);
  }
});

// PUT archive sponsor inquiry
router.put('/sponsor-inquiries/:inquiryId/archive', isAuthenticated, isOrganizer, async (req, res) => {
  try {
    const { inquiryId } = req.params;
    const organizerId = req.session.userId;

    const event = await Event.findOne({
      organizer: organizerId,
      'sponsorInquiries._id': inquiryId
    });

    if (!event) {
      return res.status(404).json({ message: 'Sponsor inquiry not found or unauthorized' });
    }

    const inquiry = event.sponsorInquiries.id(inquiryId);
    if (!inquiry) {
      return res.status(404).json({ message: 'Sponsor inquiry not found' });
    }

    inquiry.status = 'archived';
    await event.save();

    res.status(200).json({ message: 'Sponsor inquiry archived', inquiry });
  } catch (err) {
    console.error('Error archiving sponsor inquiry:', err);
    sendError(res, 500, 'Error archiving sponsor inquiry', err);
  }
});

// UPDATE event (for organizers to edit their own events) - Direct update, no approval needed
router.put('/:id', isAuthenticated, isOrganizer, handleFormData, async (req, res) => {
  try {
    const eventId = req.params.id;
    const organizerId = req.session.userId;
    
    // Validate MongoDB ObjectId format
    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      return res.status(400).json({ message: 'Invalid event ID format' });
    }
    
    // Find event and verify ownership
    const event = await Event.findOne({ _id: eventId, organizer: organizerId });
    if (!event) {
      return res.status(404).json({ message: 'Event not found or you do not have permission to edit this event' });
    }
    
    // Parse JSON fields from FormData if they exist
    let contactInfo = event.contactInfo;
    let speakers = event.speakers;
    let faqs = event.faqs;
    let sponsors = event.sponsors;
    
    try {
      if (req.body.contactInfo) {
        contactInfo = JSON.parse(req.body.contactInfo);
      }
      if (req.body.speakers_json) {
        speakers = JSON.parse(req.body.speakers_json);
      }
      if (req.body.faqs_json) {
        faqs = JSON.parse(req.body.faqs_json);
      }
      if (req.body.sponsors_json) {
        sponsors = JSON.parse(req.body.sponsors_json);
      }
    } catch (parseError) {
      console.error('Error parsing JSON fields:', parseError);
      return res.status(400).json({ message: 'Invalid JSON in form data', error: parseError.message });
    }
    
    // Prepare the update data
    const updateData = {
      title: req.body.title || event.title,
      description: req.body.description || event.description,
      category: req.body.category || event.category,
      date: req.body.date || event.date,
      time: req.body.time || event.time,
      location: req.body.location || event.location,
      registrationDeadline: req.body.registrationDeadline || event.registrationDeadline,
      prizeInfo: req.body.prizeInfo || event.prizeInfo,
      rules: req.body.rules || event.rules,
      externalRegistrationUrl: req.body.externalRegistrationUrl || event.externalRegistrationUrl,
      contactInfo: contactInfo,
      speakers: speakers,
      faqs: faqs,
      sponsors: sponsors,
      schedule: req.body.schedule || event.schedule
    };
    
    // Handle cover image if new one is uploaded
    if (req.file) {
      try {
        // Delete old cover image if it exists
        if (event.coverImage) {
          await deleteFile(event.coverImage, 'events');
        }
        const uploadResult = await uploadFile(req.file, 'events');
        updateData.coverImage = uploadResult.url || uploadResult.filename;
      } catch (uploadError) {
        console.error('Error uploading cover image:', uploadError);
        // Keep existing image on upload failure
      }
    }
    
    // Update the event directly (no approval workflow)
    const updatedEvent = await Event.findByIdAndUpdate(
      eventId,
      { $set: updateData },
      { new: true, runValidators: true }
    ).populate('organizer', 'username name email');
    
    res.status(200).json({ 
      message: 'Event updated successfully',
      event: updatedEvent
    });
  } catch (err) {
    console.error('Error updating event:', err);
    sendError(res, 500, 'Error updating event', err);
  }
});

// GET /events/organizer/my-events - Get organizer's events with status info
router.get('/organizer/my-events', isAuthenticated, isOrganizer, async (req, res) => {
  try {
    const organizerId = req.session.userId;
    const { status, page = 1, limit = 10 } = req.query;
    
    let query = { organizer: organizerId };
    if (status && status !== 'all') {
      query.status = status;
    }
    
    const events = await Event.find(query)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .select('title description category date time location status suspensionReason createdAt clickTracking');
    
    const total = await Event.countDocuments(query);
    
    res.json({
      events,
      pagination: {
        current: Number(page),
        total: Math.ceil(total / limit),
        count: events.length,
        totalEvents: total
      }
    });
    
  } catch (error) {
    console.error('Error fetching organizer events:', error);
    sendError(res, 500, 'Error fetching events', error);
  }
});

// DELETE event - organizers can delete their own events directly
router.delete('/:eventId', isAuthenticated, isOrganizer, async (req, res) => {
  try {
    const { eventId } = req.params;
    const organizerId = req.session.userId;
    
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }
    
    // Check if user is the organizer
    if (event.organizer.toString() !== organizerId) {
      return res.status(403).json({ message: 'Forbidden: You can only delete your own events' });
    }
    
    // Delete cover image if exists
    if (event.coverImage) {
      try {
        await deleteFile(event.coverImage, 'events');
      } catch (err) {
        console.error('Error deleting event cover image:', err);
      }
    }
    
    await Event.findByIdAndDelete(eventId);
    
    res.json({ 
      message: 'Event deleted successfully'
    });
    
  } catch (error) {
    console.error('Error deleting event:', error);
    sendError(res, 500, 'Error deleting event', error);
  }
});

// GET all events for admin (includes all statuses)
router.get('/admin/all-events', isAuthenticated, isAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 20, status = 'all', search = '' } = req.query;
    
    let query = {};
    if (status !== 'all') {
      query.status = status;
    }
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { category: { $regex: search, $options: 'i' } }
      ];
    }
    
    const events = await Event.find(query)
      .populate('organizer', 'username name email')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);
    
    const total = await Event.countDocuments(query);
    
    // Group by status for summary
    const statusCounts = {
      active: await Event.countDocuments({ status: 'active' }),
      suspended: await Event.countDocuments({ status: 'suspended' }),
      removed: await Event.countDocuments({ status: 'removed' })
    };
    
    res.status(200).json({
      events,
      statusCounts,
      pagination: {
        current: Number(page),
        total: Math.ceil(total / limit),
        count: events.length,
        totalEvents: total
      }
    });
  } catch (err) {
    console.error('Error fetching all events:', err);
    sendError(res, 500, 'Error fetching events', err);
  }
});

// PUT suspend event (admin only) - reactive moderation
router.put('/admin/:id/suspend', isAuthenticated, isAdmin, async (req, res) => {
  try {
    const eventId = req.params.id;
    const { reason } = req.body;
    const adminId = req.session.userId;

    if (!reason) {
      return res.status(400).json({ message: 'Suspension reason is required' });
    }

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    event.status = 'suspended';
    event.suspensionReason = reason;
    event.suspendedBy = adminId;
    event.suspendedAt = new Date();
    
    await event.save();

    // Log the action
    const logEntry = new AdminLog({
      adminId: adminId,
      action: 'event_suspended',
      targetType: 'Event',
      targetId: eventId,
      details: {
        reason: reason,
        additionalNotes: `Event "${event.title}" suspended`
      }
    });
    await logEntry.save();

    res.status(200).json({ 
      message: 'Event suspended successfully',
      event
    });
  } catch (err) {
    console.error('Error suspending event:', err);
    sendError(res, 500, 'Error suspending event', err);
  }
});

// PUT unsuspend/reactivate event (admin only)
router.put('/admin/:id/unsuspend', isAuthenticated, isAdmin, async (req, res) => {
  try {
    const eventId = req.params.id;
    const adminId = req.session.userId;

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    if (event.status !== 'suspended') {
      return res.status(400).json({ message: 'Event is not suspended' });
    }

    event.status = 'active';
    event.suspensionReason = null;
    event.suspendedBy = null;
    event.suspendedAt = null;
    
    await event.save();

    // Log the action
    const logEntry = new AdminLog({
      adminId: adminId,
      action: 'event_unsuspended',
      targetType: 'Event',
      targetId: eventId,
      details: {
        additionalNotes: `Event "${event.title}" reactivated`
      }
    });
    await logEntry.save();

    res.status(200).json({ 
      message: 'Event reactivated successfully',
      event
    });
  } catch (err) {
    console.error('Error unsuspending event:', err);
    sendError(res, 500, 'Error unsuspending event', err);
  }
});

// DELETE admin remove event permanently (admin only)
router.delete('/admin/:id', isAuthenticated, isAdmin, async (req, res) => {
  try {
    const eventId = req.params.id;
    const adminId = req.session.userId;
    const { reason } = req.body;

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Delete cover image if exists
    if (event.coverImage) {
      try {
        await deleteFile(event.coverImage, 'events');
      } catch (err) {
        console.error('Error deleting event cover image:', err);
      }
    }

    await Event.findByIdAndDelete(eventId);

    // Log the action
    const logEntry = new AdminLog({
      adminId: adminId,
      action: 'event_removed',
      targetType: 'Event',
      targetId: eventId,
      details: {
        reason: reason || 'Admin action',
        additionalNotes: `Event "${event.title}" permanently removed`
      }
    });
    await logEntry.save();

    res.status(200).json({ 
      message: 'Event permanently removed'
    });
  } catch (err) {
    console.error('Error removing event:', err);
    sendError(res, 500, 'Error removing event', err);
  }
});

// GET admin dashboard stats
router.get('/admin/dashboard-stats', isAuthenticated, isAdmin, async (req, res) => {
  try {
    const totalEvents = await Event.countDocuments();
    const activeEvents = await Event.countDocuments({ status: 'active' });
    const suspendedEvents = await Event.countDocuments({ status: 'suspended' });
    
    // Get total clicks across all events
    const events = await Event.find({ status: 'active' });
    const totalClicks = events.reduce((sum, event) => 
      sum + (event.clickTracking?.totalClicks || 0), 0
    );
    
    // Get pending reports count
    const pendingReports = await Report.countDocuments({ status: 'pending' });
    
    res.status(200).json({
      totalEvents,
      activeEvents,
      suspendedEvents,
      totalClicks,
      pendingReports
    });
  } catch (err) {
    console.error('Error fetching admin dashboard stats:', err);
    sendError(res, 500, 'Error fetching dashboard stats', err);
  }
});

// POST track page view (for analytics)
router.post('/:id/track-view', async (req, res) => {
  try {
    const eventId = req.params.id;
    
    await Event.findByIdAndUpdate(
      eventId,
      { $inc: { viewCount: 1 } }
    );
    
    res.status(200).json({ message: 'View tracked' });
  } catch (err) {
    console.error('Error tracking view:', err);
    res.status(200).json({ message: 'OK' }); // Don't fail on tracking errors
  }
});

// POST track registration click (for external links)
router.post('/:id/track-click', async (req, res) => {
  try {
    const eventId = req.params.id;
    const { type = 'registration' } = req.body;
    
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }
    
    // Initialize clickTracking if not exists
    if (!event.clickTracking) {
      event.clickTracking = { totalClicks: 0, registrationClicks: 0 };
    }
    
    event.clickTracking.totalClicks += 1;
    if (type === 'registration') {
      event.clickTracking.registrationClicks += 1;
    }
    event.clickTracking.lastClickAt = new Date();
    
    await event.save();
    
    res.status(200).json({ message: 'Click tracked' });
  } catch (err) {
    console.error('Error tracking click:', err);
    res.status(200).json({ message: 'OK' }); // Don't fail silently
  }
});

// Report Event
router.post('/report', isAuthenticated, async (req, res) => {
  try {
    const { eventId, reason, details, reporterEmail } = req.body;
    
    if (!eventId || !reason) {
      return res.status(400).json({ 
        message: 'Event ID and reason are required.' 
      });
    }

    // Check if event exists
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ 
        message: 'Event not found.' 
      });
    }

    // Map frontend reasons to backend categories
    const reasonMapping = {
      'inappropriate_content': 'inappropriate_content',
      'misleading_information': 'fake_information',
      'spam': 'spam',
      'scam': 'spam', // Treat scam as spam for now
      'copyright_violation': 'copyright_violation',
      'other': 'other'
    };

    const category = reasonMapping[reason] || 'other';

    // Create the report
    const newReport = new Report({
      reportType: 'event',
      reportedBy: req.session.userId, // Now guaranteed to exist due to isAuthenticated middleware
      reportedEntity: eventId,
      reportedEntityModel: 'Event',
      reason: reason,
      description: details || 'No additional details provided',
      category: category,
      status: 'pending',
      priority: reason === 'scam' || reason === 'inappropriate_content' ? 'high' : 'medium'
    });

    // Add reporter email to admin notes if provided
    if (reporterEmail) {
      newReport.adminNotes = `Reporter email: ${reporterEmail}`;
    }

    await newReport.save();

    res.status(200).json({ 
      message: 'Report submitted successfully', 
      reportId: newReport._id 
    });

  } catch (error) {
    console.error('Error submitting event report:', error);
    res.status(500).json({ 
      message: 'Internal server error while submitting report' 
    });
  }
});

module.exports = router;
