const session = require('express-session');
const MongoStore = require('connect-mongo').default || require('connect-mongo');

/**
 * Create session middleware configuration
 * @returns {Function} Express session middleware
 */
const createSessionMiddleware = () => {
  const isProduction = process.env.NODE_ENV === 'production';
  
  return session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
      mongoUrl: process.env.MONGODB_URI,
      ttl: 24 * 60 * 60, // 1 day
      autoRemove: 'native'
    }),
    cookie: {
      secure: isProduction, // HTTPS only in production
      httpOnly: true, // Prevent XSS access to cookie
      sameSite: 'strict', // CSRF protection
      maxAge: 24 * 60 * 60 * 1000 // 1 day
    }
  });
};

module.exports = { createSessionMiddleware };
