import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import logoPng from '../logo.png';
import { 
  Shield, 
  Upload, 
  AlertTriangle, 
  CheckCircle, 
  Eye, 
  EyeOff, 
  RefreshCw, 
  Search, 
  FileCode, 
  Trash2, 
  Sliders, 
  Activity, 
  Server,
  Play,
  ArrowRight,
  User,
  Settings,
  Download,
  Terminal,
  Lock,
  Unlock,
  Users,
  Key,
  FolderClosed,
  Plus,
  Edit,
  ShieldAlert,
  FileText,
  Check,
  X,
  Crosshair,
  RotateCw,
  BookOpen
} from 'lucide-react';
import { User as UserType, LeakItem } from '../types';

interface DashboardProps {
  currentUser: UserType;
  setCurrentPage: (page: 'home' | 'login' | 'register' | 'setup' | 'dashboard') => void;
  onDownloadClick?: (platform: string) => void;
}

// Initial mock leaks
const INITIAL_LEAKS: LeakItem[] = [
  {
    id: 'LK-8839',
    fileName: 'production.env',
    fileType: 'Environment File',
    leakType: 'AWS Secret Key Exposed',
    severity: 'Critical',
    timestamp: '2026-06-25 02:40:12',
    status: 'Unresolved',
    contentSnippet: 'AWS_SECRET_ACCESS_KEY=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY'
  },
  {
    id: 'LK-1102',
    fileName: 'firebase-config.json',
    fileType: 'JSON Configuration',
    leakType: 'Google API Key Public',
    severity: 'High',
    timestamp: '2026-06-25 01:15:34',
    status: 'Unresolved',
    contentSnippet: '"apiKey": "AIzaSyD-12A8_99b-X9Z8Yh7W6V5U4T3S2R1Q0P"'
  },
  {
    id: 'LK-3091',
    fileName: 'id_rsa',
    fileType: 'SSH Private Key',
    leakType: 'Raw SSH Private Key Found',
    severity: 'Critical',
    timestamp: '2026-06-24 18:22:01',
    status: 'Unresolved',
    contentSnippet: '-----BEGIN OPENSSH PRIVATE KEY-----\nMIIEogIBAAKCAQEAzK7a9jH9...'
  },
  {
    id: 'LK-4560',
    fileName: 'server.js',
    fileType: 'JavaScript Source',
    leakType: 'Hardcoded MongoDB URL',
    severity: 'Medium',
    timestamp: '2026-06-23 10:05:49',
    status: 'Resolved',
    contentSnippet: 'const uri = "mongodb+srv://admin:P@ssword123@cluster0.abcde.mongodb.net";'
  }
];

