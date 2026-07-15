import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { MessageSquare, Search, User, Loader2 } from 'lucide-react';
import api from '../services/api.js';
import { setRecentChats, setActiveChatPartner } from '../redux/slices/chatSlice.js';
import ChatContainer from '../components/chat/ChatContainer.jsx';

const ChatPage = () => {
  const dispatch = useDispatch();
  const { recentChats, activeChatPartner } = useSelector((state) => state.chat);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);

  // Fetch recent DMs list
  const fetchRecentDMs = async () => {
    try {
      const res = await api.get('/chat/recent');
      dispatch(setRecentChats(res.data.data));
    } catch (err) {
      console.error('Error fetching recent contacts:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecentDMs();
  }, [dispatch]);

  // Search developers by name to start new chats
  useEffect(() => {
    const searchDevs = async () => {
      if (!searchQuery.trim()) {
        setSearchResults([]);
        return;
      }
      setSearchLoading(true);
      try {
        const res = await api.get('/users', { params: { name: searchQuery } });
        setSearchResults(res.data.data.users || []);
      } catch (err) {
        console.error('Error searching developers:', err);
      } finally {
        setSearchLoading(false);
      }
    };

    const timeout = setTimeout(searchDevs, 300);
    return () => clearTimeout(timeout);
  }, [searchQuery]);

  const handleSelectContact = (contact) => {
    dispatch(setActiveChatPartner(contact));
    setSearchQuery('');
    setSearchResults([]);
  };

  return (
    <div className="bg-dark-card border border-dark-border rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-3 min-h-[550px]">
      
      {/* Sidebar Channels & Search list */}
      <div className="md:col-span-1 border-r border-dark-border flex flex-col h-full bg-[#111827]/40">
        
        {/* Search bar */}
        <div className="p-4 border-b border-dark-border space-y-3">
          <h2 className="font-bold text-white text-base">Direct Messages</h2>
          <div className="relative">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-500" />
            <input
              type="text"
              placeholder="Search developers to chat..."
              className="w-full bg-dark-bg border border-dark-border rounded-xl pl-9 pr-4 py-2 text-xs text-white focus:outline-none focus:border-sky-500 transition"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {/* Channels/Contacts Display Area */}
        <div className="flex-1 overflow-y-auto p-2">
          {searchLoading ? (
            <div className="flex justify-center py-6"><Loader2 className="w-5 h-5 text-sky-400 animate-spin" /></div>
          ) : searchResults.length > 0 ? (
            /* Search results */
            <div className="space-y-1">
              <p className="text-[9px] uppercase font-bold text-gray-500 px-3 py-1">Search Results</p>
              {searchResults.map((dev) => (
                <div
                  key={dev._id}
                  onClick={() => handleSelectContact(dev)}
                  className="flex items-center gap-3 p-2.5 rounded-xl cursor-pointer hover:bg-dark-border/40 transition"
                >
                  <img
                    src={dev.profilePicture || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=80&h=80'}
                    alt="avatar"
                    className="w-7 h-7 rounded-full object-cover"
                  />
                  <div className="flex-1">
                    <p className="text-xs font-semibold text-white">{dev.name}</p>
                    <p className="text-[10px] text-gray-400 line-clamp-1">{dev.role}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            /* Recent active chats */
            <div className="space-y-1">
              <p className="text-[9px] uppercase font-bold text-gray-500 px-3 py-1">Recent Conversations</p>
              {loading ? (
                <div className="flex justify-center py-6"><Loader2 className="w-5 h-5 text-sky-400 animate-spin" /></div>
              ) : recentChats.length === 0 ? (
                <div className="p-4 text-center text-xs text-gray-500">No active chats. Start searching to send a message.</div>
              ) : (
                recentChats.map((chat) => {
                  const isActive = activeChatPartner?._id === chat.contact._id;

                  return (
                    <div
                      key={chat.contact._id}
                      onClick={() => handleSelectContact(chat.contact)}
                      className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer transition
                        ${isActive ? 'bg-sky-500/10 border border-sky-500/20 text-sky-400' : 'hover:bg-dark-border/40 text-gray-300'}
                      `}
                    >
                      <img
                        src={chat.contact.profilePicture || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=80&h=80'}
                        alt="avatar"
                        className="w-8 h-8 rounded-full object-cover"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-bold truncate text-white">{chat.contact.name}</p>
                          <span className="text-[9px] text-gray-500">
                            {new Date(chat.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-[10px] text-gray-400 truncate mt-0.5">{chat.lastMessage}</p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>

      </div>

      {/* Main Messaging Container Area */}
      <div className="md:col-span-2 flex flex-col justify-center bg-[#0F172A]/20">
        {activeChatPartner ? (
          <div className="p-4 h-full flex flex-col justify-between">
            {/* Header contact */}
            <div className="flex items-center gap-3 border-b border-dark-border pb-3 mb-4">
              <img
                src={activeChatPartner.profilePicture || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=80&h=80'}
                alt="avatar"
                className="w-8 h-8 rounded-full object-cover"
              />
              <div>
                <p className="text-sm font-bold text-white leading-tight">{activeChatPartner.name}</p>
                <p className="text-[10px] text-sky-400 font-semibold">{activeChatPartner.role}</p>
              </div>
            </div>

            {/* Chat frame */}
            <ChatContainer recipientId={activeChatPartner._id} />
          </div>
        ) : (
          <div className="text-center p-8 space-y-3">
            <div className="w-16 h-16 bg-sky-500/10 text-sky-400 rounded-full flex items-center justify-center mx-auto text-2xl">
              <MessageSquare className="w-7 h-7" />
            </div>
            <h3 className="font-bold text-white text-base">Select Conversation</h3>
            <p className="text-xs text-gray-400 max-w-xs mx-auto">Select an active contact in the sidebar or search developers by name to start direct chats.</p>
          </div>
        )}
      </div>

    </div>
  );
};

export default ChatPage;
