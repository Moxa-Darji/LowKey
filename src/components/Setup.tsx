import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Shield, ChevronRight, ChevronLeft, Check, Plus, X, Folder,
  Tag, Building2, User, Lock, AlertTriangle, Zap, FolderOpen,
  ShieldAlert, Terminal
} from 'lucide-react';
import { User as UserType } from '../types';

interface SetupProps {
  currentUser: UserType;
  onSetupComplete: () => void;
}

interface KeywordEntry {
  word: string;
  severity: 'Critical' | 'High' | 'Medium';
}

const DEPARTMENTS = [
  { name: 'Engineering', icon: Terminal, desc: 'Core development & code repositories' },
  { name: 'Finance', icon: Building2, desc: 'Accounting, payroll & payment systems' },
  { name: 'HR', icon: User, desc: 'Personnel data & recruitment records' },
  { name: 'Operations', icon: Zap, desc: 'DevOps, cloud config & infrastructure' },
  { name: 'Legal', icon: ShieldAlert, desc: 'Contracts, compliance & regulatory docs' },
  { name: 'Security', icon: Shield, desc: 'SecOps, triage & red-team operations' },
];

const SEV_COLORS: Record<string, string> = {
  Critical: 'bg-red-500/15 text-red-400 border-red-500/25',
  High:     'bg-amber-500/15 text-amber-400 border-amber-500/25',
  Medium:   'bg-blue-500/15 text-blue-400 border-blue-500/25',
};

const TOTAL_STEPS = 4;

