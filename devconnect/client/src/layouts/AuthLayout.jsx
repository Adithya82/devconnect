import React from 'react';
import { Outlet } from 'react-router-dom';
import { motion } from 'framer-motion';

const AuthLayout = () => {
  return (
    <div className="min-h-screen bg-[#0B0F19] flex items-center justify-center px-4 relative overflow-hidden">
      {/* Decorative gradient glowing spheres */}
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] rounded-full bg-sky-500/10 blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] rounded-full bg-indigo-500/10 blur-[100px] pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="w-full max-w-md glass-panel p-8 rounded-2xl shadow-2xl relative z-10"
      >
        {/* Platform Title Brand */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-tr from-sky-400 to-indigo-500 text-white font-bold text-2xl shadow-lg mb-3">
            ⚡
          </div>
          <h2 className="text-3xl font-extrabold tracking-tight text-white font-sans">
            Dev<span className="gradient-text font-semibold">Connect</span>
          </h2>
          <p className="text-sm text-gray-400 mt-1">AI-Powered Collaboration Platform</p>
        </div>

        {/* Child Router Screens */}
        <Outlet />
      </motion.div>
    </div>
  );
};

export default AuthLayout;
