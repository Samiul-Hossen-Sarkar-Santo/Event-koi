require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const path = require('path');

// Config imports
const { connectDB } = require('./config/database');
const { createSessionMiddleware } = require('./config/session');
const { initCloudinary } = require('./config/cloudinary');

// Middleware imports
const { 
  generalLimiter, 
  authLimiter 
} = require('./routes/middleware/rateLimiter');
const { errorHandler, notFoundHandler } = require('./routes/middleware/errorHandler');

// Route imports
const authRoutes = require('./routes/auth');
const eventRoutes = require('./routes/events');
const userRoutes = require('./routes/users');
const adminRoutes = require('./routes/admin');
const categoryRoutes = require('./routes/categories');

const app = express();
const port = process.env.PORT || 3000;
const isProduction = process.env.NODE_ENV === 'production';

// Trust proxy for rate limiting behind reverse proxy (nginx, Cloudflare, etc.)
// Set to true in production when behind one proxy, or number of proxies
if (isProduction) {
  app.set('trust proxy', 1);
}

// ===========================================
// Environment Validation
// ===========================================
const requiredEnvVars = ['MONGODB_URI', 'SESSION_SECRET'];
const missingEnvVars = requiredEnvVars.filter(envVar => !process.env[envVar]);
if (missingEnvVars.length > 0) {
  console.error(`Missing required environment variables: ${missingEnvVars.join(', ')}`);
  console.error('Please check your .env file');
  process.exit(1);
}

// ===========================================
// Database & External Services
// ===========================================
connectDB();
initCloudinary();

// ===========================================
// Security Middleware
// ===========================================
app.use(helmet({
  contentSecurityPolicy: isProduction ? undefined : false,
  crossOriginEmbedderPolicy: false
}));

// CORS Configuration
const allowedOrigins = [
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  process.env.DOMAIN
].filter(Boolean);

app.use(cors({
  origin: function(origin, callback) {
    if (!origin) return callback(null, true);
    if (allowedOrigins.indexOf(origin) !== -1) {
      return callback(null, true);
    }
    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true
}));

// Rate Limiting
app.use('/api', generalLimiter);

// ===========================================
// Body Parsing
// ===========================================
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ===========================================
// NoSQL Injection Prevention
// ===========================================
const sanitizeObject = (obj) => {
  if (obj === null || typeof obj !== 'object') return obj;
  for (const key in obj) {
    if (key.startsWith('$')) {
      delete obj[key];
    } else if (typeof obj[key] === 'object') {
      sanitizeObject(obj[key]);
    }
  }
  return obj;
};

app.use((req, res, next) => {
  if (req.body) sanitizeObject(req.body);
  if (req.params) sanitizeObject(req.params);
  if (req.query) sanitizeObject(req.query);
  next();
});

// ===========================================
// Session
// ===========================================
app.use(createSessionMiddleware());

// ===========================================
// Static Files
// ===========================================
const uploadPath = process.env.UPLOAD_PATH || path.join(__dirname, 'uploads');
app.use(express.static(path.join(__dirname)));
app.use(express.static(path.join(__dirname, 'css')));
app.use('/uploads', express.static(uploadPath));

// ===========================================
// Routes
// ===========================================
app.use('/auth', authLimiter, authRoutes);
app.use('/events', eventRoutes);
app.use('/users', userRoutes);
app.use('/admin', adminRoutes);
app.use('/categories', categoryRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ success: true, status: 'ok', timestamp: Date.now() });
});

// Sitemap.xml - Dynamic sitemap generation
app.get('/sitemap.xml', async (req, res) => {
  try {
    const Event = require('./models/Event');
    const baseUrl = process.env.DOMAIN || 'https://eventkoi.com';
    
    // Get all active events
    const events = await Event.find({ status: 'active' })
      .select('slug updatedAt')
      .lean();
    
    let sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${baseUrl}/</loc>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${baseUrl}/events.html</loc>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
  </url>`;
    
    // Add each event
    events.forEach(event => {
      const eventUrl = event.slug 
        ? `${baseUrl}/event/${event.slug}`
        : `${baseUrl}/event_page.html?id=${event._id}`;
      const lastmod = event.updatedAt 
        ? new Date(event.updatedAt).toISOString().split('T')[0]
        : new Date().toISOString().split('T')[0];
      
      sitemap += `
  <url>
    <loc>${eventUrl}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`;
    });
    
    sitemap += '\n</urlset>';
    
    res.set('Content-Type', 'application/xml');
    res.send(sitemap);
  } catch (error) {
    console.error('Error generating sitemap:', error);
    res.status(500).send('Error generating sitemap');
  }
});

// ===========================================
// Error Handling
// ===========================================
app.use(errorHandler);
app.use(notFoundHandler);

// ===========================================
// Start Server
// ===========================================
app.listen(port, () => {
  console.log(`Server running on port ${port} in ${process.env.NODE_ENV || 'development'} mode`);
});

module.exports = app;