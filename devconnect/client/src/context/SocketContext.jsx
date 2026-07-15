import React, { createContext, useContext, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { io } from 'socket.io-client';
import { addMessage, setTyping, markMsgReadLocal } from '../redux/slices/chatSlice.js';
import { addNotification } from '../redux/slices/notificationSlice.js';

const SocketContext = createContext(null);

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const dispatch = useDispatch();
  const { user, isAuthenticated } = useSelector((state) => state.auth);

  useEffect(() => {
    if (!isAuthenticated || !user) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
      }
      return;
    }

    const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
    const newSocket = io(socketUrl, {
      withCredentials: true,
      autoConnect: true
    });

    newSocket.on('connect', () => {
      console.log('Socket client connected:', newSocket.id);
      newSocket.emit('setup', { id: user.id, name: user.name });
    });

    // Real-time Event Listeners
    newSocket.on('message_received', (message) => {
      dispatch(addMessage(message));
    });

    newSocket.on('typing', ({ room, userName }) => {
      dispatch(setTyping({ room, userName, isTyping: true }));
    });

    newSocket.on('stop_typing', ({ room }) => {
      dispatch(setTyping({ room, isTyping: false }));
    });

    newSocket.on('message_read', ({ messageId, userId }) => {
      dispatch(markMsgReadLocal({ messageId, userId }));
    });

    newSocket.on('notification_received', (notification) => {
      dispatch(addNotification(notification));
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [isAuthenticated, user, dispatch]);

  return (
    <SocketContext.Provider value={socket}>
      {children}
    </SocketContext.Provider>
  );
};