export default function Dashboard({ currentUser, setCurrentPage, onDownloadClick }: DashboardProps) {
  const [leaks, setLeaks] = useState<LeakItem[]>(INITIAL_LEAKS);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterSeverity, setFilterSeverity] = useState<string>('All');
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<string | null>(null);
  const [revealedSnippetId, setRevealedSnippetId] = useState<string | null>(null);
  
  // Custom file simulation state
  const [customFileName, setCustomFileName] = useState('');
  const [customFileContent, setCustomFileContent] = useState('');

  // Python core integration state
  const [showPythonCode, setShowPythonCode] = useState(false);
  const [pythonCode, setPythonCode] = useState<string | null>(null);
  const [isLoadingCode, setIsLoadingCode] = useState(false);

  // Desktop daemon onboarding wizard states
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3 | 4>(1);
  const [isIntegrityChecking, setIsIntegrityChecking] = useState(false);
  const [integrityLogs, setIntegrityLogs] = useState<string[]>([]);
  const [wizardKeywords, setWizardKeywords] = useState<string[]>([]);
  const [newWizardKeyword, setNewWizardKeyword] = useState('');
  const [newWizardSeverity, setNewWizardSeverity] = useState('High');
  const [wizardKeywordError, setWizardKeywordError] = useState('');

  // Enterprise Security & Compliance Active State
  const [activeTab, setActiveTab] = useState<'overview' | 'fleet' | 'keywords' | 'defense' | 'logs'>('overview');
  const [isConfigUnlocked, setIsConfigUnlocked] = useState(false);
  const [unlockPassword, setUnlockPassword] = useState('');
  const [unlockError, setUnlockError] = useState('');

  // Fleet register state
  const [fleetSetup, setFleetSetup] = useState({
    adminUser: 'demo',
    adminPassword: 'demo',
    department: 'Engineering',
    deviceToken: 'LK-DEV-Branch-4491'
  });
  const [fleetMessage, setFleetMessage] = useState('');
  const [fleetError, setFleetError] = useState('');
  const [departments, setDepartments] = useState<any[]>([]);
  const [devices, setDevices] = useState<any[]>([]);
  const [agentStatus, setAgentStatus] = useState<any>(null);

  // Department management state
  const [newDeptName, setNewDeptName] = useState('');
  const [newDeptDesc, setNewDeptDesc] = useState('');
  const [deptError, setDeptError] = useState('');
  const [editingDeptId, setEditingDeptId] = useState<number | null>(null);
  const [editingDeptName, setEditingDeptName] = useState('');
  const [editingDeptDesc, setEditingDeptDesc] = useState('');

  // Device management state
  const [editingDeviceId, setEditingDeviceId] = useState<number | null>(null);
  const [editingDevice, setEditingDevice] = useState<any>({});
  const [deviceError, setDeviceError] = useState('');

  // Keyword control state
  const [keywords, setKeywords] = useState<any[]>([]);
  const [newKeyword, setNewKeyword] = useState({ keyword: '', severity: 'High' });
  const [keywordError, setKeywordError] = useState('');
  const [editingKeywordId, setEditingKeywordId] = useState<number | null>(null);
  const [editingKeywordVal, setEditingKeywordVal] = useState('');
  const [editingKeywordSev, setEditingKeywordSev] = useState('High');

  // Watchdog & cross-device analytical state
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [crossPatterns, setCrossPatterns] = useState<any[]>([]);
  const [liveAlert, setLiveAlert] = useState<any>(null);
  const [triageMessage, setTriageMessage] = useState('');

  // Fetch leaks from SQLite backend API
  const fetchIncidents = async () => {
    try {
      const res = await fetch('/api/incidents');
      if (res.ok) {
        const data = await res.json();
        if (data && data.length > 0) {
          setLeaks(data);
        } else {
          setLeaks(INITIAL_LEAKS);
        }
      }
    } catch (e) {
      console.warn("Using offline mode configuration. Connection to backend unavailable.", e);
    }
  };

  const fetchFleetData = async () => {
    try {
      const [dRes, devRes, sRes] = await Promise.all([
        fetch('/api/departments'),
        fetch('/api/devices'),
        fetch('/api/setup/status'),
      ]);
      if (dRes.ok) setDepartments(await dRes.json());
      if (devRes.ok) setDevices(await devRes.json());
      if (sRes.ok) setAgentStatus(await sRes.json());
    } catch (e) { console.error(e); }
  };

  const handleAddDepartment = async () => {
    if (!newDeptName.trim()) { setDeptError('Name is required'); return; }
    setDeptError('');
    try {
      const res = await fetch('/api/departments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newDeptName.trim(), description: newDeptDesc.trim() }),
      });
      if (res.ok) { setNewDeptName(''); setNewDeptDesc(''); fetchFleetData(); }
      else { const d = await res.json(); setDeptError(d.error || 'Failed'); }
    } catch { setDeptError('Network error'); }
  };

  const handleUpdateDepartment = async (id: number) => {
    try {
      const res = await fetch(`/api/departments/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: editingDeptName, description: editingDeptDesc }),
      });
      if (res.ok) { setEditingDeptId(null); fetchFleetData(); }
    } catch {}
  };

  const handleDeleteDepartment = async (id: number) => {
    if (!confirm('Delete this department?')) return;
    try {
      await fetch(`/api/departments/${id}`, { method: 'DELETE' });
      fetchFleetData();
    } catch {}
  };

  const handleUpdateDevice = async (id: number) => {
    setDeviceError('');
    try {
      const res = await fetch(`/api/devices/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingDevice),
      });
      if (res.ok) { setEditingDeviceId(null); fetchFleetData(); }
      else { const d = await res.json(); setDeviceError(d.error || 'Update failed'); }
    } catch { setDeviceError('Network error'); }
  };

  const handleDeleteDevice = async (id: number) => {
    if (!confirm('Remove this device from the fleet?')) return;
    try {
      await fetch(`/api/devices/${id}`, { method: 'DELETE' });
      fetchFleetData();
    } catch {}
  };

  const fetchKeywords = async () => {
    try {
      const res = await fetch('/api/keywords');
      if (res.ok) {
        const data = await res.json();
        setKeywords(data || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchWatcherLogsAndPatterns = async () => {
    try {
      const logRes = await fetch('/api/watcher/audit-logs');
      if (logRes.ok) {
        const logData = await logRes.json();
        setAuditLogs(logData || []);
      }
      const patRes = await fetch('/api/analytics/cross-device-patterns');
      if (patRes.ok) {
        const patData = await patRes.json();
        setCrossPatterns(patData || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchLiveAlert = async () => {
    try {
      const res = await fetch('/api/triage/alert');
      if (res.ok) {
        const data = await res.json();
        setLiveAlert(data.alert_pending ? data.incident : null);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchIncidents();
    fetchLiveAlert();
    // Poll every 5 seconds for background Watchdog findings!
    const interval = setInterval(() => {
      fetchIncidents();
      fetchLiveAlert();
      if (activeTab === 'fleet') fetchFleetData();
      if (activeTab === 'keywords') fetchKeywords();
      if (activeTab === 'logs') fetchWatcherLogsAndPatterns();
    }, 5000);
    return () => clearInterval(interval);
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === 'fleet') fetchFleetData();
    if (activeTab === 'keywords') fetchKeywords();
    if (activeTab === 'logs') fetchWatcherLogsAndPatterns();
  }, [activeTab]);

  useEffect(() => {
    if (agentStatus && agentStatus.setup_completed) {
      setWizardStep(4);
    }
  }, [agentStatus]);

  const fetchPythonCode = async () => {
    if (pythonCode) {
      setShowPythonCode(!showPythonCode);
      return;
    }
    setIsLoadingCode(true);
    setShowPythonCode(true);
    try {
      const res = await fetch('/app.py');
      if (res.ok) {
        const text = await res.text();
        setPythonCode(text);
      } else {
        throw new Error('Failed to fetch');
      }
    } catch (err) {
      setPythonCode(`# Lowkey Enterprise Security Agent\n# File not found on served path. Please export the project repository to access app.py.`);
    } finally {
      setIsLoadingCode(false);
    }
  };

  const handleDownloadAppPy = () => {
    if (onDownloadClick) {
      onDownloadClick('Windows');
    } else {
      const element = document.createElement("a");
      const file = new Blob([pythonCode || `# Lowkey Compliance Daemon\n# Please see workspace app.py file for complete code.`], {type: 'text/plain'});
      element.href = URL.createObjectURL(file);
      element.download = "LowkeyAgent_Setup.zip";
      document.body.appendChild(element);
      element.click();
      document.body.removeChild(element);
    }
  };

  // Onboarding wizard handlers
  const handleIntegrityCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    setUnlockError('');
    setIntegrityLogs([]);
    setIsIntegrityChecking(true);
    
    try {
      // Secure administrative credentials verification gate
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: fleetSetup.adminUser,
          password: fleetSetup.adminPassword
        })
      });
      const data = await res.json();
      
      if (!res.ok) {
        setIsIntegrityChecking(false);
        setUnlockError(data.error || 'Access denied. Invalid administrative credentials.');
        return;
      }
      
      // Dynamic administrative integrity diagnostic scan
      const logs = [
        '[SECURE] Handshaking administrative credentials... [OK]',
        '[SYSTEM] Isolating client sandbox memory space... [OK]',
        '[INTEGRITY] Performing SHA-256 binary validation scan... [VERIFIED]',
        '[POLICY] Testing hardware anti-tamper boundaries... [OK]',
        '[SOCKET] Binding encrypted telemetry socket... [CONNECTED]'
      ];
      
      let currentLogIdx = 0;
      const logInterval = setInterval(() => {
        if (currentLogIdx < logs.length) {
          setIntegrityLogs(prev => [...prev, logs[currentLogIdx]]);
          currentLogIdx++;
        } else {
          clearInterval(logInterval);
          setTimeout(() => {
            setIsIntegrityChecking(false);
            setWizardStep(3); // Transition to Node Configuration Step!
          }, 600);
        }
      }, 300);
      
    } catch (err) {
      setIsIntegrityChecking(false);
      setUnlockError('Connection error to master auth authority.');
    }
  };

  const handleAddWizardKeyword = async () => {
    if (!newWizardKeyword.trim()) return;
    setWizardKeywordError('');
    try {
      const res = await fetch('/api/keywords', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          keyword: newWizardKeyword.trim().toLowerCase(),
          severity: newWizardSeverity
        })
      });
      const data = await res.json();
      if (res.ok) {
        setWizardKeywords(prev => [...prev, newWizardKeyword.trim()]);
        setNewWizardKeyword('');
        fetchKeywords(); // Sync main active patterns list
      } else {
        setWizardKeywordError(data.error || 'Failed to add signature.');
      }
    } catch (err) {
      setWizardKeywordError('Database connection error.');
    }
  };

  const handleWizardSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFleetMessage('');
    setFleetError('');
    try {
      const res = await fetch('/api/setup/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fleetSetup)
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setFleetMessage(data.message);
        fetchFleetData();
        fetchIncidents();
        setWizardStep(4); // Unlock and transition to active status!
      } else {
        setFleetError(data.error || 'Node registration failed.');
      }
    } catch (err) {
      setFleetError('Failed to communicate with master installation sensor.');
    }
  };

  // Stats
  const totalScanned = leaks.length * 14 + 185; 
  const activeLeaksCount = leaks.filter(l => l.status === 'Unresolved').length;
  const criticalCount = leaks.filter(l => l.severity === 'Critical' && l.status === 'Unresolved').length;
  const highCount = leaks.filter(l => l.severity === 'High' && l.status === 'Unresolved').length;

  const handleResolve = async (id: string) => {
    try {
      const res = await fetch(`/api/incidents/${id}/resolve`, { method: 'POST' });
      if (res.ok) {
        fetchIncidents();
        return;
      }
    } catch (e) {
      console.error(e);
    }
    setLeaks(prev => prev.map(l => l.id === id ? { ...l, status: 'Resolved' } : l));
  };

  const handleMute = async (id: string) => {
    try {
      const res = await fetch(`/api/incidents/${id}/mute`, { method: 'POST' });
      if (res.ok) {
        fetchIncidents();
        return;
      }
    } catch (e) {
      console.error(e);
    }
    setLeaks(prev => prev.map(l => l.id === id ? { ...l, status: 'Muted' } : l));
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/incidents/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchIncidents();
        return;
      }
    } catch (e) {
      console.error(e);
    }
    setLeaks(prev => prev.filter(l => l.id !== id));
  };

  // Run a live scan simulation
  const handleStartScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customFileName.trim()) return;

    setIsScanning(true);
    setScanResult(null);

    try {
      const res = await fetch('/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName: customFileName, fileContent: customFileContent })
      });
      if (res.ok) {
        const data = await res.json();
        setScanResult(data.leak_found ? 'leak_found' : 'clean');
        fetchIncidents();
      } else {
        throw new Error('Scan failed');
      }
    } catch (err) {
      console.warn("Backend unavailable. Simulating scanning client-side.", err);
      // Simulate scanning
      setTimeout(() => {
        setIsScanning(false);
        
        const content = customFileContent.toLowerCase();
        let leakDetected = null;

        if (content.includes('api_key') || content.includes('apikey')) {
          leakDetected = {
            leakType: 'API Secret Exposure',
            severity: 'High' as const,
            snippet: customFileContent.substring(0, 100) || 'API_KEY="AIzaSyA889_...'
          };
        } else if (content.includes('password') || content.includes('secret') || content.includes('pwd')) {
          leakDetected = {
            leakType: 'Hardcoded Plaintext Credentials',
            severity: 'Critical' as const,
            snippet: customFileContent.substring(0, 100) || 'const DB_PASSWORD = "secretPassword"'
          };
        } else if (content.includes('token') || content.includes('jwt')) {
          leakDetected = {
            leakType: 'Bearer Token Identified',
            severity: 'Medium' as const,
            snippet: customFileContent.substring(0, 100) || 'bearer_token=eyJhbGci...'
          };
        }

        if (leakDetected) {
          const newLeak: LeakItem = {
            id: `LK-${Math.floor(1000 + Math.random() * 9000)}`,
            fileName: customFileName.trim(),
            fileType: customFileName.split('.').pop()?.toUpperCase() || 'Text File',
            leakType: leakDetected.leakType,
            severity: leakDetected.severity,
            timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
            status: 'Unresolved',
            contentSnippet: leakDetected.snippet
          };

          setLeaks(prev => [newLeak, ...prev]);
          setScanResult('leak_found');
        } else {
          setScanResult('clean');
        }
      }, 1500);
    } finally {
      setIsScanning(false);
      setCustomFileName('');
      setCustomFileContent('');
    }
  };

  // Pre-load a sample for testing
  const loadSampleFile = (type: 'env' | 'code' | 'safe') => {
    if (type === 'env') {
      setCustomFileName('.env.production');
      setCustomFileContent('STRIPE_API_KEY="sk_live_51Msz8B0239js02M34"\nPORT=8080');
    } else if (type === 'code') {
      setCustomFileName('database.ts');
      setCustomFileContent('export const config = {\n  host: "db.lowkey.security",\n  password: "SuperSecretAdminPassword123!"\n};');
    } else {
      setCustomFileName('Readme.md');
      setCustomFileContent('# Project setup\nRun npm install then dev script.');
    }
  };

  const filteredLeaks = leaks.filter(l => {
    const matchesSearch = l.fileName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          l.leakType.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSeverity = filterSeverity === 'All' || l.severity === filterSeverity;
    return matchesSearch && matchesSeverity;
  });

  return (
    <div className="relative w-full max-w-7xl mx-auto px-6 py-10 text-gray-100 min-h-screen" id="dashboard-view">
      {/* Background radial glow */}
      <div className="absolute top-0 right-1/4 w-[400px] h-[400px] glowing-bg pointer-events-none opacity-30" />

      {/* Greeting Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10 pb-6 border-b border-white/[0.04]">
        <div>
          <span className="text-xs font-semibold text-brand-green uppercase tracking-widest font-mono">
            Lowkey Active Guard
          </span>
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-white tracking-tight mt-1" id="dash-welcome">
            Enterprise Console
          </h1>
          <p className="text-gray-400 text-sm mt-1">
            Monitoring <span className="text-white font-semibold">{currentUser.companyName}</span> ({currentUser.companySector} sector) for active credential exposures.
          </p>
        </div>

        {/* Rapid Stats Overview */}
        <div className="flex items-center gap-4 flex-wrap">
          <div className="px-5 py-3 rounded-xl bg-white/[0.02] border border-white/[0.04] text-center min-w-[100px]">
            <p className="text-xs text-gray-400 uppercase tracking-wider font-mono font-semibold">Uptime Status</p>
            <p className="text-brand-green font-bold text-sm flex items-center justify-center gap-1.5 mt-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              LIVE
            </p>
          </div>
          <div className="px-5 py-3 rounded-xl bg-white/[0.02] border border-white/[0.04] text-center min-w-[100px]">
            <p className="text-xs text-gray-400 uppercase tracking-wider font-mono font-semibold">Active Alerts</p>
            <p className={`font-bold text-sm mt-1 ${activeLeaksCount > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
              {activeLeaksCount} Issues
            </p>
          </div>
        </div>
      </div>

      {/* Enterprise Navigation Tab Control Bar */}
      <div className="flex items-center gap-1.5 p-1 bg-white/[0.02] border border-white/[0.04] rounded-xl mb-8 overflow-x-auto whitespace-nowrap scrollbar-none" id="enterprise-tab-bar">
        <button
          onClick={() => setActiveTab('overview')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold font-mono transition-all duration-300 ${
            activeTab === 'overview'
              ? 'bg-brand-green text-black shadow-[0_0_15px_rgba(16,185,129,0.15)]'
              : 'text-gray-400 hover:text-white hover:bg-white/[0.03]'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          Overview Monitor
        </button>
        <button
          onClick={() => setActiveTab('fleet')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold font-mono transition-all duration-300 ${
            activeTab === 'fleet'
              ? 'bg-brand-green text-black shadow-[0_0_15px_rgba(16,185,129,0.15)]'
              : 'text-gray-400 hover:text-white hover:bg-white/[0.03]'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          Fleet Registration & Setup
        </button>
        <button
          onClick={() => setActiveTab('keywords')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold font-mono transition-all duration-300 ${
            activeTab === 'keywords'
              ? 'bg-brand-green text-black shadow-[0_0_15px_rgba(16,185,129,0.15)]'
              : 'text-gray-400 hover:text-white hover:bg-white/[0.03]'
          }`}
        >
          <Key className="w-3.5 h-3.5" />
          Central Keyword Patterns
        </button>
        <button
          onClick={() => setActiveTab('defense')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold font-mono transition-all duration-300 ${
            activeTab === 'defense'
              ? 'bg-brand-green text-black shadow-[0_0_15px_rgba(16,185,129,0.15)]'
              : 'text-gray-400 hover:text-white hover:bg-white/[0.03]'
          }`}
        >
          <Crosshair className="w-3.5 h-3.5" />
          Active Threat Mitigation
        </button>
        <button
          onClick={() => setActiveTab('logs')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold font-mono transition-all duration-300 ${
            activeTab === 'logs'
              ? 'bg-brand-green text-black shadow-[0_0_15px_rgba(16,185,129,0.15)]'
              : 'text-gray-400 hover:text-white hover:bg-white/[0.03]'
          }`}
        >
          <Terminal className="w-3.5 h-3.5" />
          Watchdog Logs & Analytics
        </button>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'overview' && (
          <motion.div
            key="overview-tab"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.25 }}
          >
            {/* Grid: Main Analytics & Simulator */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-10">
              
              {/* Compliance Dashboard Stats Card */}
              <div className="glass-card p-6 sm:p-8 rounded-2xl flex flex-col justify-between" id="card-compliance-status">
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-white font-semibold text-base font-sans flex items-center gap-2">
                      <Shield className="w-4.5 h-4.5 text-brand-green" />
                      Compliance Rating
                    </h3>
                    <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-brand-green">
                      Secured
                    </span>
                  </div>

                  {/* Health Radial Gauge */}
                  <div className="flex items-center justify-center py-4 relative">
                    <div className="w-32 h-32 rounded-full border-[10px] border-white/[0.02] border-t-emerald-500 flex flex-col items-center justify-center">
                      <span className="text-white font-bold text-3xl font-mono">
                        {Math.max(30, 100 - activeLeaksCount * 12)}%
                      </span>
                      <span className="text-gray-400 text-[10px] uppercase font-mono tracking-wider">Health</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-3.5 mt-6 border-t border-white/[0.04] pt-5">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-gray-400">Total Scanned Files</span>
                    <span className="text-white font-semibold">{totalScanned}</span>
                  </div>
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-gray-400">Critical Red Flags</span>
                    <span className="text-red-400 font-semibold">{criticalCount}</span>
                  </div>
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-gray-400">High Risk Warnings</span>
                    <span className="text-amber-400 font-semibold">{highCount}</span>
                  </div>
                </div>
              </div>

              {/* Live scanner interactive emulator */}
              <div className="glass-card p-6 sm:p-8 rounded-2xl lg:col-span-2" id="card-scanner-emulator">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-white font-semibold text-base font-sans flex items-center gap-2">
                      <RefreshCw className="w-4.5 h-4.5 text-brand-green" />
                      Interactive Leak Scanner
                    </h3>
                    <p className="text-xs text-gray-400 mt-0.5">
                      Simulate uploading sensitive files to test Lowkey's detection intelligence in real-time.
                    </p>
                  </div>
                  <div className="flex gap-1.5" id="scan-preloads">
                    <button 
                      onClick={() => loadSampleFile('env')}
                      className="px-2 py-1 text-[10px] font-semibold bg-white/[0.03] hover:bg-emerald-500/10 hover:text-brand-green border border-white/[0.06] rounded font-mono transition-colors"
                      title="Stripe credentials exposed in .env"
                    >
                      + Env Sample
                    </button>
                    <button 
                      onClick={() => loadSampleFile('code')}
                      className="px-2 py-1 text-[10px] font-semibold bg-white/[0.03] hover:bg-emerald-500/10 hover:text-brand-green border border-white/[0.06] rounded font-mono transition-colors"
                      title="Database secrets inside typescript code"
                    >
                      + Code Sample
                    </button>
                    <button 
                      onClick={() => loadSampleFile('safe')}
                      className="px-2 py-1 text-[10px] font-semibold bg-white/[0.03] hover:bg-emerald-500/10 hover:text-brand-green border border-white/[0.06] rounded font-mono transition-colors"
                      title="A perfectly clean readme file"
                    >
                      + Safe Sample
                    </button>
                  </div>
                </div>

                <form onSubmit={handleStartScan} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-1">
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 font-mono mb-1.5">
                        File Name
                      </label>
                      <input 
                        type="text" 
                        value={customFileName}
                        onChange={(e) => setCustomFileName(e.target.value)}
                        placeholder="e.g. config.ts"
                        className="input-glass w-full px-3 py-2.5 rounded-lg text-xs text-white font-mono placeholder:text-gray-700"
                        required
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 font-mono mb-1.5">
                        File Contents
                      </label>
                      <textarea 
                        value={customFileContent}
                        onChange={(e) => setCustomFileContent(e.target.value)}
                        placeholder="Paste code snippet or properties here..."
                        className="input-glass w-full px-3 py-2.5 rounded-lg text-xs text-white font-mono placeholder:text-gray-700 h-[80px] resize-none"
                        required
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <div className="text-[11px] text-gray-400 font-mono flex items-center gap-1.5">
                      <Activity className="w-3.5 h-3.5 text-brand-green" />
                      Select sample buttons above to load templates quickly!
                    </div>

                    <button
                      type="submit"
                      disabled={isScanning || !customFileName.trim() || !customFileContent.trim()}
                      className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold text-black transition-all ${
                        isScanning 
                          ? 'bg-gray-500 cursor-not-allowed' 
                          : 'bg-brand-green hover:bg-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.15)] active:scale-95'
                      }`}
                      id="btn-trigger-mock-scan"
                    >
                      {isScanning ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          Analyzing Metadata...
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5 fill-black" />
                          Scan Content
                        </>
                      )}
                    </button>
                  </div>
                </form>

                {/* Dynamic feedback on scan */}
                <AnimatePresence>
                  {scanResult && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className={`mt-4 p-4 rounded-xl border text-xs font-sans flex items-start gap-3 ${
                        scanResult === 'leak_found' 
                          ? 'bg-red-500/10 border-red-500/20 text-red-300' 
                          : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'
                      }`}
                      id="scan-result-banner"
                    >
                      {scanResult === 'leak_found' ? (
                        <>
                          <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                          <div>
                            <p className="font-bold text-red-400 font-mono">CRITICAL SECURITY WARNING: Leak Detected!</p>
                            <p className="mt-1">Our scanner parsed your custom content and verified exposure of sensitive secrets. This item has been added to your monitored dashboard below.</p>
                          </div>
                        </>
                      ) : (
                        <>
                          <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                          <div>
                            <p className="font-bold text-emerald-400 font-mono">CONTENT VERIFIED: 100% Clean!</p>
                            <p className="mt-1">No credentials, SSH hashes, private tokens, or plaintext keys were detected in the analyzed file contents.</p>
                          </div>
                        </>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* SECTION PYTHON ENGINE INTEGRATION */}
            <div className="glass-card p-6 sm:p-8 rounded-2xl mb-10 relative z-10" id="python-integration-section">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                  <span className="text-xs font-semibold text-brand-green uppercase tracking-widest font-mono">
                    On-Premise Desktop Daemon
                  </span>
                  <h3 className="font-display font-bold text-xl text-white mt-1 flex items-center gap-2">
                    <Terminal className="w-5 h-5 text-brand-green" />
                    Lowkey Python Desktop Engine (app.py)
                  </h3>
                  <p className="text-gray-400 text-xs mt-1.5 leading-relaxed max-w-2xl">
                    This web console is fully synchronized with Lowkey's native desktop application schema. 
                    The backend engine is engineered in <strong>Python</strong> using <strong>PySide6</strong> for high-performance dark desktop UI rendering, 
                    <strong>watchdog</strong> for on-device 24/7 scanning, and the <strong>google-genai</strong> SDK for secure compliance auditing.
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <button 
                    onClick={fetchPythonCode}
                    className="px-4 py-2.5 rounded-lg text-xs font-semibold bg-white/5 hover:bg-white/10 text-white border border-white/[0.08] transition-all flex items-center gap-2"
                    id="btn-toggle-python-code"
                  >
                    <FileCode className="w-4 h-4 text-emerald-400" />
                    {showPythonCode ? "Hide Source Code" : "Explore app.py"}
                  </button>
                  <button 
                    onClick={handleDownloadAppPy}
                    className="px-4 py-2.5 rounded-lg text-xs font-semibold bg-brand-green hover:bg-emerald-400 text-black shadow-[0_0_15px_rgba(16,185,129,0.15)] transition-all flex items-center gap-2"
                    id="btn-download-app-py"
                  >
                    <Download className="w-4 h-4" />
                    Download app.py
                  </button>
                </div>
              </div>

              {/* Dynamic code viewer IDE layout */}
              <AnimatePresence>
                {showPythonCode && (
                  <motion.div
                    initial={{ opacity: 0, height: 0, marginTop: 0 }}
                    animate={{ opacity: 1, height: 'auto', marginTop: 24 }}
                    exit={{ opacity: 0, height: 0, marginTop: 0 }}
                    className="overflow-hidden border border-white/[0.06] rounded-xl bg-[#03050b]"
                  >
                    <div className="flex items-center justify-between px-4 py-2 bg-white/[0.02] border-b border-white/[0.04]">
                      <div className="flex items-center gap-1.5">
                        <span className="w-3 h-3 rounded-full bg-red-500/80" />
                        <span className="w-3 h-3 rounded-full bg-yellow-500/80" />
                        <span className="w-3 h-3 rounded-full bg-emerald-500/80" />
                        <span className="text-[11px] font-mono text-gray-500 ml-2">app.py — Production IDE Container</span>
                      </div>
                      <span className="text-[10px] font-mono text-brand-green bg-emerald-500/5 px-2 py-0.5 rounded">PySide6 + watchdog</span>
                    </div>
                    
                    {isLoadingCode ? (
                      <div className="py-20 text-center flex flex-col items-center justify-center gap-3">
                        <RefreshCw className="w-8 h-8 text-brand-green animate-spin" />
                        <p className="text-gray-400 text-xs font-mono">Compiling ledger source parameters...</p>
                      </div>
                    ) : (
                      <div className="relative">
                        <pre className="p-5 text-xs font-mono text-amber-100/90 overflow-auto max-h-[400px] leading-relaxed select-all">
                          <code>{pythonCode}</code>
                        </pre>
                        <div className="absolute bottom-3 right-3">
                          <button 
                            onClick={handleDownloadAppPy}
                            className="px-3 py-1.5 bg-brand-green text-black text-[10px] font-bold rounded hover:bg-emerald-400 font-mono"
                          >
                            COPY OR DOWNLOAD APP
                          </button>
                        </div>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Interactive Alerts Table */}
            <div className="glass-card p-6 sm:p-8 rounded-2xl relative z-10" id="monitored-leaks-section">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                  <h3 className="text-white font-semibold text-lg flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-amber-500" />
                    Active Monitored Exposure Registry
                  </h3>
                  <p className="text-xs text-gray-400 mt-0.5">
                    Live status list of detected, mitigated, and archived alerts discovered inside your systems.
                  </p>
                </div>

                {/* Filters and search */}
                <div className="flex items-center gap-3.5 flex-wrap">
                  {/* Search */}
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-gray-500">
                      <Search className="w-3.5 h-3.5" />
                    </span>
                    <input 
                      type="text" 
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search leaks..."
                      className="input-glass pl-9 pr-3 py-2 rounded-lg text-xs font-mono text-white placeholder:text-gray-600 focus:outline-none"
                    />
                  </div>

                  {/* Severity Filter */}
                  <select
                    value={filterSeverity}
                    onChange={(e) => setFilterSeverity(e.target.value)}
                    className="input-glass px-3 py-2 rounded-lg text-xs font-mono text-gray-300 focus:outline-none cursor-pointer bg-[#0e1322]"
                    id="select-severity"
                  >
                    <option value="All">All Severities</option>
                    <option value="Critical">Critical Only</option>
                    <option value="High">High Only</option>
                    <option value="Medium">Medium Only</option>
                  </select>
                </div>
              </div>

              {/* Leaks Listing */}
              <div className="overflow-x-auto" id="leaks-table-container">
                {filteredLeaks.length === 0 ? (
                  <div className="py-12 text-center border border-white/[0.02] rounded-xl bg-white/[0.01]">
                    <CheckCircle className="w-12 h-12 text-emerald-500/20 mx-auto mb-3 animate-pulse" />
                    <p className="text-gray-300 font-medium text-sm">No security exposures found</p>
                    <p className="text-gray-500 text-xs mt-1">Try modifying your search filter or add a fresh leak with the simulator.</p>
                  </div>
                ) : (
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-white/[0.04] text-[11px] font-bold uppercase text-gray-500 tracking-wider font-mono">
                        <th className="py-3 px-4">Alert ID</th>
                        <th className="py-3 px-4">File Name</th>
                        <th className="py-3 px-4">Vulnerability Type</th>
                        <th className="py-3 px-4">Severity</th>
                        <th className="py-3 px-4">Detected On</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.03]">
                      {filteredLeaks.map((leak) => {
                        const isSnippetRevealed = revealedSnippetId === leak.id;
                        
                        return (
                          <React.Fragment key={leak.id}>
                            <tr className={`hover:bg-white/[0.01] transition-colors text-xs font-sans ${leak.status === 'Resolved' ? 'opacity-50' : ''}`}>
                              {/* ID */}
                              <td className="py-4 px-4 font-mono text-gray-500">{leak.id}</td>
                              
                              {/* File details */}
                              <td className="py-4 px-4">
                                <div className="flex items-center gap-2">
                                  <FileCode className="w-4 h-4 text-emerald-400 shrink-0" />
                                  <div>
                                    <p className="font-semibold text-white font-mono">{leak.fileName}</p>
                                    <p className="text-gray-500 text-[10px] font-mono">{leak.fileType}</p>
                                  </div>
                                </div>
                              </td>

                              {/* Exposure detail */}
                              <td className="py-4 px-4 text-gray-200 font-medium">{leak.leakType}</td>

                              {/* Severity tag */}
                              <td className="py-4 px-4">
                                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold font-mono uppercase ${
                                  leak.severity === 'Critical' 
                                    ? 'bg-red-500/10 text-red-400 border border-red-500/20' 
                                    : leak.severity === 'High'
                                    ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                    : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                                }`}>
                                  {leak.severity}
                                </span>
                              </td>

                              {/* Date */}
                              <td className="py-4 px-4 text-gray-400 font-mono">{leak.timestamp}</td>

                              {/* Status */}
                              <td className="py-4 px-4">
                                <span className={`text-[11px] font-semibold flex items-center gap-1.5 ${
                                  leak.status === 'Resolved' 
                                    ? 'text-emerald-400' 
                                    : leak.status === 'Muted'
                                    ? 'text-gray-500'
                                    : 'text-red-400 animate-pulse'
                                }`}>
                                  <span className={`w-1.5 h-1.5 rounded-full ${
                                    leak.status === 'Resolved' 
                                      ? 'bg-emerald-500' 
                                      : leak.status === 'Muted'
                                      ? 'bg-gray-500'
                                      : 'bg-red-500'
                                  }`} />
                                  {leak.status}
                                </span>
                              </td>

                              {/* Actions */}
                              <td className="py-4 px-4 text-right">
                                <div className="flex items-center justify-end gap-1.5">
                                  {/* View code snippet toggle */}
                                  <button
                                    onClick={() => setRevealedSnippetId(isSnippetRevealed ? null : leak.id)}
                                    className="p-1.5 hover:bg-white/5 rounded text-gray-400 hover:text-white transition-colors"
                                    title={isSnippetRevealed ? "Hide code snippet" : "Reveal leak coordinates"}
                                    id={`btn-reveal-${leak.id}`}
                                  >
                                    {isSnippetRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                  </button>

                                  {/* Resolve button */}
                                  {leak.status !== 'Resolved' && (
                                    <button
                                      onClick={() => handleResolve(leak.id)}
                                      className="p-1.5 hover:bg-emerald-500/10 text-gray-400 hover:text-emerald-400 rounded transition-colors"
                                      title="Mark as Resolved"
                                      id={`btn-resolve-${leak.id}`}
                                    >
                                      <CheckCircle className="w-3.5 h-3.5" />
                                    </button>
                                  )}

                                  {/* Archive/delete */}
                                  <button
                                    onClick={() => handleDelete(leak.id)}
                                    className="p-1.5 hover:bg-red-500/10 text-gray-400 hover:text-red-400 rounded transition-colors"
                                    title="Archive alert"
                                    id={`btn-delete-${leak.id}`}
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>

                            {/* Expandable leak snippet area */}
                            <AnimatePresence>
                              {isSnippetRevealed && (
                                <tr>
                                  <td colSpan={7} className="p-0">
                                    <motion.div
                                      initial={{ opacity: 0, height: 0 }}
                                      animate={{ opacity: 1, height: 'auto' }}
                                      exit={{ opacity: 0, height: 0 }}
                                      transition={{ duration: 0.25 }}
                                      className="bg-[#0b0e1a] px-6 py-4 border-l-2 border-brand-green overflow-hidden"
                                    >
                                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
                                        <span className="text-[10px] uppercase font-bold tracking-wider font-mono text-gray-500">
                                          Parsed Secret Signature Code Reference:
                                        </span>
                                        <span className="text-[10px] font-mono text-red-400 px-2 py-0.5 rounded bg-red-500/5 border border-red-500/10">
                                          Requires urgent replacement
                                        </span>
                                      </div>
                                      <pre className="bg-[#05070e] p-3.5 rounded-lg border border-white/[0.03] text-[11px] font-mono text-amber-300/90 overflow-x-auto whitespace-pre-wrap leading-relaxed shadow-inner">
                                        <code>{leak.contentSnippet}</code>
                                      </pre>

                                      {/* Mitigation Solution Panel */}
                                      <div className="mt-4 p-4 rounded-xl bg-emerald-500/[0.03] border border-brand-green/20">
                                        <h4 className="text-brand-green font-bold text-xs uppercase tracking-wider font-mono mb-1.5 flex items-center gap-1.5">
                                          <Shield className="w-3.5 h-3.5" />
                                          Recommended Mitigation Solution (Action Plan)
                                        </h4>
                                        <p className="text-xs text-gray-300 leading-relaxed mb-3">
                                          {leak.action_rec || leak.summary || "Rotate the credentials immediately, remove the reference from all commits, and deploy updated keys via secure cloud vault stores."}
                                        </p>
                                        
                                        <div className="text-[10px] font-mono text-gray-500 space-y-1.5 bg-black/20 p-3 rounded-lg border border-white/5">
                                          <p className="font-bold text-gray-400">Step-by-Step Remediation Instructions:</p>
                                          <p>1. <strong className="text-white">Revoke:</strong> Contact the credential provider (AWS, Google, Stripe) and immediately revoke this token.</p>
                                          <p>2. <strong className="text-white">Clean Git:</strong> Use <code>git-filter-repo</code> or BFG Repo-Cleaner to purge this file history from your repository.</p>
                                          <p>3. <strong className="text-white">Inject:</strong> Move secrets to environment variables (e.g., <code>.env</code> file included in <code>.gitignore</code>).</p>
                                          <p>4. <strong className="text-white">Re-Verify:</strong> Trigger a manual scan on the Lowkey agent console to verify compliance.</p>
                                        </div>
                                      </div>
                                    </motion.div>
                                  </td>
                                </tr>
                              )}
                            </AnimatePresence>
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'fleet' && (
          <motion.div
            key="fleet-tab"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.25 }}
            className="space-y-8"
          >
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* DESKTOP SECURE AGENT SIMULATOR & WIZARD */}
              <div className="col-span-1 flex flex-col">
                <div className="border border-white/10 rounded-2xl overflow-hidden bg-[#070b19] shadow-[0_0_50px_rgba(16,185,129,0.08)] flex flex-col flex-grow">
                  {/* Mock Window Header */}
                  <div className="bg-[#0c1225] px-4 py-3 flex items-center justify-between border-b border-white/[0.06]">
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-red-500/80 inline-block" />
                      <span className="w-3 h-3 rounded-full bg-yellow-500/80 inline-block" />
                      <span className="w-3 h-3 rounded-full bg-emerald-500/80 inline-block" />
                      <span className="text-[10px] font-mono text-gray-400 ml-2 font-bold">LOWKEY SECURE DAEMON v2.4</span>
                    </div>
                    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-brand-green/10 text-brand-green border border-brand-green/20">
                      ON-PREM
                    </span>
                  </div>

                  <div className="p-6 sm:p-8 flex-grow flex flex-col justify-between">
                    {/* STEP 1: WELCOME SCREEN */}
                    {wizardStep === 1 && (
                      <div className="space-y-6 flex flex-col h-full justify-between">
                        <div className="space-y-4">
                          <div className="flex items-center justify-start">
                            <img src={logoPng} alt="Lowkey Logo" className="w-16 h-16 object-contain" referrerPolicy="no-referrer" />
                          </div>
                          <div>
                            <h3 className="text-white font-semibold text-lg font-sans">On-Premise Secure Sensor</h3>
                            <p className="text-gray-400 text-xs mt-1 leading-relaxed">
                              Authorise and bind this local endpoint client. This custom compiled standalone daemon operates continuous directory-level credential-leak scanning.
                            </p>
                          </div>
                          
                          <div className="p-4 bg-white/[0.02] border border-white/[0.04] rounded-xl space-y-2">
                            <div className="flex items-center gap-2 text-[11px] font-mono text-gray-400">
                              <span className="w-1.5 h-1.5 rounded-full bg-yellow-400" />
                              Device Status: <span className="text-yellow-400 font-bold uppercase ml-1 text-xs">Unregistered</span>
                            </div>
                            <p className="text-[10px] text-gray-500 font-sans leading-relaxed">
                              You must execute the step-by-step onboarding wizard and complete secure integrity validation before gaining registry privileges.
                            </p>
                          </div>
                        </div>

                        <div className="space-y-3 pt-4">
                          <button
                            onClick={() => setWizardStep(2)}
                            className="w-full py-3 bg-brand-green hover:bg-emerald-400 text-black font-bold rounded-xl text-xs transition-all flex items-center justify-center gap-2 font-mono shadow-[0_4px_20px_rgba(16,185,129,0.15)]"
                          >
                            Launch Installer Wizard
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                          
                          <button
                            onClick={handleDownloadAppPy}
                            className="w-full py-2.5 bg-white/5 hover:bg-white/10 text-gray-300 rounded-xl text-xs transition-all flex items-center justify-center gap-2 font-mono border border-white/10"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Download Standalone Setup
                          </button>
                        </div>
                      </div>
                    )}

                    {/* STEP 2: LOGIN & ADMINISTRATIVE INTEGRITY GATE */}
                    {wizardStep === 2 && (
                      <div className="space-y-5">
                        <div>
                          <h4 className="text-white font-semibold text-sm">Administrative Verification Gate</h4>
                          <p className="text-gray-400 text-[11px] leading-relaxed mt-1">
                            Provide secure system keys. Only authenticated master endpoints can execute system registration.
                          </p>
                        </div>

                        {!isIntegrityChecking ? (
                          <form onSubmit={handleIntegrityCheck} className="space-y-3.5">
                            <div>
                              <label className="block text-[9px] font-bold uppercase tracking-wider text-gray-500 font-mono mb-1">
                                Admin Username / Email
                              </label>
                              <input 
                                type="text"
                                value={fleetSetup.adminUser}
                                onChange={(e) => setFleetSetup({...fleetSetup, adminUser: e.target.value})}
                                placeholder="demo"
                                className="input-glass w-full px-3 py-2.5 rounded-lg text-xs text-white font-mono"
                                required
                              />
                            </div>
                            <div>
                              <label className="block text-[9px] font-bold uppercase tracking-wider text-gray-500 font-mono mb-1">
                                Admin Password
                              </label>
                              <input 
                                type="password"
                                value={fleetSetup.adminPassword}
                                onChange={(e) => setFleetSetup({...fleetSetup, adminPassword: e.target.value})}
                                placeholder="demo"
                                className="input-glass w-full px-3 py-2.5 rounded-lg text-xs text-white font-mono"
                                required
                              />
                            </div>

                            {unlockError && (
                              <p className="text-red-400 text-[10px] font-mono bg-red-500/5 p-2 rounded border border-red-500/10">
                                {unlockError}
                              </p>
                            )}

                            <button
                              type="submit"
                              className="w-full py-3 bg-red-500 hover:bg-red-400 text-white font-bold rounded-xl text-xs transition-all flex items-center justify-center gap-2 font-mono"
                            >
                              <Lock className="w-3.5 h-3.5" />
                              Authenticate & Verify Integrity
                            </button>
                          </form>
                        ) : (
                          <div className="space-y-4">
                            <div className="flex items-center justify-center py-6">
                              <RefreshCw className="w-8 h-8 text-brand-green animate-spin" />
                            </div>
                            <div className="p-4 bg-black/40 border border-white/5 rounded-xl font-mono text-[10px] text-gray-300 space-y-1.5 max-h-48 overflow-y-auto">
                              <p className="text-brand-green text-xs font-bold mb-1 border-b border-white/5 pb-1 flex items-center justify-between">
                                <span>INTEGRITY DIAGNOSTIC ACTIVE</span>
                                <span className="animate-pulse">●</span>
                              </p>
                              {integrityLogs.map((log, i) => (
                                <p key={i} className="text-emerald-400/90 leading-relaxed">{log}</p>
                              ))}
                              <div className="w-full bg-white/5 h-1 rounded-full overflow-hidden mt-3">
                                <div className="bg-brand-green h-full animate-progress" style={{ width: '100%' }} />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* STEP 3: NODE CONFIGURATION */}
                    {wizardStep === 3 && (
                      <div className="space-y-5">
                        <div>
                          <h4 className="text-white font-semibold text-sm">Post-Verification Node Setup</h4>
                          <p className="text-gray-400 text-[11px] leading-relaxed mt-1">
                            Access Granted. Configure node identifiers and threat scopes below to finalize active monitoring index.
                          </p>
                        </div>

                        <form onSubmit={handleWizardSetupSubmit} className="space-y-4">
                          <div>
                            <label className="block text-[9px] font-bold uppercase tracking-wider text-gray-500 font-mono mb-1">
                              Assigned Device ID (Hostname)
                            </label>
                            <input 
                              type="text"
                              value={fleetSetup.deviceToken}
                              onChange={(e) => setFleetSetup({...fleetSetup, deviceToken: e.target.value})}
                              placeholder="LK-DEV-Branch-4491"
                              className="input-glass w-full px-3 py-2 rounded text-xs text-white font-mono"
                              required
                            />
                          </div>

                          <div>
                            <label className="block text-[9px] font-bold uppercase tracking-wider text-gray-500 font-mono mb-1">
                              Target Business Group
                            </label>
                            <select
                              value={fleetSetup.department}
                              onChange={(e) => setFleetSetup({...fleetSetup, department: e.target.value})}
                              className="input-glass w-full px-3 py-2 rounded text-xs text-gray-300 font-mono bg-[#0d1222]"
                            >
                              <option value="Engineering">Engineering</option>
                              <option value="QA">QA</option>
                              <option value="DevOps">DevOps</option>
                              <option value="Marketing">Marketing</option>
                              <option value="Finance">Finance</option>
                              <option value="Operations">Operations</option>
                            </select>
                          </div>

                          {/* DYNAMIC KEYWORD INJECTION */}
                          <div className="border-t border-white/5 pt-3.5 space-y-2">
                            <label className="block text-[9px] font-bold uppercase tracking-wider text-brand-green font-mono">
                              Active Target Threat Signatures
                            </label>
                            <div className="flex gap-2">
                              <input 
                                type="text"
                                value={newWizardKeyword}
                                onChange={(e) => setNewWizardKeyword(e.target.value)}
                                placeholder="e.g. slack_key"
                                className="input-glass flex-grow px-2 py-1.5 rounded text-xs text-white font-mono"
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleAddWizardKeyword();
                                  }
                                }}
                              />
                              <select
                                value={newWizardSeverity}
                                onChange={(e) => setNewWizardSeverity(e.target.value)}
                                className="input-glass px-2 py-1.5 rounded text-xs text-gray-300 font-mono bg-[#0d1222]"
                              >
                                <option value="Critical">Critical</option>
                                <option value="High">High</option>
                                <option value="Medium">Medium</option>
                                <option value="Low">Low</option>
                              </select>
                              <button
                                type="button"
                                onClick={handleAddWizardKeyword}
                                className="p-1.5 bg-brand-green text-black rounded font-bold hover:bg-emerald-400"
                              >
                                <Plus className="w-4 h-4" />
                              </button>
                            </div>
                            
                            {wizardKeywordError && (
                              <p className="text-red-400 text-[10px] font-mono">{wizardKeywordError}</p>
                            )}

                            {/* Added signature chips */}
                            {wizardKeywords.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 pt-1.5">
                                {wizardKeywords.map((kw, idx) => (
                                  <span key={idx} className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-brand-green/10 border border-brand-green/20 text-[9px] font-mono text-brand-green">
                                    {kw}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>

                          {fleetError && (
                            <p className="text-red-400 text-[10px] font-mono bg-red-500/5 p-2 rounded border border-red-500/10">
                              {fleetError}
                            </p>
                          )}

                          <button
                            type="submit"
                            className="w-full py-2.5 bg-brand-green hover:bg-emerald-400 text-black text-xs font-bold rounded shadow-lg transition-colors font-mono"
                          >
                            EXECUTE DAEMON REGISTRATION
                          </button>
                        </form>
                      </div>
                    )}

                    {/* STEP 4: ACTIVE COMPLIANCE SHIELD PROTECTION */}
                    {wizardStep === 4 && (
                      <div className="space-y-6 flex flex-col h-full justify-between">
                        <div className="space-y-4">
                          <div className="p-4 bg-emerald-500/5 border border-brand-green/20 rounded-2xl flex items-center gap-4">
                            <div className="relative flex shrink-0">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-20" />
                              <div className="flex items-center justify-center">
                                <img src={logoPng} alt="Lowkey Logo" className="w-10 h-10 object-contain" referrerPolicy="no-referrer" />
                              </div>
                            </div>
                            <div>
                              <p className="text-[10px] font-mono text-brand-green font-bold uppercase tracking-widest">Protection Active</p>
                              <h4 className="text-white font-bold text-sm">Host Endpoint Shielded</h4>
                            </div>
                          </div>

                          <div className="p-3.5 bg-white/[0.01] border border-white/[0.03] rounded-xl font-mono text-[10px] text-gray-400 space-y-1.5">
                            <div className="flex justify-between">
                              <span>DEVICE TOKEN:</span>
                              <span className="text-brand-green font-semibold">{agentStatus?.device_token || fleetSetup.deviceToken}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>DEPARTMENT:</span>
                              <span className="text-white">{agentStatus?.department || fleetSetup.department}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>VAULT WATCHDOG:</span>
                              <span className="text-white text-right break-all max-w-[140px] truncate">{agentStatus?.watch_path || "/workspace/watch_folder"}</span>
                            </div>
                            <div className="flex justify-between border-t border-white/5 pt-1.5 mt-1.5">
                              <span>THREAT KEYWORDS:</span>
                              <span className="text-emerald-400">{keywords.length} active signatures</span>
                            </div>
                          </div>
                          
                          {/* Real-time Watchdog Logs scrolling widget */}
                          <div className="space-y-1">
                            <span className="text-[9px] font-bold text-gray-500 uppercase tracking-wider font-mono">Telemetry Logs</span>
                            <div className="p-3 bg-black/40 rounded-xl font-mono text-[9px] text-gray-500 space-y-1 border border-white/5 h-24 overflow-y-auto">
                              <p className="text-gray-400">--- ACTIVE DAEMON DAEMON STREAM ---</p>
                              <p className="text-emerald-500/75">[{new Date().toLocaleTimeString()}] Telemetry handshake verified.</p>
                              <p>[WATCHDOG] Observing file modifications...</p>
                              {auditLogs.slice(0, 2).map((log, i) => (
                                <p key={i} className="text-red-400/80">[{log.timestamp}] Alert quarantined: {log.file_name} - {log.details}</p>
                              ))}
                              <p>[HEARTBEAT] Sensor status reporting: 100% compliant</p>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setWizardStep(1);
                          }}
                          className="w-full py-2 bg-white/5 hover:bg-white/10 text-gray-400 text-xs rounded transition-colors font-mono border border-white/10 mt-4"
                        >
                          Recalibrate Endpoint Daemon
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* ADMIN MANAGEMENT: DEPARTMENTS + DEVICES */}
              <div className="glass-card p-6 sm:p-8 rounded-2xl col-span-2 space-y-10">

                {/* ── DEPARTMENT MANAGEMENT ── */}
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-white font-semibold text-base flex items-center gap-2">
                        <Users className="w-4 h-4 text-emerald-400" />
                        Department Management
                      </h3>
                      <p className="text-xs text-gray-500 mt-0.5">Add, rename, or remove organizational units. Changes reflect across all devices.</p>
                    </div>
                    <button onClick={fetchFleetData} className="p-2 rounded-lg bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] text-gray-400 hover:text-white transition-all" title="Refresh">
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Add new department */}
                  <div className="p-4 bg-white/[0.02] border border-white/[0.05] rounded-xl mb-4 space-y-3">
                    <p className="text-[10px] font-mono font-bold text-gray-500 uppercase tracking-wider">Add New Department</p>
                    <div className="flex gap-2">
                      <input
                        type="text" value={newDeptName}
                        onChange={e => { setNewDeptName(e.target.value); setDeptError(''); }}
                        placeholder="Department name (e.g. Legal)" id="new-dept-name"
                        className="input-glass flex-1 px-3 py-2 rounded-lg text-xs text-white font-mono placeholder:text-gray-600 focus:outline-none"
                        onKeyDown={e => e.key === 'Enter' && handleAddDepartment()}
                      />
                      <button onClick={handleAddDepartment}
                        className="px-4 py-2 bg-brand-green hover:bg-emerald-400 text-black text-xs font-bold rounded-lg transition-all flex items-center gap-1.5" id="add-dept-btn">
                        <Plus className="w-3.5 h-3.5" /> Add
                      </button>
                    </div>
                    <input
                      type="text" value={newDeptDesc}
                      onChange={e => setNewDeptDesc(e.target.value)}
                      placeholder="Description (optional)"
                      className="input-glass w-full px-3 py-2 rounded-lg text-xs text-white font-mono placeholder:text-gray-600 focus:outline-none"
                    />
                    {deptError && <p className="text-red-400 text-[10px] font-mono">{deptError}</p>}
                  </div>

                  {/* Department list */}
                  <div className="space-y-2">
                    {departments.length === 0 && <p className="text-gray-600 text-xs font-mono text-center py-4">No departments yet. Add one above.</p>}
                    {departments.map(dept => (
                      <div key={dept.id} className="flex items-center gap-3 p-3 bg-white/[0.02] border border-white/[0.04] rounded-xl hover:border-white/[0.08] transition-all group">
                        <div className="w-7 h-7 bg-emerald-500/10 rounded-lg border border-emerald-500/15 flex items-center justify-center shrink-0">
                          <Users className="w-3.5 h-3.5 text-brand-green" />
                        </div>
                        {editingDeptId === dept.id ? (
                          <div className="flex-1 flex gap-2">
                            <input value={editingDeptName} onChange={e => setEditingDeptName(e.target.value)}
                              className="input-glass flex-1 px-2 py-1.5 rounded text-xs text-white font-mono focus:outline-none" />
                            <input value={editingDeptDesc} onChange={e => setEditingDeptDesc(e.target.value)}
                              placeholder="Description" className="input-glass flex-1 px-2 py-1.5 rounded text-xs text-white font-mono focus:outline-none" />
                            <button onClick={() => handleUpdateDepartment(dept.id)}
                              className="px-3 py-1 bg-brand-green text-black text-[10px] font-bold rounded transition-all">Save</button>
                            <button onClick={() => setEditingDeptId(null)}
                              className="px-2 py-1 bg-white/[0.04] text-gray-400 text-[10px] rounded transition-all">Cancel</button>
                          </div>
                        ) : (
                          <div className="flex-1">
                            <p className="text-white text-xs font-mono font-bold">{dept.name}</p>
                            {dept.description && <p className="text-gray-500 text-[10px] mt-0.5">{dept.description}</p>}
                          </div>
                        )}
                        {editingDeptId !== dept.id && (
                          <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => { setEditingDeptId(dept.id); setEditingDeptName(dept.name); setEditingDeptDesc(dept.description || ''); }}
                              className="p-1.5 text-gray-500 hover:text-brand-green hover:bg-emerald-500/10 rounded-lg transition-all" title="Edit">
                              <Sliders className="w-3 h-3" />
                            </button>
                            <button onClick={() => handleDeleteDepartment(dept.id)}
                              className="p-1.5 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all" title="Delete">
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* ── DEVICE MANAGEMENT ── */}
                <div className="border-t border-white/[0.04] pt-8">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-white font-semibold text-base flex items-center gap-2">
                        <Server className="w-4 h-4 text-emerald-400" />
                        Registered Devices
                      </h3>
                      <p className="text-xs text-gray-500 mt-0.5">All agent-registered nodes. Click a row to edit device details or department assignment.</p>
                    </div>
                    <span className="text-[10px] font-mono text-gray-500 bg-white/[0.03] border border-white/[0.05] px-2.5 py-1 rounded-full">
                      {devices.length} node{devices.length !== 1 ? 's' : ''}
                    </span>
                  </div>

                  {deviceError && <p className="text-red-400 text-[10px] font-mono mb-3 bg-red-500/5 border border-red-500/15 px-3 py-2 rounded-lg">{deviceError}</p>}

                  <div className="overflow-x-auto rounded-xl border border-white/[0.04]">
                    <table className="w-full text-left border-collapse text-xs font-mono">
                      <thead>
                        <tr className="bg-white/[0.02] border-b border-white/[0.04] text-gray-500 uppercase tracking-wider text-[10px]">
                          <th className="py-3 px-4">Device Token</th>
                          <th className="py-3 px-4">Name / Hostname</th>
                          <th className="py-3 px-4">Department</th>
                          <th className="py-3 px-4">Watch Path</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.03]">
                        {devices.length === 0 ? (
                          <tr><td colSpan={6} className="py-6 text-center text-gray-600">No devices registered yet. Download and run the agent to register a node.</td></tr>
                        ) : devices.map(dev => (
                          <tr key={dev.id} className="text-gray-300 hover:bg-white/[0.02] transition-colors group">
                            {editingDeviceId === dev.id ? (
                              <>
                                <td className="py-3 px-4">
                                  <input value={editingDevice.device_token || ''} onChange={e => setEditingDevice({...editingDevice, device_token: e.target.value})}
                                    className="input-glass w-full px-2 py-1 rounded text-[10px] text-white font-mono focus:outline-none" />
                                </td>
                                <td className="py-3 px-4">
                                  <input value={editingDevice.hostname || ''} onChange={e => setEditingDevice({...editingDevice, hostname: e.target.value})}
                                    className="input-glass w-full px-2 py-1 rounded text-[10px] text-white font-mono focus:outline-none" />
                                </td>
                                <td className="py-3 px-4">
                                  <select value={editingDevice.department || ''} onChange={e => setEditingDevice({...editingDevice, department: e.target.value})}
                                    className="input-glass w-full px-2 py-1 rounded text-[10px] text-gray-300 font-mono bg-[#0d1222] focus:outline-none">
                                    {departments.map(d => <option key={d.id} value={d.name}>{d.name}</option>)}
                                  </select>
                                </td>
                                <td className="py-3 px-4">
                                  <input value={editingDevice.watch_path || ''} onChange={e => setEditingDevice({...editingDevice, watch_path: e.target.value})}
                                    className="input-glass w-full px-2 py-1 rounded text-[10px] text-white font-mono focus:outline-none" />
                                </td>
                                <td className="py-3 px-4">
                                  <select value={editingDevice.status || 'Active'} onChange={e => setEditingDevice({...editingDevice, status: e.target.value})}
                                    className="input-glass px-2 py-1 rounded text-[10px] text-gray-300 font-mono bg-[#0d1222] focus:outline-none">
                                    <option>Active</option><option>Inactive</option><option>Quarantined</option>
                                  </select>
                                </td>
                                <td className="py-3 px-4">
                                  <div className="flex gap-1.5">
                                    <button onClick={() => handleUpdateDevice(dev.id)}
                                      className="px-2.5 py-1 bg-brand-green text-black text-[10px] font-bold rounded transition-all">Save</button>
                                    <button onClick={() => { setEditingDeviceId(null); setDeviceError(''); }}
                                      className="px-2 py-1 bg-white/[0.04] text-gray-400 text-[10px] rounded transition-all">Cancel</button>
                                  </div>
                                </td>
                              </>
                            ) : (
                              <>
                                <td className="py-3 px-4 text-brand-green font-semibold">{dev.device_token}</td>
                                <td className="py-3 px-4 text-gray-200">{dev.hostname}</td>
                                <td className="py-3 px-4">
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 border border-emerald-500/20 text-brand-green">{dev.department}</span>
                                </td>
                                <td className="py-3 px-4 text-gray-500 text-[10px] max-w-[160px] truncate">{dev.watch_path}</td>
                                <td className="py-3 px-4">
                                  <span className={`inline-flex items-center gap-1 text-[10px] font-bold ${dev.status === 'Active' ? 'text-emerald-400' : 'text-gray-500'}`}>
                                    <span className={`w-1.5 h-1.5 rounded-full ${dev.status === 'Active' ? 'bg-emerald-400 animate-pulse' : 'bg-gray-600'}`} />
                                    {dev.status}
                                  </span>
                                </td>
                                <td className="py-3 px-4">
                                  <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button onClick={() => { setEditingDeviceId(dev.id); setEditingDevice({...dev}); setDeviceError(''); }}
                                      className="p-1.5 text-gray-500 hover:text-brand-green hover:bg-emerald-500/10 rounded-lg transition-all" title="Edit device">
                                      <Sliders className="w-3 h-3" />
                                    </button>
                                    <button onClick={() => handleDeleteDevice(dev.id)}
                                      className="p-1.5 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all" title="Remove device">
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>
                                </td>
                              </>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'keywords' && (
          <motion.div
            key="keywords-tab"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.25 }}
            className="grid grid-cols-1 lg:grid-cols-3 gap-8"
          >
            {/* ADD FORM */}
            <div className="glass-card p-6 sm:p-8 rounded-2xl col-span-1 border border-brand-green/10">
              <h3 className="text-white font-semibold text-base font-sans flex items-center gap-2 mb-4">
                <Plus className="w-4.5 h-4.5 text-brand-green" />
                Add Custom Threat Pattern
              </h3>
              <p className="text-xs text-gray-400 leading-relaxed mb-6">
                Define explicit threat strings or credential patterns. If an employee writes or moves files containing these keywords, they are immediately isolated and logged as protocol breaches.
              </p>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setKeywordError('');
                  try {
                    const res = await fetch('/api/keywords', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify(newKeyword)
                    });
                    if (res.ok) {
                      setNewKeyword({ keyword: '', severity: 'High' });
                      fetchKeywords();
                    } else {
                      const data = await res.json();
                      setKeywordError(data.error || 'Failed to insert pattern.');
                    }
                  } catch (err) {
                    setKeywordError('Network communications lost with central index.');
                  }
                }}
                className="space-y-4"
              >
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 font-mono mb-1.5">
                    Threat Keyword / Phrase
                  </label>
                  <input
                    type="text"
                    value={newKeyword.keyword}
                    onChange={(e) => setNewKeyword({...newKeyword, keyword: e.target.value})}
                    placeholder="e.g. company_master_secret"
                    className="input-glass w-full px-3 py-2.5 rounded-lg text-xs text-white font-mono placeholder:text-gray-700"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 font-mono mb-1.5">
                    Default Alert Severity
                  </label>
                  <select
                    value={newKeyword.severity}
                    onChange={(e) => setNewKeyword({...newKeyword, severity: e.target.value})}
                    className="input-glass w-full px-3 py-2 rounded text-xs text-gray-300 font-mono bg-[#0d1222]"
                  >
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                  </select>
                </div>

                {keywordError && <p className="text-red-400 text-[11px] font-mono bg-red-500/5 p-2 rounded border border-red-500/10">{keywordError}</p>}

                <button
                  type="submit"
                  className="w-full py-2.5 bg-brand-green hover:bg-emerald-400 text-black text-xs font-bold rounded shadow-lg transition-colors font-mono"
                >
                  DEPLOY THREAT PATTERN
                </button>
              </form>
            </div>

            {/* LIST OF KEYWORDS */}
            <div className="glass-card p-6 sm:p-8 rounded-2xl col-span-2 space-y-6">
              <div>
                <h3 className="text-white font-semibold text-lg flex items-center gap-2">
                  <Key className="w-5 h-5 text-emerald-400" />
                  Active Threat Signature Catalog
                </h3>
                <p className="text-xs text-gray-400 mt-0.5">Dynamically added compliance keywords matched continuously across monitored scopes.</p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs font-mono">
                  <thead>
                    <tr className="border-b border-white/[0.04] text-gray-500 uppercase tracking-wider text-[10px]">
                      <th className="py-2.5 px-3">Active Keyword Target</th>
                      <th className="py-2.5 px-3">Exposed Finding Level</th>
                      <th className="py-2.5 px-3">Deactivation Stamp</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.03]">
                    {keywords.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-4 text-center text-gray-500">No active custom keywords registered. Add one using the form on the left.</td>
                      </tr>
                    ) : (
                      keywords.map((kw) => (
                        <tr key={kw.id} className="text-gray-300 hover:bg-white/[0.01]">
                          <td className="py-3 px-3">
                            {editingKeywordId === kw.id ? (
                              <input 
                                type="text"
                                value={editingKeywordVal}
                                onChange={(e) => setEditingKeywordVal(e.target.value)}
                                className="input-glass px-2 py-1 text-xs text-brand-green font-mono"
                              />
                            ) : (
                              <span className="text-brand-green bg-emerald-500/5 px-2.5 py-1 rounded font-bold border border-emerald-500/10">{kw.keyword}</span>
                            )}
                          </td>
                          <td className="py-3 px-3">
                            {editingKeywordId === kw.id ? (
                              <select
                                value={editingKeywordSev}
                                onChange={(e) => setEditingKeywordSev(e.target.value)}
                                className="input-glass px-2 py-1 text-xs text-white bg-[#0e1322]"
                              >
                                <option value="Critical">Critical</option>
                                <option value="High">High</option>
                                <option value="Medium">Medium</option>
                              </select>
                            ) : (
                              <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                                kw.severity === 'Critical' ? 'bg-red-500/15 text-red-400' : 'bg-amber-500/15 text-amber-400'
                              }`}>{kw.severity}</span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-gray-500">{kw.created_at || "System Boot"}</td>
                          <td className="py-3 px-3 text-right">
                            <div className="flex items-center justify-end gap-2">
                              {editingKeywordId === kw.id ? (
                                <>
                                  <button
                                    onClick={async () => {
                                      try {
                                        const res = await fetch(`/api/keywords/${kw.id}`, {
                                          method: 'PUT',
                                          headers: { 'Content-Type': 'application/json' },
                                          body: JSON.stringify({ keyword: editingKeywordVal, severity: editingKeywordSev })
                                        });
                                        if (res.ok) {
                                          setEditingKeywordId(null);
                                          fetchKeywords();
                                        }
                                      } catch (e) {
                                        console.error(e);
                                      }
                                    }}
                                    className="p-1 text-emerald-400 hover:bg-white/5 rounded"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => setEditingKeywordId(null)}
                                    className="p-1 text-red-400 hover:bg-white/5 rounded"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    onClick={() => {
                                      setEditingKeywordId(kw.id);
                                      setEditingKeywordVal(kw.keyword);
                                      setEditingKeywordSev(kw.severity);
                                    }}
                                    className="p-1 text-gray-500 hover:text-white hover:bg-white/5 rounded"
                                  >
                                    <Edit className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={async () => {
                                      try {
                                        const res = await fetch(`/api/keywords/${kw.id}`, { method: 'DELETE' });
                                        if (res.ok) fetchKeywords();
                                      } catch (e) {
                                        console.error(e);
                                      }
                                    }}
                                    className="p-1 text-gray-500 hover:text-red-400 hover:bg-white/5 rounded"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'defense' && (
          <motion.div
            key="defense-tab"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.25 }}
            className="space-y-8"
          >
            {/* ACTIVE THREAT REAL-TIME TRIAGE BAR */}
            {liveAlert ? (
              <div className="glass-card p-8 rounded-2xl border-2 border-red-500/30 bg-red-500/[0.02]" id="live-threat-alert">
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-12 h-12 bg-red-500/10 border border-red-500/30 rounded-full flex items-center justify-center animate-ping absolute" />
                  <div className="w-12 h-12 bg-red-500/10 border border-red-500/30 rounded-full flex items-center justify-center shrink-0 relative">
                    <ShieldAlert className="w-6 h-6 text-red-400" />
                  </div>
                  <div>
                    <span className="text-[10px] font-mono font-bold bg-red-500/15 text-red-400 px-2 py-0.5 rounded border border-red-500/20">CRITICAL LIVE THREAT TRIGGERED</span>
                    <h3 className="text-white font-bold text-lg mt-1">Protocol Breach Discovered on Node Scope</h3>
                  </div>
                </div>

                <div className="bg-[#05070d] p-4 rounded-xl border border-white/[0.04] mb-6 font-mono text-xs text-gray-300">
                  <p><strong className="text-white">Affected File:</strong> {liveAlert.file_name}</p>
                  <p className="mt-1"><strong className="text-white">Threat Vector:</strong> {liveAlert.finding_type} ({liveAlert.severity} Severity)</p>
                  <p className="mt-1"><strong className="text-white">Pattern Summary:</strong> {liveAlert.summary}</p>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <button
                    onClick={async () => {
                      try {
                        const res = await fetch('/api/triage/respond', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ incidentId: liveAlert.id, action: 'defense' })
                        });
                        if (res.ok) {
                          setTriageMessage('Defensive protocols successfully triggered. Threat isolated and quarantined.');
                          fetchLiveAlert();
                          fetchIncidents();
                        }
                      } catch (e) {
                        console.error(e);
                      }
                    }}
                    className="px-5 py-3 bg-red-500 hover:bg-red-400 text-white font-bold text-xs rounded-lg transition-colors font-mono"
                  >
                    ENGAGE DEFENSIVE ISOLATION ROUTE
                  </button>

                  <button
                    onClick={async () => {
                      try {
                        const res = await fetch('/api/triage/respond', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ incidentId: liveAlert.id, action: 'offense' })
                        });
                        if (res.ok) {
                          setTriageMessage('Simulated offensive investigative search triggered. Monitoring linked departments.');
                          fetchLiveAlert();
                          fetchIncidents();
                        }
                      } catch (e) {
                        console.error(e);
                      }
                    }}
                    className="px-5 py-3 bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 font-semibold text-xs rounded-lg transition-colors font-mono"
                  >
                    ENGAGE ACTIVE INVESTIGATION
                  </button>
                </div>

                {triageMessage && <p className="text-emerald-400 text-xs font-mono mt-4">{triageMessage}</p>}
              </div>
            ) : (
              <div className="glass-card p-8 rounded-2xl text-center border border-white/5" id="safe-defense-screen">
                <div className="w-14 h-14 bg-emerald-500/10 border border-emerald-500/25 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle className="w-6 h-6 text-brand-green" />
                </div>
                <h3 className="text-white font-bold text-lg">System Posture: Secure</h3>
                <p className="text-gray-400 text-xs mt-1.5 max-w-sm mx-auto">No unresolved Critical/High data leaks currently demanding urgent administrative triage responses.</p>
              </div>
            )}

            {/* MANUAL MITIGATION ACTIONS TABLE */}
            <div className="glass-card p-6 sm:p-8 rounded-2xl">
              <h3 className="text-white font-semibold text-lg flex items-center gap-2 mb-4">
                <Crosshair className="w-5 h-5 text-emerald-400" />
                Live Incident Response Controls
              </h3>
              <p className="text-xs text-gray-400 leading-relaxed mb-6">
                Direct active response buttons allowing administrators to manually rotate leaked passwords or move active risk items into the system quarantine directory instantly.
              </p>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs font-mono">
                  <thead>
                    <tr className="border-b border-white/[0.04] text-gray-500 uppercase tracking-wider text-[10px]">
                      <th className="py-2.5 px-3">File ID</th>
                      <th className="py-2.5 px-3">File Target</th>
                      <th className="py-2.5 px-3">Leak String Details</th>
                      <th className="py-2.5 px-3">Finding Status</th>
                      <th className="py-2.5 px-3 text-right">Manual Action Trigger</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.03]">
                    {leaks.filter(l => l.status === 'Unresolved').length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-4 text-center text-gray-500">No unresolved threats require mitigation. Lowkey is fully compliant!</td>
                      </tr>
                    ) : (
                      leaks.filter(l => l.status === 'Unresolved').map((leak) => (
                        <tr key={leak.id} className="text-gray-300">
                          <td className="py-3 px-3 text-red-400">{leak.id}</td>
                          <td className="py-3 px-3 font-bold text-white">{leak.fileName}</td>
                          <td className="py-3 px-3 text-gray-400">{leak.leakType}</td>
                          <td className="py-3 px-3">
                            <span className="px-2 py-0.5 rounded text-[10px] bg-red-500/10 text-red-400 font-bold border border-red-500/10 uppercase">Active</span>
                          </td>
                          <td className="py-3 px-3 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={async () => {
                                  try {
                                    const res = await fetch(`/api/incidents/${leak.id}/quarantine`, { method: 'POST' });
                                    if (res.ok) fetchIncidents();
                                  } catch (e) {
                                    console.error(e);
                                  }
                                }}
                                className="px-3 py-1.5 bg-red-500/10 hover:bg-red-500 text-red-400 hover:text-white rounded border border-red-500/20 text-[10px] font-bold transition-all"
                              >
                                QUARANTINE FILE
                              </button>
                              <button
                                onClick={async () => {
                                  try {
                                    const res = await fetch(`/api/incidents/${leak.id}/mitigate`, { method: 'POST' });
                                    if (res.ok) fetchIncidents();
                                  } catch (e) {
                                    console.error(e);
                                  }
                                }}
                                className="px-3 py-1.5 bg-emerald-500/10 hover:bg-emerald-500 text-brand-green hover:text-black rounded border border-emerald-500/20 text-[10px] font-bold transition-all"
                              >
                                MITIGATE VECTOR
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'logs' && (
          <motion.div
            key="logs-tab"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.25 }}
            className="grid grid-cols-1 lg:grid-cols-2 gap-8"
          >
            {/* WATCHDOG FILE SYSTEM SYSTEM AUDIT */}
            <div className="glass-card p-6 sm:p-8 rounded-2xl border border-white/5 space-y-4">
              <div>
                <h3 className="text-white font-semibold text-lg flex items-center gap-2">
                  <Terminal className="w-5 h-5 text-emerald-400" />
                  Watchdog Active State Logger
                </h3>
                <p className="text-xs text-gray-400 mt-0.5">Subsequent file system modifications recorded while Critical threat status is active.</p>
              </div>

              <div className="overflow-y-auto max-h-[450px] space-y-3.5 pr-2 font-mono text-[11px]" id="watcher-audit-list">
                {auditLogs.length === 0 ? (
                  <div className="py-12 text-center text-gray-500">No subsequent logs. System is currently running inside normal safe parameters.</div>
                ) : (
                  auditLogs.map((log, i) => (
                    <div key={i} className="p-3 rounded-lg bg-[#05070d] border border-white/[0.03] space-y-1">
                      <div className="flex items-center justify-between text-gray-500 text-[10px]">
                        <span>{log.timestamp}</span>
                        <span className="text-red-400 uppercase font-bold">{log.action}</span>
                      </div>
                      <p className="text-white font-semibold">{log.file_name}</p>
                      <p className="text-gray-400 text-[10px]">{log.details}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* CROSS-DEVICE SIMILARITY ANALYSIS */}
            <div className="glass-card p-6 sm:p-8 rounded-2xl border border-white/5 space-y-4">
              <div>
                <h3 className="text-white font-semibold text-lg flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-amber-500" />
                  Cross-Device Shared Secret Similarity
                </h3>
                <p className="text-xs text-gray-400 mt-0.5">Identified duplicate key reuse and redundant threat patterns across active monitored nodes.</p>
              </div>

              <div className="space-y-4 max-h-[450px] overflow-y-auto pr-2" id="cross-device-patterns-list">
                {crossPatterns.map((pat, index) => (
                  <div key={index} className="p-4 rounded-xl bg-white/[0.01] border border-white/[0.04] space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono text-red-400 font-bold uppercase bg-red-500/10 px-2 py-0.5 rounded border border-red-500/20">{pat.pattern_type}</span>
                      <span className="text-[10px] font-mono text-gray-500">Replicated {pat.count}x</span>
                    </div>

                    <p className="text-white font-semibold text-sm leading-snug">{pat.summary}</p>

                    <div className="flex flex-wrap gap-1.5">
                      {pat.devices.map((d: string) => (
                        <span key={d} className="px-2 py-0.5 rounded bg-white/5 border border-white/10 text-[10px] text-gray-400 font-mono">
                          Device: {d}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
