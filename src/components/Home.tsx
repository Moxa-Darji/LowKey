import { motion } from 'motion/react';
import { 
  Download, 
  ArrowRight, 
  Clock, 
  FileText, 
  AlertTriangle, 
  Activity, 
  Eye, 
  ShieldAlert
} from 'lucide-react';
import logoPng from '../logo.png';

interface HomeProps {
  setCurrentPage: (page: 'home' | 'login' | 'register' | 'setup' | 'dashboard') => void;
  onDownloadClick: () => void;
  currentUser: any;
}

export default function Home({ setCurrentPage, onDownloadClick, currentUser }: HomeProps) {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.15,
        delayChildren: 0.1,
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: 'easeOut' } }
  };

  return (
    <div className="relative min-h-screen text-gray-100 flex flex-col items-center">
      {/* Top Header Glowing radial light overlay */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[500px] glowing-bg pointer-events-none" />

      {/* Hero Section */}
      <section className="relative z-10 max-w-4xl mx-auto px-6 pt-20 pb-24 text-center flex flex-col items-center">
        {/* Small AI Badge */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/5 border border-emerald-500/20 text-xs text-brand-green font-medium mb-8 shadow-[0_0_15px_rgba(16,185,129,0.08)]"
          id="hero-badge"
        >
          <img src={logoPng} alt="Logo" className="w-3.5 h-3.5 object-contain" referrerPolicy="no-referrer" />
          <span>AI-powered compliance, made effortless</span>
        </motion.div>

        {/* Main Header */}
        <motion.h1 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1 }}
          className="font-display font-bold text-4xl sm:text-6xl text-white tracking-tight leading-[1.1] mb-6"
          id="hero-title"
        >
          Stay compliant.{' '}
          <span className="text-brand-green drop-shadow-[0_0_30px_rgba(16,185,129,0.3)]">
            Catch every leak.
          </span>
        </motion.h1>

        {/* Description Subtext */}
        <motion.p 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2 }}
          className="text-gray-400 text-base sm:text-lg max-w-2xl leading-relaxed mb-10 font-sans"
          id="hero-subtitle"
        >
          Lowkey monitors your data 24/7, reads any file type, and instantly reveals every data leak — so nothing slips through the cracks.
        </motion.p>

        {/* Action Buttons */}
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.3 }}
          className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto"
          id="hero-cta-buttons"
        >
          <button
            onClick={onDownloadClick}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-7 py-3.5 bg-brand-green hover:bg-emerald-400 text-black font-semibold rounded-lg transition-all duration-300 shadow-[0_0_30px_rgba(16,185,129,0.25)] hover:shadow-[0_0_35px_rgba(16,185,129,0.4)] active:scale-[0.98]"
            id="btn-hero-download"
          >
            <Download className="w-5 h-5" />
            Download Lowkey
          </button>
          
          <button
            onClick={() => {
              if (currentUser) {
                setCurrentPage('dashboard');
              } else {
                setCurrentPage('register');
              }
            }}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-7 py-3.5 bg-white/[0.03] hover:bg-white/[0.08] text-white font-medium rounded-lg border border-white/[0.08] hover:border-white/[0.15] transition-all duration-300 active:scale-[0.98]"
            id="btn-hero-explore"
          >
            Explore features
            <ArrowRight className="w-4 h-4 text-gray-400" />
          </button>
        </motion.div>
      </section>

      {/* Feature Cards Grid (Everything you need to stay secure) */}
      <section className="relative z-10 w-full max-w-7xl mx-auto px-6 py-16 border-t border-white/[0.03]" id="features">
        <div className="text-center mb-14">
          <h2 className="font-display font-bold text-2xl sm:text-4xl text-white tracking-tight mb-3" id="features-title">
            Everything you need to stay secure
          </h2>
          <p className="text-gray-400 text-sm sm:text-base max-w-lg mx-auto" id="features-subtitle">
            A complete compliance toolkit, distilled into the features that matter most.
          </p>
        </div>

        <motion.div 
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-100px' }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6"
          id="features-grid"
        >
          {/* Card 1 */}
          <motion.div 
            variants={itemVariants}
            className="glass-card glass-card-hover p-8 rounded-2xl flex flex-col items-start gap-4 transition-all duration-300 cursor-default group"
          >
            <div className="w-12 h-12 rounded-xl bg-emerald-500/5 border border-emerald-500/10 flex items-center justify-center group-hover:border-emerald-500/30 group-hover:bg-emerald-500/10 transition-all duration-300 shadow-[0_0_15px_rgba(16,185,129,0.03)]">
              <Clock className="w-5 h-5 text-brand-green" />
            </div>
            <div>
              <h3 className="text-white font-semibold text-lg mb-2 group-hover:text-brand-green transition-colors duration-300">
                24/7 Monitoring
              </h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                Continuous, always-on surveillance of your systems. Lowkey never sleeps so your compliance posture is protected around the clock.
              </p>
            </div>
          </motion.div>

          {/* Card 2 */}
          <motion.div 
            variants={itemVariants}
            className="glass-card glass-card-hover p-8 rounded-2xl flex flex-col items-start gap-4 transition-all duration-300 cursor-default group"
          >
            <div className="w-12 h-12 rounded-xl bg-emerald-500/5 border border-emerald-500/10 flex items-center justify-center group-hover:border-emerald-500/30 group-hover:bg-emerald-500/10 transition-all duration-300 shadow-[0_0_15px_rgba(16,185,129,0.03)]">
              <FileText className="w-5 h-5 text-brand-green" />
            </div>
            <div>
              <h3 className="text-white font-semibold text-lg mb-2 group-hover:text-brand-green transition-colors duration-300">
                Access Any File Type
              </h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                From documents and spreadsheets to logs, code, and binaries — Lowkey can read and analyze virtually any file format seamlessly.
              </p>
            </div>
          </motion.div>

          {/* Card 3 */}
          <motion.div 
            variants={itemVariants}
            className="glass-card glass-card-hover p-8 rounded-2xl flex flex-col items-start gap-4 transition-all duration-300 cursor-default group"
          >
            <div className="w-12 h-12 rounded-xl bg-emerald-500/5 border border-emerald-500/10 flex items-center justify-center group-hover:border-emerald-500/30 group-hover:bg-emerald-500/10 transition-all duration-300 shadow-[0_0_15px_rgba(16,185,129,0.03)]">
              <AlertTriangle className="w-5 h-5 text-brand-green" />
            </div>
            <div>
              <h3 className="text-white font-semibold text-lg mb-2 group-hover:text-brand-green transition-colors duration-300">
                Data Leaks Detected
              </h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                Every detected data leak is surfaced instantly with full context, severity, and remediation guidance in one clear interactive dashboard.
              </p>
            </div>
          </motion.div>
        </motion.div>

        {/* Interactive stats row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12 pt-8 border-t border-white/[0.03]" id="stats-row">
          <div className="flex items-center gap-4 px-6 py-4 rounded-xl bg-white/[0.01] border border-white/[0.02]">
            <Activity className="w-5 h-5 text-brand-green shrink-0" />
            <div>
              <p className="text-white font-semibold text-lg font-mono">99.9%</p>
              <p className="text-gray-400 text-xs">Uptime monitoring guarantee</p>
            </div>
          </div>
          <div className="flex items-center gap-4 px-6 py-4 rounded-xl bg-white/[0.01] border border-white/[0.02]">
            <Eye className="w-5 h-5 text-brand-green shrink-0" />
            <div>
              <p className="text-white font-semibold text-lg font-mono">Any</p>
              <p className="text-gray-400 text-xs">File format automatically scanned</p>
            </div>
          </div>
          <div className="flex items-center gap-4 px-6 py-4 rounded-xl bg-white/[0.01] border border-white/[0.02]">
            <ShieldAlert className="w-5 h-5 text-brand-green shrink-0" />
            <div>
              <p className="text-white font-semibold text-lg font-mono">Real-time</p>
              <p className="text-gray-400 text-xs">Leak identification & alert dispatch</p>
            </div>
          </div>
        </div>
      </section>

      {/* Get Started Section */}
      <section className="relative z-10 w-full max-w-7xl mx-auto px-6 py-16 flex flex-col items-center text-center mt-8">
        <div className="glowing-radial-green absolute inset-0 -z-10 pointer-events-none opacity-40" />
        
        <h2 className="font-display font-bold text-3xl sm:text-4xl text-white tracking-tight mb-3" id="cta-title">
          Get started with Lowkey today
        </h2>
        <p className="text-gray-400 text-sm sm:text-base max-w-md mb-8" id="cta-subtitle">
          Download the app and put compliance on autopilot in minutes.
        </p>

        <button
          onClick={onDownloadClick}
          className="flex items-center gap-2 px-7 py-3.5 bg-brand-green hover:bg-emerald-400 text-black font-semibold rounded-lg transition-all duration-300 shadow-[0_0_25px_rgba(16,185,129,0.2)] hover:shadow-[0_0_35px_rgba(16,185,129,0.35)] active:scale-[0.98]"
          id="btn-cta-download"
        >
          <Download className="w-5 h-5" />
          Download Lowkey
        </button>
      </section>
    </div>
  );
}
