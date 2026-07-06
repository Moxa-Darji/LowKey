import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Building, Briefcase, Mail, User, Lock, ArrowRight } from 'lucide-react';
import { User as UserType } from '../types';
import logoPng from '../logo.png';

interface RegisterProps {
  onRegister: (newUser: UserType) => void;
  setCurrentPage: (page: 'home' | 'login' | 'register' | 'setup' | 'dashboard') => void;
}

export default function Register({ onRegister, setCurrentPage }: RegisterProps) {
  const [companyName, setCompanyName] = useState('');
  const [companySector, setCompanySector] = useState('');
  const [officialMail, setOfficialMail] = useState('');
  const [username, setUsername] = useState('');
  const [registrationMail, setRegistrationMail] = useState('');
  const [password, setPassword] = useState('');
  
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (
      !companyName.trim() ||
      !companySector.trim() ||
      !officialMail.trim() ||
      !username.trim() ||
      !registrationMail.trim() ||
      !password.trim()
    ) {
      setError('Please fill in all the required fields.');
      return;
    }

    // Check email format briefly
    if (!officialMail.includes('@') || !registrationMail.includes('@')) {
      setError('Please enter valid email addresses.');
      return;
    }

    // Create the user object
    const newUser: UserType = {
      username: username.trim().toLowerCase(),
      companyName: companyName.trim(),
      companySector: companySector.trim(),
      officialMail: officialMail.trim(),
      registrationMail: registrationMail.trim()
    };

    // Save and call parent handler
    onRegister(newUser);
    setSuccess(true);
    
    // Auto redirect to login after 2 seconds
    setTimeout(() => {
      setCurrentPage('login');
    }, 2000);
  };

  return (
    <div className="relative min-h-[90vh] flex flex-col items-center justify-center px-6 py-12">
      {/* Background glow overlay */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 glowing-radial-green pointer-events-none opacity-30 blur-2xl" />

      {/* Brand logo */}
      <div 
        onClick={() => setCurrentPage('home')}
        className="flex items-center gap-3 cursor-pointer group mb-8 relative z-10"
        id="register-logo-container"
      >
          <img src={logoPng} alt="Lowkey Logo" className="w-11 h-11 object-contain group-hover:scale-105 transition-transform duration-300" referrerPolicy="no-referrer" />
        <span className="font-display font-bold text-2xl text-white tracking-wide group-hover:text-brand-green transition-colors duration-300">
          Lowkey
        </span>
      </div>

      {/* Registration Card */}
      <motion.div 
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="glass-card w-full max-w-xl p-8 sm:p-10 rounded-2xl shadow-[0_25px_60px_rgba(0,0,0,0.6)] border border-white/[0.05] relative z-10"
        id="register-card"
      >
        <div className="mb-8">
          <h2 className="font-display font-bold text-2xl text-white tracking-tight mb-2" id="register-title">
            Create your account
          </h2>
          <p className="text-gray-400 text-sm font-sans" id="register-subtitle">
            Register your company to get started with Lowkey.
          </p>
        </div>

        {success ? (
          <div className="py-8 text-center" id="register-success">
            <div className="flex items-center justify-center mx-auto mb-4">
              <img src={logoPng} alt="Lowkey Logo" className="w-16 h-16 object-contain animate-bounce" referrerPolicy="no-referrer" />
            </div>
            <h3 className="text-white font-bold text-xl mb-1">Registration Complete!</h3>
            <p className="text-gray-400 text-sm mb-4">Your Lowkey account has been created successfully.</p>
            <p className="text-brand-green text-xs font-mono">Redirecting you to Log In...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6" id="register-form">
            {error && (
              <div className="px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-mono" id="register-error">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {/* Company Name */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 font-mono" htmlFor="company-name">
                  Company Name
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-gray-500">
                    <Building className="w-4 h-4" />
                  </span>
                  <input
                    id="company-name"
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Acme Inc."
                    className="input-glass w-full pl-10 pr-4 py-3 rounded-lg text-sm text-white placeholder:text-gray-600 focus:outline-none"
                  />
                </div>
              </div>

              {/* Company Working Sector */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 font-mono" htmlFor="company-sector">
                  Company Working Sector
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-gray-500">
                    <Briefcase className="w-4 h-4" />
                  </span>
                  <input
                    id="company-sector"
                    type="text"
                    value={companySector}
                    onChange={(e) => setCompanySector(e.target.value)}
                    placeholder="e.g. Finance, Healthcare, SaaS"
                    className="input-glass w-full pl-10 pr-4 py-3 rounded-lg text-sm text-white placeholder:text-gray-600 focus:outline-none"
                  />
                </div>
              </div>

              {/* Company Official Mail ID */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 font-mono" htmlFor="official-mail">
                  Company's Official Mail ID
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-gray-500">
                    <Mail className="w-4 h-4" />
                  </span>
                  <input
                    id="official-mail"
                    type="email"
                    value={officialMail}
                    onChange={(e) => setOfficialMail(e.target.value)}
                    placeholder="contact@company.com"
                    className="input-glass w-full pl-10 pr-4 py-3 rounded-lg text-sm text-white font-mono placeholder:text-gray-600 focus:outline-none"
                  />
                </div>
              </div>

              {/* Username */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 font-mono" htmlFor="reg-username">
                  Username
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-gray-500">
                    <User className="w-4 h-4" />
                  </span>
                  <input
                    id="reg-username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="your-username"
                    className="input-glass w-full pl-10 pr-4 py-3 rounded-lg text-sm text-white font-mono placeholder:text-gray-600 focus:outline-none"
                  />
                </div>
              </div>

              {/* Registration Mail */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 font-mono" htmlFor="reg-mail">
                  Registration Mail
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-gray-500">
                    <Mail className="w-4 h-4" />
                  </span>
                  <input
                    id="reg-mail"
                    type="email"
                    value={registrationMail}
                    onChange={(e) => setRegistrationMail(e.target.value)}
                    placeholder="you@company.com"
                    className="input-glass w-full pl-10 pr-4 py-3 rounded-lg text-sm text-white font-mono placeholder:text-gray-600 focus:outline-none"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 font-mono" htmlFor="reg-password">
                  Password
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-gray-500">
                    <Lock className="w-4 h-4" />
                  </span>
                  <input
                    id="reg-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a password"
                    className="input-glass w-full pl-10 pr-4 py-3 rounded-lg text-sm text-white placeholder:text-gray-600 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Register button */}
            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 py-3.5 bg-brand-green hover:bg-emerald-400 text-black font-semibold rounded-lg transition-all duration-300 shadow-[0_0_20px_rgba(16,185,129,0.15)] hover:shadow-[0_0_25px_rgba(16,185,129,0.3)] mt-6"
              id="btn-register-submit"
            >
              Register
              <ArrowRight className="w-4 h-4 text-black font-bold" />
            </button>
          </form>
        )}

        {/* Login Redirect */}
        {!success && (
          <div className="mt-8 pt-6 border-t border-white/[0.04] text-center" id="register-login-redirect">
            <span className="text-gray-500 text-sm">Already have an account? </span>
            <button
              onClick={() => setCurrentPage('login')}
              className="text-brand-green hover:text-emerald-300 font-semibold text-sm transition-colors duration-200"
              id="btn-register-goto-login"
            >
              Log In
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
}
