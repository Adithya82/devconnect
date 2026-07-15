import http from 'http';
import app from './app.js';
import connectDB from './config/db.js';
import { initSocket } from './sockets/socketService.js';
import dotenv from 'dotenv';

dotenv.config();

// Connect to MongoDB
connectDB();

// Create HTTP Server
const server = http.createServer(app);

// Bind Socket.io Server
const io = initSocket(server);

const PORT = process.env.PORT || 5000;

// Listen
server.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err, promise) => {
  console.error(`Error: ${err.message}`);
  // Close server & exit process
  server.close(() => process.exit(1));
});
