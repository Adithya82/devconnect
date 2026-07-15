import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { Lock, Mail, Loader2, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { setCredentials } from '../redux/slices/authSlice.js';
import api from '../services/api.js';

const Login = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  const onSubmit = async (data) => {
    setLoading(true);
    setApiError('');
    try {
      const res = await api.post('/auth/login', data);
      const { accessToken, user } = res.data.data;
      dispatch(setCredentials({ accessToken, user }));
      navigate('/dashboard');
    } catch (err) {
      setApiError(err.response?.data?.error || 'Authentication failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  // Mock Google Sign-In trigger for ease of demonstration
  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      const res = await api.post('/auth/google', {
        email: 'dev@devconnect.com',
        name: 'John Developer',
        googleId: 'mock_google_12345',
        profilePicture: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150'
      });
      const { accessToken, user } = res.data.data;
      dispatch(setCredentials({ accessToken, user }));
      navigate('/dashboard');
    } catch (err) {
      setApiError('Google Social Sign-In failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h3 className="text-xl font-bold text-white text-center mb-6">Welcome Back</h3>
      
      {apiError && (
        <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs p-3 rounded-lg mb-4 text-center">
          {apiError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* Email Field */}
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

        {/* Password Field */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="block text-xs font-semibold text-gray-400">Password</label>
            <Link to="/forgot-password" className="text-xs text-sky-400 hover:text-sky-300">Forgot?</Link>
          </div>
          <div className="relative">
            <Lock className="absolute left-3 top-3.5 w-4 h-4 text-gray-500" />
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••••"
              className="w-full bg-[#0B0F19] border border-dark-border rounded-xl pl-10 pr-10 py-3 text-sm text-white focus:outline-none focus:border-sky-500 transition"
              {...register('password', { required: 'Password is required' })}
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

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          className="w-full gradient-btn text-white font-medium py-3 rounded-xl flex items-center justify-center gap-2 hover:shadow-lg disabled:opacity-50 text-sm"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <>
              Sign In <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      {/* Social Divider */}
      <div className="flex items-center my-6">
        <div className="flex-1 border-t border-dark-border" />
        <span className="text-xs text-gray-500 px-3">or continue with</span>
        <div className="flex-1 border-t border-dark-border" />
      </div>

      {/* Google Authentication Button */}
      <button
        onClick={handleGoogleLogin}
        disabled={loading}
        className="w-full bg-[#0B0F19] border border-dark-border hover:border-gray-600 text-gray-300 hover:text-white font-medium py-3 rounded-xl flex items-center justify-center gap-2 transition text-sm mb-6"
      >
        <svg className="w-4 h-4 mr-1" viewBox="0 0 24 24">
          <path
            fill="currentColor"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
          />
          <path
            fill="currentColor"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          />
          <path
            fill="currentColor"
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
          />
          <path
            fill="currentColor"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
          />
        </svg>
        Sign In with Google
      </button>

      <p className="text-center text-xs text-gray-400">
        Don't have an account?{' '}
        <Link to="/register" className="text-sky-400 hover:text-sky-300 font-semibold">
          Create Account
        </Link>
      </p>
    </div>
  );
};

export default Login;
