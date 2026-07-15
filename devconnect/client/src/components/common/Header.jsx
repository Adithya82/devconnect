import React, { useState, useEffect, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, LogOut, User, Menu, Settings, CheckCheck } from 'lucide-react';
import { logoutUser } from '../../redux/slices/authSlice.js';
import { setNotifications, markReadLocal, markAllReadLocal } from '../../redux/slices/notificationSlice.js';
import api from '../../services/api.js';
import { useSocket } from '../../context/SocketContext.jsx';

const Header = ({ toggleSidebar }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const socket = useSocket();
  
  const { user } = useSelector((state) => state.auth);
  const { notifications, unreadCount } = useSelector((state) => state.notifications);

  const [showNotify, setShowNotify] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const notifyRef = useRef(null);
  const userMenuRef = useRef(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notifyRef.current && !notifyRef.current.contains(event.target)) {
        setShowNotify(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch initial notifications
  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const res = await api.get('/notifications');
        dispatch(setNotifications(res.data.data));
      } catch (err) {
        console.error('Error fetching notifications:', err);
      }
    };
    fetchNotifications();
  }, [dispatch]);

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout');
      dispatch(logoutUser());
      navigate('/login');
    } catch (err) {
      console.error('Logout error:', err);
      dispatch(logoutUser());
      navigate('/login');
    }
  };

  const handleMarkAsRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      dispatch(markReadLocal(id));
    } catch (err) {
      console.error('Error reading alert:', err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await api.put('/notifications/read-all');
      dispatch(markAllReadLocal());
    } catch (err) {
      console.error('Error clearing alerts:', err);
    }
  };

  return (
    <header className="h-16 bg-dark-card border-b border-dark-border flex items-center justify-between px-6 sticky top-0 z-40">
      {/* Left side brand */}
      <div className="flex items-center gap-4">
        <button
          onClick={toggleSidebar}
          className="text-gray-400 hover:text-white lg:hidden transition"
        >
          <Menu className="w-6 h-6" />
        </button>
        <Link to="/dashboard" className="flex items-center gap-2">
          <span className="text-xl font-bold text-white font-sans">
            Dev<span className="text-sky-400">Connect</span>
          </span>
        </Link>
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-6">
        
        {/* Notifications Bell Dropdown */}
        <div className="relative" ref={notifyRef}>
          <button
            onClick={() => setShowNotify(!showNotify)}
            className="p-2 text-gray-400 hover:text-white rounded-lg hover:bg-dark-border transition relative"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-sky-500 text-[10px] font-bold text-white rounded-full flex items-center justify-center animate-pulse">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotify && (
            <div className="absolute right-0 mt-2 w-80 bg-dark-card border border-dark-border rounded-xl shadow-xl overflow-hidden z-50">
              <div className="p-3 border-b border-dark-border flex items-center justify-between">
                <span className="font-semibold text-sm">Notifications</span>
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllAsRead}
                    className="text-xs text-sky-400 hover:text-sky-300 flex items-center gap-1 transition"
                  >
                    <CheckCheck className="w-3.5 h-3.5" /> Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-64 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="p-4 text-center text-xs text-gray-500">
                    No notifications yet.
                  </div>
                ) : (
                  notifications.map((notify) => (
                    <div
                      key={notify._id}
                      onClick={() => handleMarkAsRead(notify._id)}
                      className={`p-3 border-b border-dark-border flex items-start gap-3 cursor-pointer hover:bg-dark-border/40 transition ${!notify.isRead ? 'bg-dark-border/20' : ''}`}
                    >
                      <img
                        src={notify.sender?.profilePicture || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=80&h=80'}
                        alt="sender"
                        className="w-8 h-8 rounded-full object-cover"
                      />
                      <div className="flex-1">
                        <p className="text-xs text-gray-300">
                          <span className="font-semibold text-white">{notify.sender?.name}</span>{' '}
                          {notify.type === 'Task Assigned' && 'assigned a task to you'}
                          {notify.type === 'Join Request' && 'requested to join your project'}
                          {notify.type === 'Project Invitation' && 'invited you to join their project'}
                          {notify.type === 'Mention' && 'mentioned you'}
                          {notify.type === 'Status Update' && 'updated membership status'}
                        </p>
                        {notify.project && (
                          <span className="text-[10px] text-sky-400 font-semibold mt-1 inline-block">
                            {notify.project.title}
                          </span>
                        )}
                        <span className="text-[9px] text-gray-500 block mt-0.5">
                          {new Date(notify.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Account Dropdown */}
        <div className="relative" ref={userMenuRef}>
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2 focus:outline-none"
          >
            <img
              src={user?.profilePicture || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150'}
              alt="avatar"
              className="w-8 h-8 rounded-full border border-sky-500 object-cover"
            />
          </button>

          {showUserMenu && (
            <div className="absolute right-0 mt-2 w-48 bg-dark-card border border-dark-border rounded-xl shadow-xl overflow-hidden z-50">
              <div className="p-3 border-b border-dark-border">
                <p className="text-xs text-gray-400">Signed in as</p>
                <p className="text-sm font-semibold text-white truncate">{user?.name}</p>
              </div>
              <div className="p-1">
                <Link
                  to={`/profile/${user?.id}`}
                  onClick={() => setShowUserMenu(false)}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-300 hover:text-white rounded-lg hover:bg-dark-border transition"
                >
                  <User className="w-4 h-4" /> My Profile
                </Link>
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-lg transition"
                >
                  <LogOut className="w-4 h-4" /> Logout
                </button>
              </div>
            </div>
          )}
        </div>

      </div>
    </header>
  );
};

export default Header;
