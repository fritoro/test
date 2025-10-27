import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import api from "@/utils/Axios";
import toast from "react-hot-toast";
import { Mail, RefreshCw } from "lucide-react";
import { useTranslation } from "react-i18next";
import LanguageSelector from "../components/LanguageSelector";

const VerifyEmail = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const email = location.state?.email;

  const [code, setCode] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [resending, setResending] = useState<boolean>(false);
  const [countdown, setCountdown] = useState<number>(0);
  const [expiryTime, setExpiryTime] = useState<number | null>(null);
  const [timeRemaining, setTimeRemaining] = useState<number>(300); // 5 minutes in seconds

  useEffect(() => {
    // Redirect to login if no email provided
    if (!email) {
      navigate("/login");
    } else {
      // Set initial expiry time when component mounts (5 minutes from now)
      const initialExpiry = Date.now() + 5 * 60 * 1000;
      setExpiryTime(initialExpiry);
    }
  }, [email, navigate]);

  useEffect(() => {
    // Update time remaining every second
    if (expiryTime) {
      const timer = setInterval(() => {
        const remaining = Math.max(0, Math.floor((expiryTime - Date.now()) / 1000));
        setTimeRemaining(remaining);
        
        if (remaining === 0) {
          clearInterval(timer);
        }
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [expiryTime]);

  useEffect(() => {
    // Countdown timer for resend button
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!code || code.length !== 6) {
      toast.error(t('auth.invalidCode'), {
        style: {
          background: '#0a0a0a',
          color: '#f9fafb',
          border: '1px solid #ef4444',
          fontWeight: '600',
        },
        iconTheme: {
          primary: '#ef4444',
          secondary: '#0a0a0a',
        },
        duration: 3000,
      });
      return;
    }

    setLoading(true);

    try {
      const res = await api.post("/auth/verify-email", {
        email,
        code,
      });

      toast.success(t('auth.emailVerified'), {
        style: {
          background: '#0a0a0a',
          color: '#f9fafb',
          border: '1px solid #10b981',
          fontWeight: '600',
        },
        iconTheme: {
          primary: '#10b981',
          secondary: '#0a0a0a',
        },
        duration: 4000,
      });

      // Navigate to login page after 1 second
      setTimeout(() => {
        navigate("/login");
      }, 1000);
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || err.response?.data?.error || "Verification failed";
      
      toast.error(errorMessage, {
        style: {
          background: '#0a0a0a',
          color: '#f9fafb',
          border: '1px solid #ef4444',
          fontWeight: '600',
        },
        iconTheme: {
          primary: '#ef4444',
          secondary: '#0a0a0a',
        },
        duration: 3000,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (countdown > 0) return;

    setResending(true);

    try {
      await api.post("/auth/resend-verification", { email });

      toast.success(t('auth.codeSent'), {
        style: {
          background: '#0a0a0a',
          color: '#f9fafb',
          border: '1px solid #10b981',
          fontWeight: '600',
        },
        iconTheme: {
          primary: '#10b981',
          secondary: '#0a0a0a',
        },
        duration: 3000,
      });

      // Reset expiry time to 5 minutes from now
      const newExpiry = Date.now() + 5 * 60 * 1000;
      setExpiryTime(newExpiry);
      setCountdown(60); // 60 seconds cooldown
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || err.response?.data?.error || t('auth.resendFailed');
      
      toast.error(errorMessage, {
        style: {
          background: '#0a0a0a',
          color: '#f9fafb',
          border: '1px solid #ef4444',
          fontWeight: '600',
        },
        iconTheme: {
          primary: '#ef4444',
          secondary: '#0a0a0a',
        },
        duration: 3000,
      });
    } finally {
      setResending(false);
    }
  };

  const handleCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, ""); // Only allow digits
    if (value.length <= 6) {
      setCode(value);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-black p-4">
      {/* Language Selector - Fixed Top Right */}
      <div className="fixed top-4 right-4 z-50">
        <LanguageSelector />
      </div>

      <div className="w-full max-w-md">
        <div className="bg-neutral-900 rounded-xl shadow-2xl p-8 border border-neutral-800">
          {/* Icon */}
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 bg-black rounded-full flex items-center justify-center border-2 border-yellow-400 shadow-lg shadow-yellow-400/30">
              <Mail className="text-yellow-400" size={32} />
            </div>
          </div>

          {/* Title */}
          <h2 className="text-2xl font-bold text-white mb-2 text-center">
            {t('auth.verifyEmail')}
          </h2>
          <p className="text-gray-400 text-center mb-6">
            {t('auth.verifyEmailDescription')} <br />
            <span className="text-yellow-400 font-medium">{email}</span>
          </p>

          {/* Form */}
          <form onSubmit={handleVerify} className="space-y-5">
            <div>
              <label className="block text-gray-300 text-sm font-medium mb-2 text-center">
                {t('auth.enterVerificationCode')}
              </label>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                aria-label="verification code"
                placeholder="000000"
                value={code}
                onChange={handleCodeChange}
                maxLength={6}
                className="w-full px-4 py-4 bg-black border border-neutral-800 rounded-lg text-white text-center text-2xl font-mono tracking-widest placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:border-transparent transition-all"
                required
                autoFocus
              />
              <p className="text-xs text-gray-500 mt-2 text-center">
                {timeRemaining > 0 ? (
                  <>
                    {t('auth.codeExpires')}{" "}
                    <span className={`font-semibold ${timeRemaining <= 60 ? 'text-red-400' : 'text-yellow-400'}`}>
                      {Math.floor(timeRemaining / 60)}:{String(timeRemaining % 60).padStart(2, '0')}
                    </span>
                  </>
                ) : (
                  <span className="text-red-400 font-semibold">{t('auth.codeExpired')}</span>
                )}
              </p>
            </div>

            <button
              type="submit"
              disabled={loading || code.length !== 6}
              className="w-full py-3 bg-yellow-400 text-black font-semibold rounded-lg hover:bg-yellow-500 disabled:bg-neutral-700 disabled:text-gray-500 transition-colors duration-200 shadow-lg shadow-yellow-400/30 hover:shadow-yellow-400/50"
            >
              {loading ? t('auth.verifying') : t('auth.verifyEmailButton')}
            </button>
          </form>

          {/* Resend Button */}
          <div className="mt-6 text-center">
            <p className="text-gray-400 text-sm mb-3">{t('auth.didntReceiveCode')}</p>
            <button
              onClick={handleResend}
              disabled={resending || countdown > 0}
              className="inline-flex items-center gap-2 text-yellow-400 hover:text-yellow-500 font-medium transition-colors disabled:text-gray-600 disabled:cursor-not-allowed"
            >
              <RefreshCw size={16} className={resending ? "animate-spin" : ""} />
              {countdown > 0 ? t('auth.resendIn', { count: countdown }) : resending ? t('auth.sending') : t('auth.resendCode')}
            </button>
          </div>

          {/* Back to Login */}
          <div className="mt-6 text-center">
            <button
              onClick={() => navigate("/login")}
              className="text-gray-400 hover:text-white text-sm transition-colors"
            >
              {t('auth.backToLogin')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VerifyEmail;
