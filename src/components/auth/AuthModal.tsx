import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { DPSLogo } from '../common/DPSLogo';
import { 
  Lock, 
  Mail, 
  ArrowRight, 
  Loader2, 
  KeyRound, 
  Eye, 
  EyeOff,
  Sparkles,
  Info,
  HelpCircle,
  ShieldCheck,
  CheckCircle2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface AuthModalProps {
  initialMode?: 'login' | 'forgot';
  onSuccess?: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ 
  initialMode = 'login',
  onSuccess 
}) => {
  const { login, resetPassword } = useAuth();
  const { success, error, warning } = useToast();

  const [mode, setMode] = useState<'login' | 'forgot'>(initialMode);
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [selectedPreset, setSelectedPreset] = useState<string | null>(null);

  // Authorized School Role Portals with Auto-Fill Passwords
  const premadeAccounts = [
    {
      role: 'Student',
      email: 'student@msdpssharjah.com',
      pass: 'student.123',
      badge: 'Student Privileges',
      color: 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
    },
    {
      role: 'Teacher',
      email: 'teacher@msdpssharjah.com',
      pass: 'teacher.123',
      badge: 'Teacher Privileges',
      color: 'bg-teal-50 text-teal-800 border-teal-200 hover:bg-teal-100 dark:bg-teal-950/40 dark:text-teal-300 dark:border-teal-800',
    },
    {
      role: 'Admin',
      email: 'admin@msdpssharjah.com',
      pass: 'admin.123',
      badge: 'Admin Privileges',
      color: 'bg-green-100 text-green-900 border-green-300 hover:bg-green-200 dark:bg-green-950/60 dark:text-green-300 dark:border-green-800',
    },
  ];

  const handleSelectPreset = (acc: typeof premadeAccounts[0]) => {
    setEmail(acc.email);
    setPassword(acc.pass);
    setSelectedPreset(acc.role);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      warning('Email Required', 'Please enter your DPS email address.');
      return;
    }

    setLoading(true);

    try {
      if (mode === 'login') {
        await login(email, password);
        success('Welcome to DPS Sharjah', 'Authenticated into Smart Lost & Found Hub.');
        onSuccess?.();
      } else if (mode === 'forgot') {
        await resetPassword(email);
        success('Password Reset Sent', 'Check your inbox for a secure password reset link.');
        setMode('login');
      }
    } catch (err: unknown) {
      console.error('Auth error:', err);
      const msg = (err as Error)?.message || 'Authentication failed. Please verify credentials.';
      if (msg.includes('user-not-found') || msg.includes('wrong-password') || msg.includes('invalid-credential')) {
        error('Invalid Credentials', 'The email or password entered does not match DPS records.');
      } else {
        error('Authentication Error', msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden flex flex-col justify-center items-center py-12 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-emerald-50/70 via-slate-50 to-emerald-50/50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 transition-colors">
      
      {/* Insane Animated Background Particle Orbs */}
      <motion.div 
        animate={{ 
          scale: [1, 1.25, 0.95, 1],
          x: [0, 50, -40, 0],
          y: [0, -60, 40, 0],
          opacity: [0.35, 0.55, 0.35]
        }}
        transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-10 left-10 w-96 h-96 bg-emerald-400/20 dark:bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" 
      />

      <motion.div 
        animate={{ 
          scale: [1, 0.85, 1.2, 1],
          x: [0, -60, 50, 0],
          y: [0, 50, -30, 0],
          opacity: [0.3, 0.5, 0.3]
        }}
        transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
        className="absolute bottom-10 right-10 w-[30rem] h-[30rem] bg-green-500/20 dark:bg-green-600/15 rounded-full blur-3xl pointer-events-none" 
      />

      {/* Floating geometric badge particles */}
      <div className="absolute inset-0 bg-[radial-gradient(#10b981_1px,transparent_1px)] [background-size:24px_24px] opacity-15 pointer-events-none" />

      <div className="max-w-md w-full relative z-10">
        
        {/* Animated Brand Header */}
        <motion.div 
          initial={{ opacity: 0, y: -25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="text-center mb-6"
        >
          <motion.div 
            whileHover={{ scale: 1.05, rotate: 2 }}
            transition={{ type: "spring", stiffness: 300, damping: 15 }}
            className="inline-block mb-3"
          >
            <DPSLogo size="lg" showText={false} className="mx-auto drop-shadow-lg" />
          </motion.div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white font-heading tracking-tight">
            Delhi Private School Sharjah
          </h1>
          <p className="text-xs uppercase font-extrabold tracking-widest text-emerald-700 dark:text-emerald-400 mt-1">
            Smart Lost & Found
          </p>
        </motion.div>

        {/* Auth Card with Framer Motion entry */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-emerald-100 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl shadow-emerald-950/10 dark:shadow-black/50"
        >
          
          {mode === 'forgot' && (
            <div className="mb-6 pb-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                  Reset Account Password
                </h3>
                <p className="text-xs text-slate-500">
                  Enter your DPS registered email to receive recovery instructions.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMode('login')}
                className="text-xs font-semibold text-emerald-600 hover:underline"
              >
                Back to Login
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* Email field */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-emerald-600" />
                School Email Address *
              </label>
              <input
                type="email"
                required
                placeholder="e.g. student@msdpssharjah.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setSelectedPreset(null);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 focus:outline-hidden transition-all shadow-xs"
              />
            </div>

            {/* Password field */}
            {mode !== 'forgot' && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-emerald-600" />
                    Password *
                  </label>
                  <button
                    type="button"
                    onClick={() => setMode('forgot')}
                    className="text-[11px] text-emerald-700 dark:text-emerald-400 hover:underline font-medium"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Enter account password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setSelectedPreset(null);
                    }}
                    className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 focus:outline-hidden transition-all shadow-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            {/* Submit Button with smooth hover and tap animations */}
            <div className="pt-2">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-emerald-600 via-green-600 to-emerald-700 hover:from-emerald-700 hover:to-green-700 transition-all shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Authenticating with DPS Cloud...
                  </>
                ) : (
                  <>
                    <span>
                      {mode === 'login'
                        ? 'Sign In'
                        : 'Send Password Reset Link'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </motion.button>
            </div>
          </form>

          {/* Premade Demo Credentials Selector */}
          <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                Quick-Select Accounts:
              </span>
              <span className="text-[10px] text-slate-400">Click to fill</span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {premadeAccounts.map((acc) => (
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  key={acc.role}
                  type="button"
                  onClick={() => handleSelectPreset(acc)}
                  className={`p-2.5 rounded-xl border text-center transition-all text-xs font-semibold flex flex-col items-center gap-1 ${acc.color} ${
                    selectedPreset === acc.role ? 'ring-2 ring-emerald-500 font-bold shadow-xs' : ''
                  }`}
                >
                  <span className="font-bold flex items-center gap-1">
                    {acc.role}
                    {selectedPreset === acc.role && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
                  </span>
                  <span className="text-[10px] opacity-80 truncate w-full">{acc.badge}</span>
                </motion.button>
              ))}
            </div>
          </div>

          {/* Official ICT Notice (Replacing Register Option) */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="mt-5 p-3.5 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/50 text-slate-700 dark:text-slate-300 text-xs flex items-start gap-2.5"
          >
            <Info className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div className="leading-relaxed text-[11px]">
              <span className="font-bold text-slate-900 dark:text-white block mb-0.5">
                New User Account Creation:
              </span>
              If you want to create a new account, please contact (email / meet in person) the <strong>DPS Sharjah ICT Department</strong> to have your school profile provisioned and authorized.
            </div>
          </motion.div>

        </motion.div>

        {/* School Footer Note */}
        <p className="mt-5 text-center text-[11px] text-slate-400 dark:text-slate-500">
          Delhi Private School Sharjah &bull; Authorized Educational Access Only
        </p>

      </div>
    </div>
  );
};
