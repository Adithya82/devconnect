import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, FolderKanban, MessageSquare, UserCircle, Settings, X } from 'lucide-react';
import { useSelector } from 'react-redux';

const Sidebar = ({ isOpen, closeSidebar }) => {
  const { user } = useSelector((state) => state.auth);

  const menuItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Projects', path: '/projects', icon: FolderKanban },
    { name: 'Messages', path: '/chat', icon: MessageSquare },
    { name: 'My Profile', path: `/profile/${user?.id}`, icon: UserCircle },
  ];

  return (
    <>
      {/* Mobile Sidebar Overlay */}
      {isOpen && (
        <div
          onClick={closeSidebar}
          className="fixed inset-0 bg-black/60 z-40 lg:hidden backdrop-blur-sm"
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 w-64 bg-dark-card border-r border-dark-border z-50 transform lg:transform-none lg:opacity-100 transition-all duration-300 ease-in-out flex flex-col justify-between
          ${isOpen ? 'translate-x-0 opacity-100' : '-translate-x-full opacity-0 lg:translate-x-0 lg:opacity-100'}
        `}
      >
        <div>
          {/* Header (Mobile Close Button) */}
          <div className="h-16 flex items-center justify-between px-6 border-b border-dark-border">
            <span className="text-xl font-bold tracking-wider text-white">
              Dev<span className="text-sky-400">Connect</span>
            </span>
            <button
              onClick={closeSidebar}
              className="lg:hidden text-gray-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 flex flex-col gap-2">
            {menuItems.map((item) => (
              <NavLink
                key={item.name}
                to={item.path}
                onClick={closeSidebar}
                className={({ isActive }) => `
                  flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition duration-200
                  ${isActive
                    ? 'bg-sky-500/10 text-sky-400 border-l-4 border-sky-400 pl-3'
                    : 'text-gray-400 hover:text-white hover:bg-dark-border/40'}
                `}
              >
                <item.icon className="w-5 h-5" />
                {item.name}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Footer Brand Logo */}
        <div className="p-6 border-t border-dark-border">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-sky-500/10 text-sky-400 flex items-center justify-center font-bold">
              AI
            </div>
            <div>
              <p className="text-xs font-semibold text-white">Gemini Enabled</p>
              <p className="text-[10px] text-gray-500">v1.5-flash</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
