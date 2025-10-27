import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useStore } from "../store/useStore.ts";
import api from "@/utils/Axios";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import socket from "server/plugins/socket.ts";
import LanguageSelector from "../components/LanguageSelector";

type AuthMode = "login" | "signup";

const Login = () => {
  const { t } = useTranslation();
  const { state, dispatch, setPersist } = useAuth();
  const socket = useStore((state) => state.socket);
  const navigate = useNavigate();
  const setUser = useStore((state) => state.setUser);

  const [authMode, setAuthMode] = useState<AuthMode>("login");

  // Login form state
  const [loginUsername, setLoginUsername] = useState<string>("");
  const [loginPassword, setLoginPassword] = useState<string>("");

  // Signup form state
  const [signupUsername, setSignupUsername] = useState<string>("");
  const [signupEmail, setSignupEmail] = useState<string>("");
  const [signupPassword, setSignupPassword] = useState<string>("");

  const validatePassword = (password: string): boolean => {
    const hasNumber = /\d/.test(password);
    const hasLetter = /[a-zA-Z]/.test(password);
    return hasNumber && hasLetter;
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    dispatch({ type: "Start_Login" });

    // Frontend validation
    if (
      !loginUsername ||
      loginUsername.length < 3 ||
      loginUsername.length > 10
    ) {
      const errMsg = t('auth.usernameLength');
      dispatch({ type: "Failed_Login", payload: errMsg });
      toast.error(errMsg, {
        style: {
          background: "#1f2937",
          color: "#f9fafb",
          border: "1px solid #ef4444",
          fontWeight: "600",
        },
        iconTheme: {
          primary: "#ef4444",
          secondary: "#1f2937",
        },
        duration: 3000,
      });
      return;
    }

    if (!loginPassword || loginPassword.length < 5) {
      const errMsg = t('auth.passwordMinLength');
      dispatch({ type: "Failed_Login", payload: errMsg });
      toast.error(errMsg, {
        style: {
          background: "#1f2937",
          color: "#f9fafb",
          border: "1px solid #ef4444",
          fontWeight: "600",
        },
        iconTheme: {
          primary: "#ef4444",
          secondary: "#1f2937",
        },
        duration: 3000,
      });
      return;
    }

    try {
      const res = await api.post("/auth/signin", {
        username: loginUsername,
        password: loginPassword,
      });

      // Check if 2FA is required
      if (res.data.requires2FA) {
        toast.success(res.data.message || t('auth.twoFactorRequired'), {
          style: {
            background: "#1f2937",
            color: "#f9fafb",
            border: "1px solid #eab308",
            fontWeight: "600",
          },
          iconTheme: {
            primary: "#eab308",
            secondary: "#1f2937",
          },
          duration: 3000,
        });

        // Navigate to 2FA verification page with state
        navigate("/verify-login-otp", {
          state: {
            userId: res.data.userId,
            method: res.data.method,
            email: signupEmail, // for display purposes
          },
        });
        return;
      }

      // Normal login without 2FA
      localStorage.setItem("persist", JSON.stringify(true));
      setPersist(true);
      dispatch({ type: "Success_Login", payload: res.data });
      setUser(res.data.user);
      toast.success(t('auth.loginSuccessful'), {
        style: {
          background: "#1f2937",
          color: "#f9fafb",
          border: "1px solid #10b981",
          fontWeight: "600",
        },
        iconTheme: {
          primary: "#10b981",
          secondary: "#1f2937",
        },
        duration: 3000,
      });
      navigate("/profile");
      if (socket) {
        socket.emit("user_online", res.data.user.id);
      }
    } catch (err: any) {
      let errorMessage = t('auth.errors.loginFailed');
      
      // Map common server errors to translations
      const serverError = err.response?.data?.message || err.response?.data?.error || '';
      
      if (serverError.toLowerCase().includes('invalid') || 
          serverError.toLowerCase().includes('incorrect') ||
          serverError.toLowerCase().includes('wrong')) {
        errorMessage = t('auth.errors.invalidCredentials');
      } else if (serverError.toLowerCase().includes('not found')) {
        errorMessage = t('auth.errors.invalidCredentials');
      } else if (err.response?.status === 401) {
        errorMessage = t('auth.errors.invalidCredentials');
      } else if (err.response?.status >= 500) {
        errorMessage = t('auth.errors.serverError');
      } else if (!err.response) {
        errorMessage = t('auth.errors.networkError');
      } else if (serverError) {
        errorMessage = serverError; // Use server message if it doesn't match patterns
      }
      
      dispatch({ type: "Failed_Login", payload: errorMessage });
      console.error(err);
      
      toast.error(errorMessage, {
        style: {
          background: '#1f2937',
          color: '#f9fafb',
          border: '1px solid #ef4444',
          fontWeight: '600',
        },
        iconTheme: {
          primary: '#ef4444',
          secondary: '#1f2937',
        },
        duration: 3000,
      });
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    dispatch({ type: "Start_Login" });

    // Frontend validation
    if (
      !signupUsername ||
      signupUsername.length < 3 ||
      signupUsername.length > 10
    ) {
      const errMsg = t('auth.usernameLength');
      dispatch({ type: "Failed_Login", payload: errMsg });
      toast.error(errMsg, {
        style: {
          background: "#1f2937",
          color: "#f9fafb",
          border: "1px solid #ef4444",
          fontWeight: "600",
        },
        iconTheme: {
          primary: "#ef4444",
          secondary: "#1f2937",
        },
        duration: 3000,
      });
      return;
    }

    if (/\s/.test(signupUsername)) {
      const errMsg = t('auth.usernameNoSpaces');
      dispatch({ type: "Failed_Login", payload: errMsg });
      toast.error(errMsg, {
        style: {
          background: "#1f2937",
          color: "#f9fafb",
          border: "1px solid #ef4444",
          fontWeight: "600",
        },
        iconTheme: {
          primary: "#ef4444",
          secondary: "#1f2937",
        },
        duration: 3000,
      });
      return;
    }

    if (!signupEmail || !signupEmail.includes("@")) {
      const errMsg = t('auth.emailInvalid');
      dispatch({ type: "Failed_Login", payload: errMsg });
      toast.error(errMsg, {
        style: {
          background: "#1f2937",
          color: "#f9fafb",
          border: "1px solid #ef4444",
          fontWeight: "600",
        },
        iconTheme: {
          primary: "#ef4444",
          secondary: "#1f2937",
        },
        duration: 3000,
      });
      return;
    }

    if (!signupPassword || signupPassword.length < 8) {
      const errMsg = t('auth.passwordMinLength');
      dispatch({ type: "Failed_Login", payload: errMsg });
      toast.error(errMsg, {
        style: {
          background: "#1f2937",
          color: "#f9fafb",
          border: "1px solid #ef4444",
          fontWeight: "600",
        },
        iconTheme: {
          primary: "#ef4444",
          secondary: "#1f2937",
        },
        duration: 3000,
      });
      return;
    }

    if (!validatePassword(signupPassword)) {
      const errMsg = t('auth.passwordMustContain');
      dispatch({ type: "Failed_Login", payload: errMsg });
      toast.error(errMsg, {
        style: {
          background: "#1f2937",
          color: "#f9fafb",
          border: "1px solid #ef4444",
          fontWeight: "600",
        },
        iconTheme: {
          primary: "#ef4444",
          secondary: "#1f2937",
        },
        duration: 3000,
      });
      return;
    }

    try {
      const res = await api.post("/auth/signup", {
        username: signupUsername,
        email: signupEmail,
        password: signupPassword,
      });

      // Check if email was successfully sent
      const emailSent = res.data?.emailSent !== false;

      if (emailSent) {
        toast.success(
          t('auth.accountCreated'),
          {
            style: {
              background: "#1f2937",
              color: "#f9fafb",
              border: "1px solid #10b981",
              fontWeight: "600",
            },
            iconTheme: {
              primary: "#10b981",
              secondary: "#1f2937",
            },
            duration: 5000,
          }
        );
      } else {
        toast.success(
          t('auth.accountCreatedNoEmail'),
          {
            style: {
              background: "#1f2937",
              color: "#f9fafb",
              border: "1px solid #fbbf24",
              fontWeight: "600",
            },
            iconTheme: {
              primary: "#fbbf24",
              secondary: "#1f2937",
            },
            duration: 5000,
          }
        );
      }

      // Navigate to email verification page
      navigate("/verify-email", { state: { email: signupEmail } });
      dispatch({ type: "Failed_Login", payload: "" }); // Reset state
    } catch (err: any) {
      let errorMessage = t('auth.errors.signupFailed');
      
      // Map common server errors to translations
      const serverError = err.response?.data?.message || err.response?.data?.error || '';
      
      if (serverError.toLowerCase().includes('username') && 
          (serverError.toLowerCase().includes('exist') || serverError.toLowerCase().includes('taken'))) {
        errorMessage = t('auth.errors.userExists');
      } else if (serverError.toLowerCase().includes('email') && 
                 (serverError.toLowerCase().includes('exist') || serverError.toLowerCase().includes('taken') || 
                  serverError.toLowerCase().includes('use'))) {
        errorMessage = t('auth.errors.emailExists');
      } else if (serverError.toLowerCase().includes('password') && 
                 serverError.toLowerCase().includes('weak')) {
        errorMessage = t('auth.errors.weakPassword');
      } else if (serverError.toLowerCase().includes('email') && 
                 serverError.toLowerCase().includes('invalid')) {
        errorMessage = t('auth.errors.invalidEmail');
      } else if (err.response?.status >= 500) {
        errorMessage = t('auth.errors.serverError');
      } else if (!err.response) {
        errorMessage = t('auth.errors.networkError');
      } else if (serverError) {
        errorMessage = serverError; // Use server message if it doesn't match patterns
      }
      
      dispatch({ type: "Failed_Login", payload: errorMessage });
      console.error(err);

      toast.error(errorMessage, {
        style: {
          background: "#1f2937",
          color: "#f9fafb",
          border: "1px solid #ef4444",
          fontWeight: "600",
        },
        iconTheme: {
          primary: "#ef4444",
          secondary: "#1f2937",
        },
        duration: 3000,
      });
    }
  };



  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-black p-4">
      {/* Language Selector - Fixed Top Right */}
      <div className="fixed top-4 right-4 z-50">
        <LanguageSelector />
      </div>

      <div className="w-full max-w-md">
        {/* Toggle Buttons */}
        <div className="flex mb-6 bg-neutral-900 rounded-lg p-1 border border-neutral-800">
          <button
            onClick={() => setAuthMode("login")}
            className={`flex-1 py-3 rounded-md font-semibold transition-all duration-200 ${
              authMode === "login"
                ? "bg-yellow-400 text-black shadow-lg shadow-yellow-400/50"
                : "text-gray-400 hover:text-white"
            }`}
          >
            {t('auth.login')}
          </button>
          <button
            onClick={() => setAuthMode("signup")}
            className={`flex-1 py-3 rounded-md font-semibold transition-all duration-200 ${
              authMode === "signup"
                ? "bg-yellow-400 text-black shadow-lg shadow-yellow-400/50"
                : "text-gray-400 hover:text-white"
            }`}
          >
            {t('auth.signup')}
          </button>
        </div>

        {/* Auth Form */}
        <div className="bg-neutral-900 rounded-xl shadow-2xl p-8 border border-neutral-800">
          {authMode === "login" ? (
            <form onSubmit={handleLogin} className="space-y-5">
              <h2 className="text-2xl font-bold text-white mb-6 text-center">
                {t('auth.welcomeBack')}
              </h2>

              <div>
                <label className="block text-gray-300 text-sm font-medium mb-2">
                  {t('auth.username')}
                </label>
                <input
                  type="text"
                  aria-label="username"
                  placeholder={t('auth.enterUsername')}
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  maxLength={10}
                  minLength={3}
                  className="w-full px-4 py-3 bg-black border border-neutral-800 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:border-transparent transition-all"
                  required
                />
              </div>

              <div>
                <label className="block text-gray-300 text-sm font-medium mb-2">
                  {t('auth.password')}
                </label>
                <input
                  type="password"
                  aria-label="password"
                  placeholder={t('auth.enterPassword')}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  minLength={5}
                  className="w-full px-4 py-3 bg-black border border-neutral-800 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:border-transparent transition-all"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={state.loading}
                className="w-full py-3 bg-yellow-400 text-black font-semibold rounded-lg hover:bg-yellow-500 disabled:bg-neutral-700 disabled:text-gray-500 transition-colors duration-200 mt-6 shadow-lg shadow-yellow-400/30 hover:shadow-yellow-400/50"
              >
                {state.loading ? t('auth.loggingIn') : t('auth.login')}
              </button>
            </form>
          ) : (
            <form onSubmit={handleSignup} className="space-y-5">
              <h2 className="text-2xl font-bold text-white mb-6 text-center">
                {t('auth.createAccount')}
              </h2>

              <div>
                <label className="block text-gray-300 text-sm font-medium mb-2">
                  {t('auth.username')}
                </label>
                <input
                  type="text"
                  aria-label="username"
                  placeholder={t('auth.chooseUsername')}
                  value={signupUsername}
                  onChange={(e) => setSignupUsername(e.target.value)}
                  maxLength={10}
                  minLength={3}
                  className="w-full px-4 py-3 bg-black border border-neutral-800 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:border-transparent transition-all"
                  required
                />
              </div>

              <div>
                <label className="block text-gray-300 text-sm font-medium mb-2">
                  {t('auth.email')}
                </label>
                <input
                  type="email"
                  aria-label="email"
                  placeholder={t('auth.enterEmail')}
                  value={signupEmail}
                  onChange={(e) => setSignupEmail(e.target.value)}
                  className="w-full px-4 py-3 bg-black border border-neutral-800 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:border-transparent transition-all"
                  required
                />
              </div>

              <div>
                <label className="block text-gray-300 text-sm font-medium mb-2">
                  {t('auth.password')}
                </label>
                <input
                  type="password"
                  aria-label="password"
                  placeholder={t('auth.createPassword')}
                  value={signupPassword}
                  onChange={(e) => setSignupPassword(e.target.value)}
                  minLength={8}
                  className="w-full px-4 py-3 bg-black border border-neutral-800 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:border-transparent transition-all"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">
                  {t('auth.passwordRequirements')}
                </p>
              </div>

              <button
                type="submit"
                disabled={state.loading}
                className="w-full py-3 bg-yellow-400 text-black font-semibold rounded-lg hover:bg-yellow-500 disabled:bg-neutral-700 disabled:text-gray-500 transition-colors duration-200 mt-6 shadow-lg shadow-yellow-400/30 hover:shadow-yellow-400/50"
              >
                {state.loading ? t('auth.creatingAccount') : t('auth.signup')}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default Login;
