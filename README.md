# Event Koi

Event Koi is an event management platform for discovering, creating, and moderating events.  
This project uses a Node.js + Express backend with MongoDB (Mongoose), plus static frontend pages.

## Tech Stack
- Backend: Node.js, Express
- Database: MongoDB with Mongoose
- Session Store: connect-mongo
- Frontend: HTML, CSS, vanilla JavaScript

## Prerequisites
- Node.js 14+
- MongoDB (local instance or MongoDB Atlas)
- npm

## Quick Start
1. Clone the repository:
```bash
git clone https://github.com/yourusername/event-koi.git
cd event-koi
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` in the project root:
```env
NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb://localhost:27017/event-koi
SESSION_SECRET=replace-with-a-strong-random-secret

ADMIN_INVITE_CODE=replace-with-secure-code
ADMIN_SECURITY_CODE=replace-with-secure-code

STORAGE_PROVIDER=local
UPLOAD_PATH=./uploads
DOMAIN=http://localhost:3000
```

4. Start the app:
```bash
npm start
```

For auto-reload in development:
```bash
npm run dev
```

## Project Structure
- `server.js`: application entry point
- `config/`: app configuration (database, session, cloudinary)
- `models/`: Mongoose models
- `routes/`: Express routes and middleware
- `services/`: business logic
- `js/`, `css/`, `*.html`: frontend assets
- `uploads/`: uploaded files

## Notes
- The app requires `MONGODB_URI` and `SESSION_SECRET` to start.
- In production, set secure values for all secrets and use a production-grade MongoDB deployment.

## License
ISC
