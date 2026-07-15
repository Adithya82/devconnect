import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice.js';
import projectReducer from './slices/projectSlice.js';
import taskReducer from './slices/taskSlice.js';
import chatReducer from './slices/chatSlice.js';
import notificationReducer from './slices/notificationSlice.js';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    projects: projectReducer,
    tasks: taskReducer,
    chat: chatReducer,
    notifications: notificationReducer,
  },
});

export default store;
