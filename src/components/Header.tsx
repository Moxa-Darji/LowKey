import { Download, LogIn, LogOut, LayoutDashboard } from 'lucide-react';
import { User } from '../types';
import logoPng from '../logo.png';

interface HeaderProps {
  currentUser: User | null;
  currentPage: 'home' | 'login' | 'register' | 'setup' | 'dashboard';
  setCurrentPage: (page: 'home' | 'login' | 'register' | 'setup' | 'dashboard') => void;
  onLogout: () => void;
  onDownloadClick: () => void;
}

export default function Header({
  currentUser,
  currentPage,
  setCurrentPage,
  onLogout,
  onDownloadClick,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-50 w-full bg-[#060913]/75 backdrop-blur-md border-b border-white/[0.04]">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        {/* Logo */}
        <div 
          onClick={() => setCurrentPage(currentUser ? 'dashboard' : 'home')}
          className="flex items-center gap-2.5 cursor-pointer group"
          id="header-logo"
        >
          <img src={logoPng} alt="Lowkey Logo" className="w-9 h-9 object-contain group-hover:scale-105 transition-transform duration-300" referrerPolicy="no-referrer" />
          <span className="font-display font-semibold text-lg text-white tracking-wide group-hover:text-brand-green transition-colors duration-300">
            Lowkey
          </span>
        </div>

        {/* Navigation Buttons */}
        <div className="flex items-center gap-4" id="header-actions">
          {currentUser ? (
            <>
              <button
                onClick={() => setCurrentPage('dashboard')}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-200 ${
                  currentPage === 'dashboard' 
                    ? 'text-brand-green bg-emerald-500/5' 
                    : 'text-gray-400 hover:text-white hover:bg-white/[0.02]'
                }`}
                id="btn-goto-dashboard"
              >
                <LayoutDashboard className="w-4 h-4" />
                Dashboard
              </button>
              
              <div className="h-4 w-px bg-white/10 hidden sm:block" />
              
              <div className="flex items-center gap-2 px-3 py-1 bg-white/[0.03] border border-white/[0.05] rounded-full">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs text-gray-300 font-mono">@{currentUser.username}</span>
              </div>

              <button
                onClick={onLogout}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium text-gray-400 hover:text-red-400 hover:bg-red-500/5 transition-all duration-200"
                id="btn-logout"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Log Out</span>
              </button>
            </>
          ) : (
            <>
              <button
                onClick={onDownloadClick}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-gray-300 hover:text-white transition-colors duration-200"
                id="btn-nav-download"
              >
                <Download className="w-4 h-4 text-gray-400 group-hover:text-white" />
                Download
              </button>
              
              <button
                onClick={() => setCurrentPage('login')}
                className={`flex items-center gap-1.5 px-5 py-2.5 rounded-full text-sm font-semibold transition-all duration-300 ${
                  currentPage === 'login'
                    ? 'bg-brand-green text-black hover:bg-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.3)]'
                    : 'bg-emerald-500/10 text-brand-green hover:bg-brand-green hover:text-black border border-emerald-500/20 shadow-[0_0_15px_rgba(16,185,129,0.05)]'
                }`}
                id="btn-nav-login"
              >
                <LogIn className="w-4 h-4" />
                Log In
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
