import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { CheckCircle, XCircle, Loader2 } from 'lucide-react';
import api from '../services/api.js';

const VerifyEmail = () => {
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const token = searchParams.get('token');

  useEffect(() => {
    const triggerVerification = async () => {
      if (!token) {
        setError('Verification token is missing in URL parameter.');
        setLoading(false);
        return;
      }
      try {
        await api.get(`/auth/verify-email/${token}`);
        setSuccess(true);
      } catch (err) {
        setError(err.response?.data?.error || 'Email activation failed. Link may be expired.');
      } finally {
        setLoading(false);
      }
    };
    triggerVerification();
  }, [token]);

  return (
    <div className="text-center py-6">
      {loading ? (
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-10 h-10 text-sky-400 animate-spin" />
          <p className="text-sm text-gray-400">Activating your account...</p>
        </div>
      ) : success ? (
        <div>
          <CheckCircle className="w-16 h-16 text-emerald-400 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-white mb-2">Account Activated!</h3>
          <p className="text-sm text-gray-400 mb-6">
            Your email has been successfully verified. You can now access all collaboration workspaces.
          </p>
          <Link to="/login" className="w-full gradient-btn text-white font-medium px-6 py-3 rounded-xl inline-block text-sm">
            Proceed to Login
          </Link>
        </div>
      ) : (
        <div>
          <XCircle className="w-16 h-16 text-rose-400 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-white mb-2">Activation Failed</h3>
          <p className="text-sm text-gray-400 mb-6">{error}</p>
          <Link to="/login" className="text-sky-400 hover:text-sky-300 font-semibold text-sm">
            Back to Login
          </Link>
        </div>
      )}
    </div>
  );
};

export default VerifyEmail;
