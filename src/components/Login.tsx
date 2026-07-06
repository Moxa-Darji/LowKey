import React, { useState } from 'react';
import { motion } from 'motion/react';
import { User, Lock, ArrowRight } from 'lucide-react';
import logoPng from '../logo.png';

interface LoginProps {
  onLoginSuccess: (username: string) => boolean;
  setCurrentPage: (page: 'home' | 'login' | 'register' | 'setup' | 'dashboard') => void;
}

export default function Login({ onLoginSuccess, setCurrentPage }: LoginProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!username.trim() || !password.trim()) {
      setError('Please fill in all fields.');
      return;
    }

    // Attempt login — routing (setup or dashboard) is handled by App.tsx checkSetupAndRoute
    const success = onLoginSuccess(username.trim());
    if (!success) {
      setError('User not found. Try registering or use "demo" as username.');
    }
  };

  return (
    <div className="relative min-h-[85vh] flex flex-col items-center justify-center px-6 py-12">
      {/* Glow highlight behind card */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 glowing-radial-green pointer-events-none opacity-40 blur-xl" />

      {/* Top Logo */}
      <div 
        onClick={() => setCurrentPage('home')}
        className="flex items-center gap-3 cursor-pointer group mb-8 relative z-10"
        id="login-logo-container"
      >
          <img src={logoPng} alt="Lowkey Logo" className="w-11 h-11 object-contain group-hover:scale-105 transition-transform duration-300" referrerPolicy="no-referrer" />
        <span className="font-display font-bold text-2xl text-white tracking-wide group-hover:text-brand-green transition-colors duration-300">
          Lowkey
        </span>
      </div>

      {/* Main Glass Login Card */}
      <motion.div 
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="glass-card w-full max-w-md p-8 sm:p-10 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] border border-white/[0.05] relative z-10"
        id="login-card"
      >
        <div className="mb-8">
          <h2 className="font-display font-bold text-2xl text-white tracking-tight mb-2" id="login-title">
            Welcome back
          </h2>
          <p className="text-gray-400 text-sm font-sans" id="login-subtitle">
            Log in to your Lowkey account to continue.
          </p>
        </div>

        {error && (
          <div className="mb-6 px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-mono" id="login-error">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5" id="login-form">
          {/* Username */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 font-mono" htmlFor="username">
              Username
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-gray-500">
                <User className="w-4 h-4" />
              </span>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter your username"
                className="input-glass w-full pl-10 pr-4 py-3 rounded-lg text-sm text-white font-mono placeholder:text-gray-600 focus:outline-none"
              />
            </div>
            <p className="text-gray-500 text-[10px] font-mono leading-none">Tip: Use username "demo" for quick inspection</p>
          </div>

          {/* Password */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 font-mono" htmlFor="password">
              Password
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-gray-500">
                <Lock className="w-4 h-4" />
              </span>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="input-glass w-full pl-10 pr-4 py-3 rounded-lg text-sm text-white font-mono placeholder:text-gray-600 focus:outline-none"
              />
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 py-3 bg-brand-green hover:bg-emerald-400 text-black font-semibold rounded-lg transition-all duration-300 shadow-[0_0_20px_rgba(16,185,129,0.15)] hover:shadow-[0_0_25px_rgba(16,185,129,0.3)] mt-8"
            id="btn-login-submit"
          >
            Log In
            <ArrowRight className="w-4 h-4 text-black font-bold" />
          </button>
        </form>
      </motion.div>

      {/* Register Redirect Card */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="glass-card w-full max-w-md p-6 mt-5 rounded-xl border border-white/[0.04] text-center flex flex-col items-center justify-center relative z-10"
        id="login-register-redirect"
      >
        <span className="text-gray-400 text-xs font-sans mb-3 block">Don't have an account?</span>
        <button
          onClick={() => setCurrentPage('register')}
          className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-sm font-semibold text-brand-green bg-emerald-500/5 hover:bg-emerald-500/10 border border-emerald-500/20 transition-all duration-200"
          id="btn-login-goto-register"
        >
          Register
          <ArrowRight className="w-4 h-4" />
        </button>
      </motion.div>
    </div>
  );
}
