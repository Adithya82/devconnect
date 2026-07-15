import { Server } from 'socket.io';
import Message from '../models/Message.js';
import User from '../models/User.js';

// Online users map: userId -> Set of socketId
const onlineUsers = new Map();

export const initSocket = (server) => {
  const io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      methods: ['GET', 'POST'],
      credentials: true
    }
  });

  io.on('connection', (socket) => {
    console.log(`Socket Connected: ${socket.id}`);

    // Register User
    socket.on('setup', (userData) => {
      if (!userData || !userData.id) return;
      
      socket.join(userData.id);
      
      if (!onlineUsers.has(userData.id)) {
        onlineUsers.set(userData.id, new Set());
      }
      onlineUsers.get(userData.id).add(socket.id);

      // Broadcast online status to everyone
      io.emit('user_online', userData.id);
      console.log(`User registered online: ${userData.id} (${onlineUsers.get(userData.id).size} connections)`);
    });

    // Check online users list
    socket.on('get_online_users', () => {
      socket.emit('online_users_list', Array.from(onlineUsers.keys()));
    });

    // Join Project Chat Room
    socket.on('join_project', (projectId) => {
      socket.join(projectId);
      console.log(`Socket ${socket.id} joined Project Room: ${projectId}`);
    });

    // Leave Project Room
    socket.on('leave_project', (projectId) => {
      socket.leave(projectId);
      console.log(`Socket ${socket.id} left Project Room: ${projectId}`);
    });

    // Typing Indicators
    socket.on('typing', ({ room, userName }) => {
      socket.in(room).emit('typing', { room, userName });
    });

    socket.on('stop_typing', ({ room }) => {
      socket.in(room).emit('stop_typing', { room });
    });

    // Send Message
    socket.on('new_message', async (messageData) => {
      const { senderId, recipientId, projectId, content } = messageData;
      if (!senderId || !content) return;

      try {
        // Persist message in database
        const message = await Message.create({
          sender: senderId,
          recipient: recipientId || null,
          project: projectId || null,
          content,
          readBy: [{ user: senderId }]
        });

        const populatedMsg = await Message.findById(message._id)
          .populate('sender', 'name profilePicture');

        if (projectId) {
          // Group room message broadcast
          socket.in(projectId).emit('message_received', populatedMsg);
        } else if (recipientId) {
          // Direct message transmission
          socket.in(recipientId).emit('message_received', populatedMsg);
          // Echo back to sender's other tabs
          socket.in(senderId).emit('message_received', populatedMsg);
        }
      } catch (err) {
        console.error('Error handling socket message:', err.message);
      }
    });

    // Read Receipt Notifier
    socket.on('mark_read', async ({ messageId, userId, roomId }) => {
      try {
        const msg = await Message.findById(messageId);
        if (msg && !msg.readBy.some(r => r.user.toString() === userId)) {
          msg.readBy.push({ user: userId });
          await msg.save();
          
          if (roomId) {
            socket.in(roomId).emit('message_read', { messageId, userId });
          } else if (msg.sender) {
            socket.in(msg.sender.toString()).emit('message_read', { messageId, userId });
          }
        }
      } catch (err) {
        console.error('Error marking message read:', err.message);
      }
    });

    // Relay notification trigger
    socket.on('send_notification', ({ recipientId, notification }) => {
      if (recipientId) {
        socket.in(recipientId).emit('notification_received', notification);
      }
    });

    // Handle Disconnection
    socket.on('disconnect', () => {
      console.log(`Socket Disconnected: ${socket.id}`);
      
      // Find and remove user reference
      for (const [userId, sockets] of onlineUsers.entries()) {
        if (sockets.has(socket.id)) {
          sockets.delete(socket.id);
          if (sockets.size === 0) {
            onlineUsers.delete(userId);
            io.emit('user_offline', userId);
            console.log(`User went offline: ${userId}`);
          }
          break;
        }
      }
    });
  });

  return io;
};
