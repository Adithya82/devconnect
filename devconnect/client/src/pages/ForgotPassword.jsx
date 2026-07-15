import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { Mail, Loader2, ArrowLeft } from 'lucide-react';
import api from '../services/api.js';

const ForgotPassword = () => {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [apiError, setApiError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  const onSubmit = async (data) => {
    setLoading(true);
    setApiError('');
    try {
      await api.post('/auth/forgot-password', { email: data.email });
      setSuccess(true);
    } catch (err) {
      setApiError(err.response?.data?.error || 'Failed to submit recovery request.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="text-center py-6">
        <div className="w-16 h-16 bg-sky-500/10 text-sky-400 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl">
          ✉️
        </div>
        <h3 className="text-xl font-bold text-white mb-2">Check Your Inbox</h3>
        <p className="text-sm text-gray-400 mb-6">
          If that address matches an active DevConnect profile, we have sent a link to reset your password.
        </p>
        <Link to="/login" className="text-sky-400 hover:text-sky-300 font-semibold text-sm">
          Return to Login
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h3 className="text-xl font-bold text-white text-center mb-2">Recover Password</h3>
      <p className="text-xs text-gray-400 text-center mb-6">
        Enter your email address and we'll forward a link to restore access.
      </p>

      {apiError && (
        <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs p-3 rounded-lg mb-4 text-center">
          {apiError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-gray-400 mb-1">Email Address</label>
          <div className="relative">
            <Mail className="absolute left-3 top-3.5 w-4 h-4 text-gray-500" />
            <input
              type="email"
              placeholder="name@company.com"
              className="w-full bg-[#0B0F19] border border-dark-border rounded-xl pl-10 pr-4 py-3 text-sm text-white focus:outline-none focus:border-sky-500 transition"
              {...register('email', { required: 'Email address is required' })}
            />
          </div>
          {errors.email && <span className="text-[10px] text-rose-500 mt-1 block">{errors.email.message}</span>}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full gradient-btn text-white font-medium py-3 rounded-xl flex items-center justify-center gap-2 hover:shadow-lg disabled:opacity-50 text-sm mt-2"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Send Reset Link'}
        </button>
      </form>

      <p className="text-center text-xs text-gray-400 mt-6">
        <Link to="/login" className="text-gray-400 hover:text-white flex items-center justify-center gap-1 font-semibold transition">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Login
        </Link>
      </p>
    </div>
  );
};

export default ForgotPassword;
