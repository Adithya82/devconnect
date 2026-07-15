import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  messages: [],
  recentChats: [],
  activeChatPartner: null, // contact object or projectId
  typingUsers: {}, // room -> userName (or boolean)
  loading: false,
};

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    setMessages: (state, action) => {
      state.messages = action.payload;
    },
    addMessage: (state, action) => {
      state.messages.push(action.payload);
      
      // Update message details inside recentChats logs list
      const msg = action.payload;
      const otherUser = msg.recipient ? msg.recipient : null;
      if (otherUser) {
        const contactId = otherUser._id;
        const chatIdx = state.recentChats.findIndex(c => c.contact._id === contactId);
        if (chatIdx !== -1) {
          state.recentChats[chatIdx].lastMessage = msg.content;
          state.recentChats[chatIdx].createdAt = msg.createdAt;
        }
      }
    },
    setRecentChats: (state, action) => {
      state.recentChats = action.payload;
    },
    setActiveChatPartner: (state, action) => {
      state.activeChatPartner = action.payload;
    },
    setTyping: (state, action) => {
      const { room, userName, isTyping } = action.payload;
      if (isTyping) {
        state.typingUsers[room] = userName;
      } else {
        delete state.typingUsers[room];
      }
    },
    markMsgReadLocal: (state, action) => {
      const { messageId, userId } = action.payload;
      const msg = state.messages.find(m => m._id === messageId);
      if (msg && !msg.readBy.some(r => r.user === userId)) {
        msg.readBy.push({ user: userId, readAt: new Date().toISOString() });
      }
    }
  },
});

export const {
  setMessages,
  addMessage,
  setRecentChats,
  setActiveChatPartner,
  setTyping,
  markMsgReadLocal
} = chatSlice.actions;

export default chatSlice.reducer;
