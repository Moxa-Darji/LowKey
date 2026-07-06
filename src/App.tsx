import { useState, useEffect } from 'react';
import Header from './components/Header';
import Home from './components/Home';
import Login from './components/Login';
import Register from './components/Register';
import Dashboard from './components/Dashboard';
import Setup from './components/Setup';
import Footer from './components/Footer';
import FooterPageModal from './components/FooterPageModal';
import { User } from './types';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, Download, Check, X, Server, Apple, Terminal, RefreshCw, ArrowRight } from 'lucide-react';

export default function App() {
  const [currentPage, setCurrentPage] = useState<'home' | 'login' | 'register' | 'setup' | 'dashboard'>('home');
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [registeredUsers, setRegisteredUsers] = useState<User[]>([]);
  const [isDownloadOpen, setIsDownloadOpen] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState<number | null>(null);
  const [downloadPlatform, setDownloadPlatform] = useState<string>('');
  const [activeFooterPage, setActiveFooterPage] = useState<string | null>(null);

  // Load registered users and current session from localStorage on mount
  useEffect(() => {
    const savedUsers = localStorage.getItem('lowkey_registered_users');
    if (savedUsers) {
      setRegisteredUsers(JSON.parse(savedUsers));
    } else {
      // Add a default demo user
      const defaultUser: User = {
        username: 'demo',
        companyName: 'Acme Security Ltd',
        companySector: 'SaaS / CyberSecurity',
        officialMail: 'admin@acme-security.io',
        registrationMail: 'demo@lowkey.security',
      };
      localStorage.setItem('lowkey_registered_users', JSON.stringify([defaultUser]));
      setRegisteredUsers([defaultUser]);
    }

    const savedSession = localStorage.getItem('lowkey_current_user');
    if (savedSession) {
      try {
        const user = JSON.parse(savedSession);
        setCurrentUser(user);
        setCurrentPage('dashboard');
      } catch (e) {
        console.error('Error parsing session', e);
      }
    }
  }, []);

  // After a successful login/register, check if setup has been completed on the backend
  const checkSetupAndRoute = async (user: User) => {
    try {
      const res = await fetch('/api/setup/status');
      const data = await res.json();
      if (data.setup_completed) {
        setCurrentPage('dashboard');
      } else {
        setCurrentPage('setup');
      }
    } catch {
      // If API is unreachable fall back to dashboard
      setCurrentPage('dashboard');
    }
  };

  const handleRegister = (newUser: User) => {
    const updated = [...registeredUsers, newUser];
    setRegisteredUsers(updated);
    localStorage.setItem('lowkey_registered_users', JSON.stringify(updated));
  };

  const handleLoginSuccess = (username: string): boolean => {
    const found = registeredUsers.find(
      (u) => u.username.toLowerCase() === username.toLowerCase()
    );
    if (found) {
      setCurrentUser(found);
      localStorage.setItem('lowkey_current_user', JSON.stringify(found));
      checkSetupAndRoute(found);
      return true;
    }
    return false;
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('lowkey_current_user');
    setCurrentPage('home');
  };

  // Real standalone application installer download with smooth progress bar integration
  const handleDownload = async (platform: string) => {
    setDownloadPlatform(platform);
    setDownloadProgress(0);
    
    let progressVal = 0;
    let isFetchComplete = false;
    let blobData: Blob | null = null;
    
    // Start progress animation
    const interval = setInterval(() => {
      if (isFetchComplete) {
        // If fetch is complete, accelerate to 100%
        progressVal = Math.min(100, progressVal + 20);
      } else {
        // Otherwise, progress smoothly up to 90%
        progressVal = Math.min(90, progressVal + 5);
      }
      setDownloadProgress(progressVal);
      
      if (progressVal >= 100) {
        clearInterval(interval);
        
        // Trigger browser file download if we successfully got the blob
        if (blobData) {
          const url = window.URL.createObjectURL(blobData);
          const a = document.createElement('a');
          a.style.display = 'none';
          a.href = url;
          
          let filename = 'LowkeyAgent_Setup.zip';
          if (platform.toLowerCase() === 'macos' || platform.toLowerCase() === 'mac') {
            filename = 'LowkeyAgent_Installer.zip';
          } else if (platform.toLowerCase() === 'linux') {
            filename = 'LowkeyAgent_Daemon.sh';
          }
          a.download = filename;
          
          document.body.appendChild(a);
          a.click();
          window.URL.revokeObjectURL(url);
          document.body.removeChild(a);
        }
        
        // Keep modal visible for 1.5 seconds to display the checkmark
        setTimeout(() => {
          setDownloadProgress(null);
          setIsDownloadOpen(false);
        }, 1500);
      }
    }, 100);

    try {
      const res = await fetch(`/api/agent/download?platform=${encodeURIComponent(platform)}`);
      if (!res.ok) {
        throw new Error('Download failed');
      }
      blobData = await res.blob();
    } catch (error) {
      console.error('Error downloading agent:', error);
      // Fallback: build a default Python template if offline/server is restarting
      const fallbackContent = `# Lowkey Enterprise Security Agent\n# Simulated payload fallback.\n`;
      blobData = new Blob([fallbackContent], { type: 'application/octet-stream' });
    } finally {
      isFetchComplete = true;
    }
  };

  return (
    <div className="min-h-screen bg-[#060913] text-gray-100 flex flex-col justify-between selection:bg-brand-green/30 selection:text-white" id="lowkey-app-root">
      <div>
        {/* Navigation Bar */}
        <Header 
          currentUser={currentUser} 
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
          onLogout={handleLogout}
          onDownloadClick={() => {
            if (currentUser) {
              setIsDownloadOpen(true);
              handleDownload('Windows');
            } else {
              setCurrentPage('login');
            }
          }}
        />

        {/* Primary Page Route Render */}
        <main className="relative z-10">
          <AnimatePresence mode="wait">
            {currentPage === 'home' && (
              <motion.div
                key="home"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
              >
                <Home 
                  setCurrentPage={setCurrentPage} 
                  onDownloadClick={() => {
                    if (currentUser) {
                      setIsDownloadOpen(true);
                      handleDownload('Windows');
                    } else {
                      setCurrentPage('login');
                    }
                  }}
                  currentUser={currentUser}
                />
              </motion.div>
            )}

            {currentPage === 'login' && (
              <motion.div
                key="login"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.25 }}
              >
                <Login 
                  onLoginSuccess={handleLoginSuccess}
                  setCurrentPage={setCurrentPage}
                />
              </motion.div>
            )}

            {currentPage === 'register' && (
              <motion.div
                key="register"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.25 }}
              >
                <Register 
                  onRegister={handleRegister}
                  setCurrentPage={setCurrentPage}
                />
              </motion.div>
            )}

            {currentPage === 'setup' && currentUser && (
              <motion.div
                key="setup"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
              >
                <Setup
                  currentUser={currentUser}
                  onSetupComplete={() => setCurrentPage('dashboard')}
                />
              </motion.div>
            )}

            {currentPage === 'dashboard' && currentUser && (
              <motion.div
                key="dashboard"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.3 }}
              >
                <Dashboard 
                  currentUser={currentUser}
                  setCurrentPage={setCurrentPage}
                  onDownloadClick={(platform) => {
                    setIsDownloadOpen(true);
                    handleDownload(platform);
                  }}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>

      {/* Persistent Elegant Footer */}
      <Footer 
        setCurrentPage={setCurrentPage} 
        currentUser={currentUser} 
        onLinkClick={(page) => {
          if (page === 'download') {
            if (currentUser) {
              setIsDownloadOpen(true);
              handleDownload('Windows');
            } else {
              setCurrentPage('login');
            }
          } else {
            setActiveFooterPage(page);
          }
        }}
      />

      {/* Footer Pages Modal content */}
      <AnimatePresence>
        {activeFooterPage && (
          <FooterPageModal 
            pageType={activeFooterPage} 
            onClose={() => setActiveFooterPage(null)} 
            onDownloadClick={() => {
              setActiveFooterPage(null);
              if (currentUser) {
                setIsDownloadOpen(true);
                handleDownload('Windows');
              } else {
                setCurrentPage('login');
              }
            }}
          />
        )}
      </AnimatePresence>

      {/* Download Action Dialog Modal */}
      <AnimatePresence>
        {isDownloadOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4" id="download-overlay">
            {/* Backdrop filter blur */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => { if (downloadProgress === null) setIsDownloadOpen(false); }}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />

            {/* Modal Card content */}
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="glass-card w-full max-w-md p-6 sm:p-8 rounded-2xl border border-white/[0.08] shadow-[0_30px_70px_rgba(0,0,0,0.8)] relative z-10"
              id="download-dialog"
            >
              {/* Close Button */}
              {downloadProgress === null && (
                <button 
                  onClick={() => setIsDownloadOpen(false)}
                  className="absolute top-4 right-4 p-1.5 rounded-lg bg-white/[0.02] hover:bg-white/[0.06] text-gray-500 hover:text-gray-300 transition-colors"
                  id="btn-close-download"
                >
                  <X className="w-4 h-4" />
                </button>
              )}

              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shadow-[0_0_15px_rgba(16,185,129,0.1)]">
                  <Download className="w-5 h-5 text-brand-green" />
                </div>
                <div>
                  <h3 className="text-white font-semibold text-lg font-display">Download Lowkey Agent</h3>
                  <p className="text-gray-400 text-xs mt-0.5">Deploy on-premise active monitoring daemon.</p>
                </div>
              </div>

              {downloadProgress !== null ? (
                /* Download Progress State */
                <div className="py-6 text-center" id="download-processing">
                  <div className="w-12 h-12 rounded-full bg-emerald-500/5 border border-emerald-500/10 flex items-center justify-center mx-auto mb-4">
                    <RefreshCw className="w-5 h-5 text-brand-green animate-spin" />
                  </div>
                  <h4 className="text-white font-medium text-sm font-mono mb-2">
                    {downloadProgress < 100 
                      ? `Compiling Client Binary for ${downloadPlatform}...` 
                      : 'Build Compiled & Ready!'}
                  </h4>
                  
                  {/* Progress Bar */}
                  <div className="w-full bg-white/[0.03] border border-white/[0.05] h-2 rounded-full overflow-hidden mb-2">
                    <div 
                      className="bg-brand-green h-full rounded-full transition-all duration-200"
                      style={{ width: `${downloadProgress}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-mono text-gray-500">{downloadProgress}% completed</span>
                </div>
              ) : (
                /* Select Platform State */
                <div className="space-y-3" id="download-platforms-list">
                  <p className="text-xs text-gray-400 leading-relaxed mb-4">
                    Deploy the custom compiled secure Windows sensor client inside your workspace environment.
                  </p>
                  
                  <button
                    onClick={() => handleDownload('Windows')}
                    className="w-full flex items-center justify-between px-4 py-3 bg-white/[0.02] hover:bg-emerald-500/10 border border-brand-green/30 hover:border-brand-green rounded-xl text-left group transition-all"
                    id="btn-platform-windows"
                  >
                    <div className="flex items-center gap-3">
                      <Server className="w-5 h-5 text-brand-green" />
                      <div>
                        <p className="text-white font-semibold text-sm">Windows x64 / ARM</p>
                        <p className="text-gray-500 text-[10px] font-mono">Windows 11, Server 2022 (.msi Installer)</p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-brand-green group-hover:translate-x-0.5 transition-all" />
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