export default function Setup({ currentUser, onSetupComplete }: SetupProps) {
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState<1 | -1>(1);

  // Step 1 — Identity
  const [adminPassword, setAdminPassword] = useState('');
  const [agentName, setAgentName] = useState(currentUser.username || '');

  // Step 2 — Department
  const [department, setDepartment] = useState('');

  // Step 3 — Watch folder
  const [watchPath, setWatchPath] = useState('');
  const [defaultWatchPath, setDefaultWatchPath] = useState('');

  // Step 4 — Keywords
  const [keywords, setKeywords] = useState<KeywordEntry[]>([]);
  const [kwInput, setKwInput] = useState('');
  const [kwSeverity, setKwSeverity] = useState<'Critical' | 'High' | 'Medium'>('High');

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  // Fetch default watch path from API on mount
  useEffect(() => {
    fetch('/api/status')
      .then(r => r.json())
      .then(data => {
        const wp = data?.device?.watch_path || data?.watch_folder || '';
        setDefaultWatchPath(wp);
        if (!watchPath) setWatchPath(wp);
      })
      .catch(() => {});
  }, []);

  const goNext = () => {
    setError('');
    if (step === 1 && !adminPassword.trim()) {
      setError('Please enter your admin password to continue.');
      return;
    }
    if (step === 2 && !department) {
      setError('Please select a department.');
      return;
    }
    if (step === 3 && !watchPath.trim()) {
      setError('Please specify a watch folder path.');
      return;
    }
    setDirection(1);
    setStep(s => Math.min(s + 1, TOTAL_STEPS));
  };

  const goBack = () => {
    setError('');
    setDirection(-1);
    setStep(s => Math.max(s - 1, 1));
  };

  const addKeyword = () => {
    const trimmed = kwInput.trim().toLowerCase();
    if (!trimmed) return;
    if (keywords.find(k => k.word === trimmed)) { setKwInput(''); return; }
    setKeywords(prev => [...prev, { word: trimmed, severity: kwSeverity }]);
    setKwInput('');
  };

  const removeKeyword = (idx: number) => setKeywords(prev => prev.filter((_, i) => i !== idx));

  const handleFinish = async () => {
    setSubmitting(true);
    setError('');
    try {
      // Generate a device token for this agent
      const deviceToken = `LK-${agentName.replace(/\s+/g, '-').toUpperCase().slice(0, 8)}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

      const body = {
        adminUser: currentUser.registrationMail || currentUser.username,
        adminPassword: adminPassword,
        department,
        deviceToken,
        watchPath: watchPath.trim() || defaultWatchPath,
        initialKeywords: keywords.map(k => ({ word: k.word, severity: k.severity })),
      };

      const res = await fetch('/api/setup/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Setup failed. Please check your credentials.');
        setSubmitting(false);
        return;
      }

      setDone(true);
      setTimeout(() => onSetupComplete(), 1800);
    } catch {
      setError('Network error. Please ensure the backend server is running.');
      setSubmitting(false);
    }
  };

  // Slide variants
  const variants = {
    enter: (d: number) => ({ opacity: 0, x: d * 40 }),
    center: { opacity: 1, x: 0 },
    exit:  (d: number) => ({ opacity: 0, x: d * -40 }),
  };

  if (done) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <motion.div
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-center space-y-4"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 14, delay: 0.1 }}
            className="w-20 h-20 bg-emerald-500/10 border-2 border-emerald-500/40 rounded-full flex items-center justify-center mx-auto shadow-[0_0_40px_rgba(16,185,129,0.25)]"
          >
            <Check className="w-9 h-9 text-brand-green" />
          </motion.div>
          <h2 className="text-white font-bold text-2xl font-display">Setup Complete!</h2>
          <p className="text-gray-400 text-sm">Launching your dashboard…</p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center px-4 py-16 overflow-hidden">
      {/* Ambient glow */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-emerald-500/[0.04] blur-[120px] pointer-events-none" />

      {/* Logo */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-2.5 mb-10"
      >
        <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center shadow-[0_0_20px_rgba(16,185,129,0.15)]">
          <Shield className="w-4.5 h-4.5 text-brand-green" />
        </div>
        <span className="font-display font-bold text-xl text-white tracking-wide">Lowkey</span>
        <span className="text-[10px] font-mono text-brand-green bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">SETUP</span>
      </motion.div>

      {/* Step progress dots */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="flex items-center gap-2 mb-8"
        id="setup-step-indicator"
      >
        {Array.from({ length: TOTAL_STEPS }).map((_, i) => {
          const stepNum = i + 1;
          const isActive = step === stepNum;
          const isDone = step > stepNum;
          return (
            <div key={i} className="flex items-center gap-2">
              <motion.div
                animate={{
                  width: isActive ? 28 : 8,
                  backgroundColor: isDone ? '#10b981' : isActive ? '#10b981' : '#1f2937',
                  borderColor: isDone || isActive ? '#10b981' : '#374151',
                }}
                transition={{ duration: 0.3 }}
                className="h-2 rounded-full border"
                style={{ minWidth: 8 }}
              />
              {i < TOTAL_STEPS - 1 && (
                <div className={`h-px w-6 transition-colors duration-500 ${step > stepNum ? 'bg-emerald-500/50' : 'bg-white/[0.06]'}`} />
              )}
            </div>
          );
        })}
      </motion.div>

      {/* Card */}
      <div className="w-full max-w-lg relative">
        <AnimatePresence mode="wait" custom={direction}>
          {/* ─── STEP 1: Identity ─── */}
          {step === 1 && (
            <motion.div
              key="step1"
              custom={direction}
              variants={variants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.28, ease: 'easeInOut' }}
              className="glass-card rounded-2xl p-8 sm:p-10 border border-white/[0.06] shadow-[0_30px_80px_rgba(0,0,0,0.5)]"
              id="setup-step-1"
            >
              <div className="mb-8">
                <div className="flex items-center gap-2 text-[10px] font-mono text-brand-green bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full w-fit mb-4">
                  <span>STEP 1 / {TOTAL_STEPS}</span>
                </div>
                <h2 className="text-white font-display font-bold text-2xl tracking-tight mb-1">Confirm Your Identity</h2>
                <p className="text-gray-400 text-sm leading-relaxed">
                  Verify your admin credentials to authorize this agent configuration on the Lowkey backend.
                </p>
              </div>

              <div className="space-y-5">
                {/* Agent / Admin name (pre-filled, read-only display) */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 font-mono">
                    Agent Name
                  </label>
                  <div className="flex items-center gap-3 input-glass px-4 py-3 rounded-lg">
                    <User className="w-4 h-4 text-brand-green shrink-0" />
                    <input
                      type="text"
                      value={agentName}
                      onChange={e => setAgentName(e.target.value)}
                      className="bg-transparent text-white text-sm font-mono w-full focus:outline-none placeholder:text-gray-600"
                      placeholder="Your name or agent label"
                      id="setup-agent-name"
                    />
                  </div>
                  <p className="text-gray-600 text-[10px] font-mono">This label identifies this node in the dashboard.</p>
                </div>

                {/* Company (read-only) */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 font-mono">
                    Organization
                  </label>
                  <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-white/[0.02] border border-white/[0.05]">
                    <Building2 className="w-4 h-4 text-gray-500 shrink-0" />
                    <span className="text-gray-400 text-sm font-mono">{currentUser.companyName || 'Acme Security Inc.'}</span>
                  </div>
                </div>

                {/* Password confirmation */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 font-mono">
                    Admin Password
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-gray-500">
                      <Lock className="w-4 h-4" />
                    </span>
                    <input
                      type="password"
                      value={adminPassword}
                      onChange={e => setAdminPassword(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && goNext()}
                      placeholder="Confirm your account password"
                      className="input-glass w-full pl-10 pr-4 py-3 rounded-lg text-sm text-white font-mono placeholder:text-gray-600 focus:outline-none"
                      id="setup-admin-password"
                    />
                  </div>
                  <p className="text-gray-600 text-[10px] font-mono">Use "demo" if you are logged in as the demo user.</p>
                </div>

                {error && (
                  <p className="text-red-400 text-xs font-mono bg-red-500/5 border border-red-500/15 px-3 py-2 rounded-lg" id="setup-error">
                    {error}
                  </p>
                )}
              </div>

              <button
                onClick={goNext}
                className="mt-8 w-full flex items-center justify-center gap-2 py-3 bg-brand-green hover:bg-emerald-400 text-black font-bold rounded-xl transition-all duration-200 shadow-[0_0_20px_rgba(16,185,129,0.2)] hover:shadow-[0_0_28px_rgba(16,185,129,0.35)]"
                id="setup-step1-next"
              >
                Continue <ChevronRight className="w-4 h-4" />
              </button>
            </motion.div>
          )}

          {/* ─── STEP 2: Department ─── */}
          {step === 2 && (
            <motion.div
              key="step2"
              custom={direction}
              variants={variants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.28, ease: 'easeInOut' }}
              className="glass-card rounded-2xl p-8 sm:p-10 border border-white/[0.06] shadow-[0_30px_80px_rgba(0,0,0,0.5)]"
              id="setup-step-2"
            >
              <div className="mb-6">
                <div className="flex items-center gap-2 text-[10px] font-mono text-brand-green bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full w-fit mb-4">
                  <span>STEP 2 / {TOTAL_STEPS}</span>
                </div>
                <h2 className="text-white font-display font-bold text-2xl tracking-tight mb-1">Select Department</h2>
                <p className="text-gray-400 text-sm leading-relaxed">
                  Which department will this monitoring agent be assigned to?
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 max-h-72 overflow-y-auto pr-1">
                {DEPARTMENTS.map(dept => {
                  const Icon = dept.icon;
                  const selected = department === dept.name;
                  return (
                    <button
                      key={dept.name}
                      onClick={() => { setDepartment(dept.name); setError(''); }}
                      className={`relative flex flex-col items-start p-4 rounded-xl border text-left transition-all duration-200 group ${
                        selected
                          ? 'bg-emerald-500/10 border-brand-green/50 shadow-[0_0_20px_rgba(16,185,129,0.12)]'
                          : 'bg-white/[0.02] border-white/[0.06] hover:bg-white/[0.04] hover:border-white/[0.12]'
                      }`}
                      id={`setup-dept-${dept.name.toLowerCase()}`}
                    >
                      {selected && (
                        <motion.div
                          layoutId="dept-selected"
                          className="absolute top-2 right-2 w-4 h-4 bg-brand-green rounded-full flex items-center justify-center"
                        >
                          <Check className="w-2.5 h-2.5 text-black" />
                        </motion.div>
                      )}
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center mb-2.5 transition-colors ${selected ? 'bg-emerald-500/20' : 'bg-white/[0.04] group-hover:bg-white/[0.07]'}`}>
                        <Icon className={`w-4 h-4 ${selected ? 'text-brand-green' : 'text-gray-400'}`} />
                      </div>
                      <p className={`font-semibold text-xs transition-colors ${selected ? 'text-brand-green' : 'text-white'}`}>{dept.name}</p>
                      <p className="text-[10px] text-gray-500 leading-tight mt-0.5">{dept.desc}</p>
                    </button>
                  );
                })}
              </div>

              {error && (
                <p className="mt-4 text-red-400 text-xs font-mono bg-red-500/5 border border-red-500/15 px-3 py-2 rounded-lg">
                  {error}
                </p>
              )}

              <div className="flex gap-3 mt-7">
                <button onClick={goBack} className="flex items-center gap-1.5 px-5 py-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.07] text-gray-400 text-sm font-medium transition-all">
                  <ChevronLeft className="w-4 h-4" /> Back
                </button>
                <button
                  onClick={goNext}
                  disabled={!department}
                  className="flex-1 flex items-center justify-center gap-2 py-3 bg-brand-green hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed text-black font-bold rounded-xl transition-all duration-200 shadow-[0_0_20px_rgba(16,185,129,0.2)]"
                  id="setup-step2-next"
                >
                  Continue <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}

          {/* ─── STEP 3: Watch Folder ─── */}
          {step === 3 && (
            <motion.div
              key="step3"
              custom={direction}
              variants={variants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.28, ease: 'easeInOut' }}
              className="glass-card rounded-2xl p-8 sm:p-10 border border-white/[0.06] shadow-[0_30px_80px_rgba(0,0,0,0.5)]"
              id="setup-step-3"
            >
              <div className="mb-7">
                <div className="flex items-center gap-2 text-[10px] font-mono text-brand-green bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full w-fit mb-4">
                  <span>STEP 3 / {TOTAL_STEPS}</span>
                </div>
                <h2 className="text-white font-display font-bold text-2xl tracking-tight mb-1">Set Watch Folder</h2>
                <p className="text-gray-400 text-sm leading-relaxed">
                  Specify the folder path this agent should continuously monitor for credential leaks and sensitive data.
                </p>
              </div>

              {/* What is a watch folder? */}
              <div className="flex items-start gap-3 p-4 bg-emerald-500/[0.04] border border-emerald-500/15 rounded-xl mb-6">
                <FolderOpen className="w-4 h-4 text-brand-green mt-0.5 shrink-0" />
                <p className="text-xs text-gray-400 leading-relaxed">
                  The agent scans every new or modified file inside this folder in real-time, flagging credentials, API keys, passwords, and sensitive PII automatically.
                </p>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-gray-500 font-mono">
                    Watch Folder Path
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-gray-500">
                      <Folder className="w-4 h-4" />
                    </span>
                    <input
                      type="text"
                      value={watchPath}
                      onChange={e => { setWatchPath(e.target.value); setError(''); }}
                      placeholder={defaultWatchPath || 'e.g. C:\\Users\\You\\Documents\\Projects'}
                      className="input-glass w-full pl-10 pr-4 py-3 rounded-lg text-sm text-white font-mono placeholder:text-gray-600 focus:outline-none"
                      id="setup-watch-path"
                    />
                  </div>
                  <p className="text-gray-600 text-[10px] font-mono">
                    Default: <span className="text-gray-500">{defaultWatchPath || 'Watch_Folder (in project root)'}</span>
                  </p>
                </div>

                {/* Quick-fill buttons */}
                <div className="flex flex-wrap gap-2">
                  {defaultWatchPath && (
                    <button
                      onClick={() => setWatchPath(defaultWatchPath)}
                      className="text-[10px] font-mono text-gray-400 hover:text-brand-green px-3 py-1.5 rounded-lg bg-white/[0.02] hover:bg-emerald-500/5 border border-white/[0.05] hover:border-emerald-500/20 transition-all"
                    >
                      Use Default
                    </button>
                  )}
                  <button
                    onClick={() => setWatchPath('C:\\Users\\' + (agentName || 'User') + '\\Documents')}
                    className="text-[10px] font-mono text-gray-400 hover:text-brand-green px-3 py-1.5 rounded-lg bg-white/[0.02] hover:bg-emerald-500/5 border border-white/[0.05] hover:border-emerald-500/20 transition-all"
                  >
                    My Documents
                  </button>
                  <button
                    onClick={() => setWatchPath('C:\\Users\\' + (agentName || 'User') + '\\Desktop')}
                    className="text-[10px] font-mono text-gray-400 hover:text-brand-green px-3 py-1.5 rounded-lg bg-white/[0.02] hover:bg-emerald-500/5 border border-white/[0.05] hover:border-emerald-500/20 transition-all"
                  >
                    Desktop
                  </button>
                </div>
              </div>

              {error && (
                <p className="mt-4 text-red-400 text-xs font-mono bg-red-500/5 border border-red-500/15 px-3 py-2 rounded-lg">
                  {error}
                </p>
              )}

              <div className="flex gap-3 mt-8">
                <button onClick={goBack} className="flex items-center gap-1.5 px-5 py-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.07] text-gray-400 text-sm font-medium transition-all">
                  <ChevronLeft className="w-4 h-4" /> Back
                </button>
                <button
                  onClick={goNext}
                  className="flex-1 flex items-center justify-center gap-2 py-3 bg-brand-green hover:bg-emerald-400 text-black font-bold rounded-xl transition-all duration-200 shadow-[0_0_20px_rgba(16,185,129,0.2)]"
                  id="setup-step3-next"
                >
                  Continue <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}

          {/* ─── STEP 4: Threat Keywords ─── */}
          {step === 4 && (
            <motion.div
              key="step4"
              custom={direction}
              variants={variants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.28, ease: 'easeInOut' }}
              className="glass-card rounded-2xl p-8 sm:p-10 border border-white/[0.06] shadow-[0_30px_80px_rgba(0,0,0,0.5)]"
              id="setup-step-4"
            >
              <div className="mb-6">
                <div className="flex items-center gap-2 text-[10px] font-mono text-brand-green bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full w-fit mb-4">
                  <span>STEP 4 / {TOTAL_STEPS}</span>
                </div>
                <h2 className="text-white font-display font-bold text-2xl tracking-tight mb-1">Custom Threat Keywords</h2>
                <p className="text-gray-400 text-sm leading-relaxed">
                  Add any company-specific or project-specific keywords you'd like the agent to flag immediately. This step is <span className="text-gray-300 font-medium">optional</span>.
                </p>
              </div>

              {/* Keyword input row */}
              <div className="flex gap-2 mb-4">
                <div className="flex-1 relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-gray-500">
                    <Tag className="w-3.5 h-3.5" />
                  </span>
                  <input
                    type="text"
                    value={kwInput}
                    onChange={e => setKwInput(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && addKeyword()}
                    placeholder="e.g. stripe_secret, db_password"
                    className="input-glass w-full pl-9 pr-3 py-2.5 rounded-lg text-xs text-white font-mono placeholder:text-gray-600 focus:outline-none"
                    id="setup-keyword-input"
                  />
                </div>
                <select
                  value={kwSeverity}
                  onChange={e => setKwSeverity(e.target.value as 'Critical' | 'High' | 'Medium')}
                  className="input-glass px-3 py-2.5 rounded-lg text-xs text-gray-300 font-mono bg-[#0d1222] border border-white/[0.06] focus:outline-none"
                  id="setup-keyword-severity"
                >
                  <option value="Critical">Critical</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                </select>
                <button
                  onClick={addKeyword}
                  disabled={!kwInput.trim()}
                  className="p-2.5 bg-brand-green hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed text-black rounded-lg transition-all"
                  id="setup-keyword-add"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              {/* Keyword chips list */}
              <div className="min-h-[80px] max-h-[160px] overflow-y-auto space-y-2 pr-1" id="setup-keyword-list">
                {keywords.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-20 text-center">
                    <AlertTriangle className="w-5 h-5 text-gray-600 mb-1.5" />
                    <p className="text-gray-600 text-[11px] font-mono">No custom keywords added yet.</p>
                    <p className="text-gray-700 text-[10px]">You can add them later from the Dashboard.</p>
                  </div>
                ) : (
                  keywords.map((kw, i) => (
                    <motion.div
                      key={kw.word}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 10 }}
                      className="flex items-center justify-between px-3 py-2 rounded-lg bg-white/[0.02] border border-white/[0.05]"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-brand-green font-mono text-xs font-bold">{kw.word}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-[9px] font-bold font-mono px-2 py-0.5 rounded border ${SEV_COLORS[kw.severity]}`}>
                          {kw.severity.toUpperCase()}
                        </span>
                        <button
                          onClick={() => removeKeyword(i)}
                          className="p-0.5 text-gray-600 hover:text-red-400 transition-colors rounded"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </motion.div>
                  ))
                )}
              </div>

              {/* Summary card */}
              <div className="mt-5 p-4 rounded-xl bg-white/[0.02] border border-white/[0.04] space-y-1.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500 font-mono mb-2">Setup Summary</p>
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-gray-500">Agent</span>
                  <span className="text-white font-medium">{agentName}</span>
                </div>
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-gray-500">Department</span>
                  <span className="text-brand-green font-medium">{department}</span>
                </div>
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-gray-500">Watch Path</span>
                  <span className="text-gray-300 max-w-[220px] truncate text-right">{watchPath || defaultWatchPath}</span>
                </div>
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-gray-500">Custom Keywords</span>
                  <span className="text-gray-300">{keywords.length} added</span>
                </div>
              </div>

              {error && (
                <p className="mt-4 text-red-400 text-xs font-mono bg-red-500/5 border border-red-500/15 px-3 py-2 rounded-lg">
                  {error}
                </p>
              )}

              <div className="flex gap-3 mt-6">
                <button onClick={goBack} className="flex items-center gap-1.5 px-5 py-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.07] text-gray-400 text-sm font-medium transition-all">
                  <ChevronLeft className="w-4 h-4" /> Back
                </button>
                <button
                  onClick={handleFinish}
                  disabled={submitting}
                  className="flex-1 flex items-center justify-center gap-2 py-3 bg-brand-green hover:bg-emerald-400 disabled:opacity-60 disabled:cursor-wait text-black font-bold rounded-xl transition-all duration-200 shadow-[0_0_25px_rgba(16,185,129,0.25)] hover:shadow-[0_0_35px_rgba(16,185,129,0.4)]"
                  id="setup-finish-btn"
                >
                  {submitting ? (
                    <>
                      <motion.div animate={{ rotate: 360 }} transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}>
                        <Shield className="w-4 h-4" />
                      </motion.div>
                      Finalizing Setup…
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" /> Finish Setup
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
