import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { Mail, Lock, User, Loader2, Eye, EyeOff } from 'lucide-react';
import api from '../services/api.js';

const Register = () => {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [apiError, setApiError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm();

  const passwordValue = watch('password');

  const onSubmit = async (data) => {
    setLoading(true);
    setApiError('');
    try {
      await api.post('/auth/register', {
        name: data.name,
        email: data.email,
        password: data.password,
      });
      setSuccess(true);
    } catch (err) {
      setApiError(err.response?.data?.error || 'Registration failed. Try again.');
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
          We have sent a verification link to your email address. Please click it to activate your DevConnect account.
        </p>
        <Link to="/login" className="text-sky-400 hover:text-sky-300 font-semibold text-sm">
          Return to Login
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h3 className="text-xl font-bold text-white text-center mb-6">Create Account</h3>

      {apiError && (
        <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs p-3 rounded-lg mb-4 text-center">
          {apiError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* Full Name */}
        <div>
          <label className="block text-xs font-semibold text-gray-400 mb-1">Full Name</label>
          <div className="relative">
            <User className="absolute left-3 top-3.5 w-4 h-4 text-gray-500" />
            <input
              type="text"
              placeholder="Alex Dev"
              className="w-full bg-[#0B0F19] border border-dark-border rounded-xl pl-10 pr-4 py-3 text-sm text-white focus:outline-none focus:border-sky-500 transition"
              {...register('name', { required: 'Name is required' })}
            />
          </div>
          {errors.name && <span className="text-[10px] text-rose-500 mt-1 block">{errors.name.message}</span>}
        </div>

        {/* Email */}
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

        {/* Password */}
        <div>
          <label className="block text-xs font-semibold text-gray-400 mb-1">Password</label>
          <div className="relative">
            <Lock className="absolute left-3 top-3.5 w-4 h-4 text-gray-500" />
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••••"
              className="w-full bg-[#0B0F19] border border-dark-border rounded-xl pl-10 pr-10 py-3 text-sm text-white focus:outline-none focus:border-sky-500 transition"
              {...register('password', {
                required: 'Password is required',
                minLength: { value: 6, message: 'Password must be at least 6 characters' },
              })}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-3 text-gray-500 hover:text-gray-300 transition"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {errors.password && <span className="text-[10px] text-rose-500 mt-1 block">{errors.password.message}</span>}
        </div>

        {/* Confirm Password */}
        <div>
          <label className="block text-xs font-semibold text-gray-400 mb-1">Confirm Password</label>
          <div className="relative">
            <Lock className="absolute left-3 top-3.5 w-4 h-4 text-gray-500" />
            <input
              type={showConfirmPassword ? 'text' : 'password'}
              placeholder="••••••••"
              className="w-full bg-[#0B0F19] border border-dark-border rounded-xl pl-10 pr-10 py-3 text-sm text-white focus:outline-none focus:border-sky-500 transition"
              {...register('confirmPassword', {
                required: 'Please confirm your password',
                validate: (value) => value === passwordValue || 'Passwords do not match',
              })}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className="absolute right-3 top-3 text-gray-500 hover:text-gray-300 transition"
            >
              {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {errors.confirmPassword && (
            <span className="text-[10px] text-rose-500 mt-1 block">{errors.confirmPassword.message}</span>
          )}
        </div>

        {/* Register Button */}
        <button
          type="submit"
          disabled={loading}
          className="w-full gradient-btn text-white font-medium py-3 rounded-xl flex items-center justify-center gap-2 hover:shadow-lg disabled:opacity-50 text-sm mt-2"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Sign Up'}
        </button>
      </form>

      <p className="text-center text-xs text-gray-400 mt-6">
        Already have an account?{' '}
        <Link to="/login" className="text-sky-400 hover:text-sky-300 font-semibold">
          Sign In
        </Link>
      </p>
    </div>
  );
};

export default Register;
