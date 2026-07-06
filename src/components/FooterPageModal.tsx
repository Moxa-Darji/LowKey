import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  ShieldCheck, 
  Check, 
  ArrowRight, 
  Mail, 
  Send, 
  DollarSign, 
  Clock, 
  FileText, 
  AlertCircle, 
  Sparkles, 
  Lock, 
  Terminal, 
  HeartHandshake 
} from 'lucide-react';
import React, { useState } from 'react';

interface FooterPageModalProps {
  pageType: string | null;
  onClose: () => void;
  onDownloadClick: () => void;
}

export default function FooterPageModal({ pageType, onClose, onDownloadClick }: FooterPageModalProps) {
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMsg, setContactMsg] = useState('');
  const [contactSuccess, setContactSuccess] = useState(false);
  const [appliedJob, setAppliedJob] = useState<string | null>(null);

  if (!pageType) return null;

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !contactEmail.trim() || !contactMsg.trim()) return;
    setContactSuccess(true);
    setTimeout(() => {
      setContactSuccess(false);
      setContactName('');
      setContactEmail('');
      setContactMsg('');
      onClose();
    }, 2500);
  };

  const renderContent = () => {
    switch (pageType) {
      case 'pricing':
        return (
          <div className="space-y-6">
            <div className="text-center">
              <span className="text-xs font-mono text-brand-green uppercase tracking-wider bg-emerald-500/5 px-2.5 py-1 rounded">Flexible Security Plans</span>
              <h3 className="text-2xl font-bold text-white tracking-tight mt-2 font-display">Predictable, transparent pricing</h3>
              <p className="text-gray-400 text-xs mt-1">Scale compliance monitoring as your team and data volumes grow.</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
              {/* Free Plan */}
              <div className="p-5 rounded-xl bg-white/[0.01] border border-white/[0.05] flex flex-col justify-between">
                <div>
                  <h4 className="text-white font-semibold text-sm font-display">Developer Sandbox</h4>
                  <p className="text-gray-400 text-[11px] mt-1">For hobbyists and single-user security testing.</p>
                  <p className="text-2xl font-bold text-white font-mono mt-3">$0 <span className="text-xs text-gray-500 font-sans">/ forever</span></p>
                  <ul className="space-y-2 mt-4 text-[11px] text-gray-300">
                    <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-brand-green shrink-0" /> Local manual scanning</li>
                    <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-brand-green shrink-0" /> Up to 150 scanned files/mo</li>
                    <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-brand-green shrink-0" /> Basic regex credential match</li>
                  </ul>
                </div>
                <button onClick={onDownloadClick} className="w-full mt-6 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-white font-medium transition-colors">
                  Get Started
                </button>
              </div>

              {/* Professional Plan */}
              <div className="p-5 rounded-xl bg-emerald-500/[0.02] border border-brand-green/30 relative flex flex-col justify-between shadow-[0_0_20px_rgba(16,185,129,0.05)]">
                <span className="absolute top-0 right-4 -translate-y-1/2 text-[9px] font-bold font-mono tracking-wider bg-brand-green text-black px-2 py-0.5 rounded-full">POPULAR</span>
                <div>
                  <h4 className="text-brand-green font-semibold text-sm font-display">Active Sentinel</h4>
                  <p className="text-gray-300 text-[11px] mt-1">Continuous on-premise monitoring for growing teams.</p>
                  <p className="text-2xl font-bold text-white font-mono mt-3">$19 <span className="text-xs text-gray-400 font-sans">/ user / mo</span></p>
                  <ul className="space-y-2 mt-4 text-[11px] text-gray-300">
                    <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-brand-green shrink-0" /> 24/7 automated daemon agent</li>
                    <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-brand-green shrink-0" /> Unlimited scanned file volume</li>
                    <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-brand-green shrink-0" /> Real-time webhook & Slack alerts</li>
                    <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-brand-green shrink-0" /> AES-256 local encrypted storage</li>
                  </ul>
                </div>
                <button onClick={onClose} className="w-full mt-6 py-2 rounded-lg bg-brand-green hover:bg-emerald-400 text-xs text-black font-semibold transition-colors shadow-[0_0_15px_rgba(16,185,129,0.15)]">
                  Subscribe Now
                </button>
              </div>

              {/* Enterprise Plan */}
              <div className="p-5 rounded-xl bg-white/[0.01] border border-white/[0.05] flex flex-col justify-between">
                <div>
                  <h4 className="text-white font-semibold text-sm font-display">Enterprise Shield</h4>
                  <p className="text-gray-400 text-[11px] mt-1">Full-stack customizable security for high compliance.</p>
                  <p className="text-2xl font-bold text-white font-mono mt-3">Custom <span className="text-xs text-gray-500 font-sans">/ contact sales</span></p>
                  <ul className="space-y-2 mt-4 text-[11px] text-gray-300">
                    <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-brand-green shrink-0" /> Dedicated secure sandbox nodes</li>
                    <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-brand-green shrink-0" /> Custom heuristic scanner plugins</li>
                    <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-brand-green shrink-0" /> SOC2 Type II compliance reports</li>
                    <li className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-brand-green shrink-0" /> 24/7 Priority support hotline</li>
                  </ul>
                </div>
                <button onClick={() => {}} className="w-full mt-6 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-white font-medium transition-colors">
                  Contact Sales
                </button>
              </div>
            </div>
          </div>
        );

      case 'changelog':
        return (
          <div className="space-y-5">
            <div>
              <h3 className="text-xl font-bold text-white tracking-tight font-display flex items-center gap-2">
                <Clock className="w-5 h-5 text-brand-green" />
                Product Changelog log-book
              </h3>
              <p className="text-xs text-gray-400 mt-1">Read about the continuous improvements compiled into the Lowkey core.</p>
            </div>

            <div className="space-y-4 max-h-[350px] overflow-y-auto pr-2 divide-y divide-white/[0.04]">
              <div className="pt-3">
                <div className="flex items-center justify-between text-xs font-mono mb-1">
                  <span className="text-brand-green font-bold">v1.4.2 — Latest Release</span>
                  <span className="text-gray-500">June 2026</span>
                </div>
                <p className="text-white font-semibold text-xs font-display">Upgraded SSH Hash Heuristics</p>
                <p className="text-gray-400 text-[11px] mt-1 leading-relaxed">Improved automated matching of raw private OpenSSH parameters. Patched double-negatives during offline workspace scanning.</p>
              </div>

              <div className="pt-3">
                <div className="flex items-center justify-between text-xs font-mono mb-1">
                  <span className="text-white font-medium">v1.3.0</span>
                  <span className="text-gray-500">April 2026</span>
                </div>
                <p className="text-white font-semibold text-xs font-display">Slack Webhook alerts dispatch</p>
                <p className="text-gray-400 text-[11px] mt-1 leading-relaxed">Users can now link an active webhook endpoint inside the environment configuration files to receive instant alert telemetry.</p>
              </div>

              <div className="pt-3">
                <div className="flex items-center justify-between text-xs font-mono mb-1">
                  <span className="text-white font-medium">v1.1.0</span>
                  <span className="text-gray-500">February 2026</span>
                </div>
                <p className="text-white font-semibold text-xs font-display">Multi-threaded Binary Scanning</p>
                <p className="text-gray-400 text-[11px] mt-1 leading-relaxed">Integrated concurrent pipeline scanning logic in the local daemon. Reduced overall scan durations by up to 65%.</p>
              </div>
            </div>
          </div>
        );

      case 'about':
        return (
          <div className="space-y-4">
            <h3 className="text-xl font-bold text-white tracking-tight font-display">About Lowkey</h3>
            <p className="text-gray-300 text-xs leading-relaxed">
              Lowkey was founded by a passionate team of security researchers and engineers who realized traditional credential scanning was either too complex, too loud, or exposed sensitive server configurations to unauthorized external clouds.
            </p>
            <p className="text-gray-300 text-xs leading-relaxed">
              We engineered a truly on-premise, zero-knowledge, lightweight agent architecture that can live quietly inside any container or machine directory, analyzing assets 24/7.
            </p>
            <div className="p-4 rounded-xl bg-white/[0.01] border border-white/[0.04] mt-4">
              <h4 className="text-white font-semibold text-xs mb-2 font-mono">Our core guiding pillars:</h4>
              <ul className="space-y-2 text-[11px] text-gray-400">
                <li className="flex items-start gap-1.5"><Check className="w-3.5 h-3.5 text-brand-green mt-0.5 shrink-0" /> <span className="text-gray-300 font-semibold">Privacy First:</span> Scanned code content never leaves your local hardware.</li>
                <li className="flex items-start gap-1.5"><Check className="w-3.5 h-3.5 text-brand-green mt-0.5 shrink-0" /> <span className="text-gray-300 font-semibold">Humble Telemetry:</span> Clear, objective indicators without artificial dashboard bloating.</li>
                <li className="flex items-start gap-1.5"><Check className="w-3.5 h-3.5 text-brand-green mt-0.5 shrink-0" /> <span className="text-gray-300 font-semibold">Reliable Speed:</span> Parallel scanning with negligible memory footprint.</li>
              </ul>
            </div>
          </div>
        );

      case 'blog':
        return (
          <div className="space-y-4">
            <div>
              <h3 className="text-xl font-bold text-white tracking-tight font-display">Security Research & Insights</h3>
              <p className="text-xs text-gray-400 mt-1">Read the latest publications compiled from our engineering hub.</p>
            </div>

            <div className="space-y-4 max-h-[360px] overflow-y-auto pr-2">
              <div className="p-4 rounded-xl bg-white/[0.01] border border-white/[0.03] hover:border-brand-green/20 transition-colors">
                <span className="text-[10px] font-mono text-brand-green bg-emerald-500/5 px-2 py-0.5 rounded">CREDENTIAL SECURITY</span>
                <h4 className="text-white font-semibold text-sm mt-2 font-display">The danger of hardcoded credentials in Git commits</h4>
                <p className="text-gray-400 text-xs mt-1 leading-relaxed">Why private GitHub organizations are not a bulletproof shield, and how to verify that API tokens are deleted from Git history completely.</p>
              </div>

              <div className="p-4 rounded-xl bg-white/[0.01] border border-white/[0.03] hover:border-brand-green/20 transition-colors">
                <span className="text-[10px] font-mono text-brand-green bg-emerald-500/5 px-2 py-0.5 rounded">REGULATORY RULES</span>
                <h4 className="text-white font-semibold text-sm mt-2 font-display">Ensuring HIPAA-compliant cloud application deployments</h4>
                <p className="text-gray-400 text-xs mt-1 leading-relaxed">A breakdown of on-device continuous checking models required to prevent inadvertent leakage of protected patient health datasets.</p>
              </div>
            </div>
          </div>
        );

      case 'careers':
        return (
          <div className="space-y-4">
            <div>
              <h3 className="text-xl font-bold text-white tracking-tight font-display">Join the Lowkey team</h3>
              <p className="text-xs text-gray-400 mt-1">Help us build the absolute finest continuous compliance monitoring tech.</p>
            </div>

            {appliedJob ? (
              <div className="py-6 text-center border border-emerald-500/15 rounded-xl bg-emerald-500/5">
                <ShieldCheck className="w-10 h-10 text-brand-green mx-auto mb-2 animate-bounce" />
                <h4 className="text-white font-bold text-sm">Application Received!</h4>
                <p className="text-gray-400 text-xs mt-1">Thank you for applying to the <span className="text-white font-semibold">{appliedJob}</span> position. We will contact you soon.</p>
                <button onClick={() => setAppliedJob(null)} className="mt-4 text-xs text-brand-green font-semibold underline">View other jobs</button>
              </div>
            ) : (
              <div className="space-y-3 max-h-[320px] overflow-y-auto pr-1">
                <div className="p-4 rounded-xl bg-white/[0.01] border border-white/[0.04] flex items-center justify-between gap-4">
                  <div>
                    <h4 className="text-white font-semibold text-xs font-display">Senior Rust Systems Platform Engineer</h4>
                    <p className="text-gray-500 text-[10px] font-mono mt-1">Remote • Full-time • Rust, Linux kernel, Cgroups</p>
                  </div>
                  <button onClick={() => setAppliedJob('Senior Rust Systems Engineer')} className="px-3 py-1.5 bg-brand-green text-black text-[10px] font-bold rounded hover:bg-emerald-400">
                    Apply
                  </button>
                </div>

                <div className="p-4 rounded-xl bg-white/[0.01] border border-white/[0.04] flex items-center justify-between gap-4">
                  <div>
                    <h4 className="text-white font-semibold text-xs font-display">AI Compliance Analyst & Data Scientist</h4>
                    <p className="text-gray-500 text-[10px] font-mono mt-1">Remote • Part-time • Python, LLMs, Security Heuristics</p>
                  </div>
                  <button onClick={() => setAppliedJob('AI Compliance Analyst')} className="px-3 py-1.5 bg-brand-green text-black text-[10px] font-bold rounded hover:bg-emerald-400">
                    Apply
                  </button>
                </div>

                <div className="p-4 rounded-xl bg-white/[0.01] border border-white/[0.04] flex items-center justify-between gap-4">
                  <div>
                    <h4 className="text-white font-semibold text-xs font-display">Staff Security Product UX Designer</h4>
                    <p className="text-gray-500 text-[10px] font-mono mt-1">SF Hybrid • Full-time • Figma, Design Systems, Glassmorphism</p>
                  </div>
                  <button onClick={() => setAppliedJob('Staff Security Product UX Designer')} className="px-3 py-1.5 bg-brand-green text-black text-[10px] font-bold rounded hover:bg-emerald-400">
                    Apply
                  </button>
                </div>
              </div>
            )}
          </div>
        );

      case 'contact':
        return (
          <div className="space-y-4">
            <div>
              <h3 className="text-xl font-bold text-white tracking-tight font-display">Contact Support</h3>
              <p className="text-xs text-gray-400 mt-1">Get in touch with an on-duty security technician.</p>
            </div>

            {contactSuccess ? (
              <div className="py-6 text-center border border-emerald-500/10 rounded-xl bg-emerald-500/5">
                <Send className="w-10 h-10 text-brand-green mx-auto mb-2 animate-pulse" />
                <h4 className="text-white font-bold text-sm">Message Dispatched!</h4>
                <p className="text-gray-400 text-xs mt-1">We have routed your support ticket to our queue. Expect a response shortly.</p>
              </div>
            ) : (
              <form onSubmit={handleContactSubmit} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-mono uppercase text-gray-400 font-semibold mb-1">Your Name</label>
                    <input 
                      type="text" 
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="Jane Doe"
                      className="input-glass w-full px-3 py-2 text-xs text-white rounded-lg placeholder:text-gray-700"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono uppercase text-gray-400 font-semibold mb-1">Official Email</label>
                    <input 
                      type="email" 
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="jane@company.com"
                      className="input-glass w-full px-3 py-2 text-xs text-white rounded-lg placeholder:text-gray-700 font-mono"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-gray-400 font-semibold mb-1">Message Description</label>
                  <textarea 
                    value={contactMsg}
                    onChange={(e) => setContactMsg(e.target.value)}
                    placeholder="Describe how we can assist your security posture..."
                    className="input-glass w-full px-3 py-2 text-xs text-white rounded-lg placeholder:text-gray-700 h-[80px] resize-none font-sans"
                    required
                  />
                </div>
                <button type="submit" className="w-full py-2.5 bg-brand-green hover:bg-emerald-400 text-black font-semibold text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-[0_0_15px_rgba(16,185,129,0.15)]">
                  <Send className="w-3.5 h-3.5" />
                  Dispatch Ticket
                </button>
              </form>
            )}
          </div>
        );

      case 'privacy':
      case 'terms':
        return (
          <div className="space-y-4">
            <h3 className="text-xl font-bold text-white tracking-tight font-display uppercase font-mono text-xs text-brand-green">
              {pageType === 'privacy' ? 'Privacy Policy' : 'Terms of Service'} Summary
            </h3>
            <p className="text-white font-bold text-sm">Strict Zero-Knowledge Data Scanning Protocol</p>
            <div className="space-y-3 text-xs text-gray-300 leading-relaxed max-h-[300px] overflow-y-auto pr-1">
              <p>Lowkey is built around an immutable on-premise sensory module paradigm. All parsing, checking, pattern matching, and credential scanning logic are completed completely locally on your hosted instances or device environments.</p>
              <p className="font-semibold text-white">We guarantee:</p>
              <ul className="list-disc list-inside space-y-1.5 text-gray-400">
                <li>No customer file content is ever transmitted, cached, or processed in our external storage services.</li>
                <li>No third-party AI training takes place using scanned properties, code, or private keys.</li>
                <li>Your local compliance status dashboard works completely isolated inside your secure context.</li>
              </ul>
              <p className="text-[11px] text-gray-500 font-mono">Last modified on: June 25, 2026. Designed to fully align with SOC 2 Type II audit credentials.</p>
            </div>
          </div>
        );

      case 'security':
        return (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Lock className="w-5 h-5 text-brand-green" />
              <h3 className="text-xl font-bold text-white tracking-tight font-display">Cryptographic Verification Architecture</h3>
            </div>
            <p className="text-gray-300 text-xs leading-relaxed">
              Our continuous monitoring software is structured using state-of-the-art secure isolation principles:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-lg bg-white/[0.01] border border-white/[0.04]">
                <h4 className="text-white font-semibold text-xs font-mono mb-1">Local Hashing Sensors</h4>
                <p className="text-gray-400 text-[11px] leading-relaxed">Scanned assets are verified locally using quick SHA-256 fingerprints to identify changes before running deeper regex engines.</p>
              </div>
              <div className="p-3.5 rounded-lg bg-white/[0.01] border border-white/[0.04]">
                <h4 className="text-white font-semibold text-xs font-mono mb-1">Isolated Sandbox</h4>
                <p className="text-gray-400 text-[11px] leading-relaxed">All file reading operations run in containerized memory-locked zones, completely safe from filesystem interference.</p>
              </div>
            </div>
            <p className="text-gray-400 text-[11px] leading-relaxed italic border-l-2 border-brand-green pl-3.5 mt-2">
              Lowkey conforms to key standards: TLS 1.3 encryption on transit telemetry, salted local session state storage, and dynamic token sanitization.
            </p>
          </div>
        );

      case 'compliance':
        return (
          <div className="space-y-4">
            <h3 className="text-xl font-bold text-white tracking-tight font-display flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-brand-green" />
              Supported Compliance Frameworks
            </h3>
            <p className="text-gray-300 text-xs leading-relaxed">
              We compile and maintain dynamic detection rulesets that help your software pass stringent regulatory audit procedures smoothly:
            </p>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between p-3 rounded-lg bg-white/[0.01] border border-white/[0.03]">
                <span className="text-white font-semibold text-xs font-mono">SOC 2 Type II Compliance</span>
                <span className="text-[10px] bg-emerald-500/15 text-brand-green font-mono px-2 py-0.5 rounded">Active Ruleset</span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg bg-white/[0.01] border border-white/[0.03]">
                <span className="text-white font-semibold text-xs font-mono">ISO/IEC 27001 standard</span>
                <span className="text-[10px] bg-emerald-500/15 text-brand-green font-mono px-2 py-0.5 rounded">Active Ruleset</span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg bg-white/[0.01] border border-white/[0.03]">
                <span className="text-white font-semibold text-xs font-mono">HIPAA / CCPA Privacy Act</span>
                <span className="text-[10px] bg-emerald-500/15 text-brand-green font-mono px-2 py-0.5 rounded">Active Ruleset</span>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4" id="footer-modal-overlay">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/80 backdrop-blur-md"
      />

      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="glass-card w-full max-w-2xl p-6 sm:p-8 rounded-2xl border border-white/[0.08] shadow-[0_25px_60px_rgba(0,0,0,0.8)] relative z-10"
        id={`modal-${pageType}`}
      >
        {/* Close Button */}
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg bg-white/[0.02] hover:bg-white/[0.06] text-gray-500 hover:text-gray-300 transition-colors"
          id="btn-close-footer-modal"
        >
          <X className="w-4 h-4" />
        </button>

        {renderContent()}

        {/* Modal Bottom Footer bar */}
        <div className="mt-8 pt-5 border-t border-white/[0.04] flex items-center justify-between text-[11px] text-gray-500 font-mono">
          <span>SECURED BY LOWKEY®</span>
          <button onClick={onClose} className="hover:text-white transition-colors">
            Close Panel
          </button>
        </div>
      </motion.div>
    </div>
  );
}
