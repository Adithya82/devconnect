import React, { useState, useEffect, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Send, Smile, Paperclip, Loader2 } from 'lucide-react';
import { useSocket } from '../../context/SocketContext.jsx';
import api from '../../services/api.js';
import { setMessages, addMessage } from '../../redux/slices/chatSlice.js';

const ChatContainer = ({ projectId, recipientId }) => {
  const dispatch = useDispatch();
  const socket = useSocket();
  const messagesEndRef = useRef(null);

  const currentUser = useSelector((state) => state.auth.user);
  const { messages, typingUsers } = useSelector((state) => state.chat);

  const [text, setText] = useState('');
  const [typing, setTyping] = useState(false);
  const [typingTimeout, setTypingTimeout] = useState(null);

  const activeRoom = projectId ? projectId : recipientId;

  // Fetch Message history
  useEffect(() => {
    const fetchChatHistory = async () => {
      try {
        const endpoint = projectId
          ? `/chat/project/${projectId}`
          : `/chat/direct/${recipientId}`;
        const res = await api.get(endpoint);
        dispatch(setMessages(res.data.data));
      } catch (err) {
        console.error('Error fetching chat history:', err);
      }
    };

    fetchChatHistory();
  }, [projectId, recipientId, dispatch]);

  // Join Socket Room on mount
  useEffect(() => {
    if (!socket || !activeRoom) return;

    if (projectId) {
      socket.emit('join_project', projectId);
    }

    return () => {
      if (projectId) {
        socket.emit('leave_project', projectId);
      }
    };
  }, [socket, projectId, activeRoom]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Handle send message
  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!text.trim() || !socket) return;

    // Stop typing notification
    socket.emit('stop_typing', { room: activeRoom });
    setTyping(false);

    // Emit message to Socket server (socket service will persist and broadcast it)
    socket.emit('new_message', {
      senderId: currentUser.id,
      recipientId: recipientId || null,
      projectId: projectId || null,
      content: text
    });

    setText('');
  };

  // Handle Typing indicator triggers
  const handleInputChange = (e) => {
    setText(e.target.value);
    if (!socket || !activeRoom) return;

    if (!typing) {
      setTyping(true);
      socket.emit('typing', { room: activeRoom, userName: currentUser.name });
    }

    // Clear timeout if typing continues
    if (typingTimeout) clearTimeout(typingTimeout);

    // Set timeout to stop typing notification after 2 seconds
    setTypingTimeout(
      setTimeout(() => {
        socket.emit('stop_typing', { room: activeRoom });
        setTyping(false);
      }, 2000)
    );
  };

  // Filter typing status for current room
  const typingUser = typingUsers[activeRoom];

  return (
    <div className="flex flex-col h-[500px] bg-dark-card border border-dark-border rounded-2xl overflow-hidden">
      
      {/* Messages list */}
      <div className="flex-1 p-4 overflow-y-auto space-y-4">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-gray-500 text-xs">
            <span>No messages in this chat. Start the conversation!</span>
          </div>
        ) : (
          messages.map((msg) => {
            const isMe = msg.sender?._id === currentUser.id || msg.sender === currentUser.id;

            return (
              <div
                key={msg._id}
                className={`flex gap-3 max-w-[75%] ${isMe ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}
              >
                {!isMe && (
                  <img
                    src={msg.sender?.profilePicture || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=80&h=80'}
                    alt="sender"
                    className="w-7 h-7 rounded-full object-cover mt-1"
                  />
                )}
                <div>
                  <div
                    className={`p-3 rounded-2xl text-xs leading-relaxed
                      ${isMe
                        ? 'bg-sky-500 text-white rounded-br-none'
                        : 'bg-dark-border/50 text-gray-200 rounded-bl-none border border-dark-border/30'}
                    `}
                  >
                    {!isMe && projectId && (
                      <p className="font-bold text-[10px] text-sky-400 mb-1">{msg.sender?.name}</p>
                    )}
                    <p>{msg.content}</p>
                  </div>
                  <span className="text-[9px] text-gray-500 block mt-1 text-right">
                    {new Date(msg.createdAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Typing indicator bar */}
      {typingUser && (
        <div className="px-4 py-1.5 bg-dark-bg/20 text-[10px] text-sky-400 italic">
          {typingUser} is typing...
        </div>
      )}

      {/* Chat Input Bar */}
      <form onSubmit={handleSendMessage} className="p-3 bg-dark-bg/40 border-t border-dark-border flex gap-2">
        <input
          type="text"
          placeholder="Write message..."
          className="flex-1 bg-[#0B0F19] border border-dark-border rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-sky-500 transition"
          value={text}
          onChange={handleInputChange}
        />
        <button
          type="submit"
          className="gradient-btn p-2.5 text-white rounded-xl flex items-center justify-center hover:shadow-lg transition"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>

    </div>
  );
};

export default ChatContainer;
