import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useAnnouncements } from '../context/AnnouncementContext';
import { useItemNotifications } from '../context/NotificationContext';
import { DPSLogo } from './common/DPSLogo';
import { 
  Search, 
  PlusCircle, 
  QrCode, 
  FileText, 
  Settings, 
  LogOut, 
  Sun, 
  Moon, 
  ShieldAlert, 
  Activity,
  Menu, 
  X,
  Radio,
  Bell,
  BellRing,
  HelpCircle,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface NavbarProps {
  activeTab: string;
  onSelectTab: (tab: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ activeTab, onSelectTab }) => {
  const { currentUser, role, logout } = useAuth();
  const { resolvedTheme, setTheme } = useTheme();
  const { unreadCount } = useAnnouncements();
  const { permission, enableNotifications, sendTestNotification } = useItemNotifications();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const toggleTheme = () => {
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  };

  const navItems = [
    { id: 'directory', label: 'Directory', icon: <Search className="w-4 h-4" /> },
    { 
      id: 'announcements', 
      label: 'Announcements', 
      icon: <Radio className="w-4 h-4 text-current" />,
      badge: unreadCount > 0 ? unreadCount : undefined
    },
    { id: 'report', label: 'Report Item', icon: <PlusCircle className="w-4 h-4" /> },
    { id: 'scanner', label: 'Scan QR Code', icon: <QrCode className="w-4 h-4" /> },
    { id: 'my-reports', label: 'My Reports', icon: <FileText className="w-4 h-4" /> },
    { id: 'faq', label: 'FAQ', icon: <HelpCircle className="w-4 h-4" /> },
    // Admin only navigation items
    ...(role === 'ADMIN' ? [
      { id: 'admin', label: 'Admin Panal', icon: <ShieldAlert className="w-4 h-4 text-current" /> },
      { id: 'audit-logs', label: 'Audit Logs', icon: <Activity className="w-4 h-4 text-current" /> }
    ] : []),
    { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4" /> },
  ];

  const handleNavClick = (id: string) => {
    onSelectTab(id);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-emerald-100 dark:border-slate-800 transition-colors shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        
        {/* Brand */}
        <motion.div 
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => handleNavClick('directory')}
          className="cursor-pointer flex items-center gap-3 shrink-0"
        >
          <DPSLogo size="sm" showText={true} />
        </motion.div>

        {/* Desktop Navigation links with smooth sliding and reshaping indicator */}
        <nav className="hidden md:flex items-center gap-1 relative">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`relative flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors duration-200 cursor-pointer select-none ${
                  isActive
                    ? 'text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-emerald-700 dark:hover:text-emerald-300 hover:bg-emerald-50/50 dark:hover:bg-slate-800/50'
                }`}
              >
                {/* Sliding indicator that reshapes to the exact width and height of the tab's name and icon */}
                {isActive && (
                  <motion.div
                    layoutId="navbarActiveIndicator"
                    transition={{
                      type: 'spring',
                      stiffness: 380,
                      damping: 30,
                    }}
                    className="absolute inset-0 bg-emerald-600 rounded-xl shadow-md shadow-emerald-600/25 pointer-events-none"
                  />
                )}

                <span className={`relative z-10 flex items-center gap-2 ${
                  isActive ? '[&_svg]:stroke-white [&_svg]:text-white' : ''
                }`}>
                  {item.icon}
                  <span>{item.label}</span>
                  {item.badge && item.badge > 0 ? (
                    <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black leading-none ${
                      isActive ? 'bg-white text-emerald-700' : 'bg-rose-600 text-white animate-pulse'
                    }`}>
                      {item.badge}
                    </span>
                  ) : null}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Right side tools */}
        <div className="hidden md:flex items-center gap-3">
          {/* Real-time Match & Status Browser Notifications Toggle */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            type="button"
            onClick={permission === 'granted' ? sendTestNotification : enableNotifications}
            className={`relative p-2 rounded-xl border transition-all cursor-pointer ${
              permission === 'granted'
                ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 hover:text-emerald-600'
            }`}
            title={
              permission === 'granted'
                ? 'Real-Time Browser Notifications Active (Click to test chime)'
                : 'Click to enable real-time browser notifications for found matches'
            }
          >
            {permission === 'granted' ? (
              <>
                <BellRing className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span className="absolute top-1 right-1 w-2 h-2 bg-emerald-500 rounded-full ring-2 ring-white dark:ring-slate-900" />
              </>
            ) : (
              <Bell className="w-4 h-4" />
            )}
          </motion.button>

          {/* Quick theme switch */}
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-xl text-slate-500 hover:text-emerald-800 dark:text-slate-400 dark:hover:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-slate-800 transition-colors"
            title="Toggle color theme"
          >
            {resolvedTheme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-slate-600" />
            )}
          </motion.button>

          {/* User profile pill */}
          <div className="flex items-center gap-2.5 pl-3 border-l border-slate-200 dark:border-slate-800">
            <div className="flex flex-col text-right">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate max-w-[130px]">
                {currentUser?.email?.split('@')[0]}
              </span>
              <span className="text-[10px] uppercase font-bold text-emerald-700 dark:text-emerald-400">
                {role || 'Student'}
              </span>
            </div>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={logout}
              className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </motion.button>
          </div>
        </div>

        {/* Mobile menu hamburger button */}
        <div className="flex items-center gap-2 md:hidden">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-xl text-slate-500 hover:bg-emerald-50 dark:hover:bg-slate-800"
          >
            {resolvedTheme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-slate-600" />
            )}
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-slate-800"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </motion.button>
        </div>

      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden border-t border-emerald-100 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 pt-3 pb-6 space-y-3"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  {currentUser?.email}
                </p>
                <span className="text-[10px] uppercase font-bold text-emerald-700 dark:text-emerald-400">
                  Role: {role || 'Student'}
                </span>
              </div>
            </div>

            <div className="space-y-1">
              {navItems.map((item) => (
                <motion.button
                  key={item.id}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-semibold text-left transition-all ${
                    activeTab === item.id
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {item.icon}
                    <span>{item.label}</span>
                  </div>
                  {item.badge && item.badge > 0 ? (
                    <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black leading-none ${
                      activeTab === item.id ? 'bg-white text-emerald-700' : 'bg-rose-600 text-white'
                    }`}>
                      {item.badge}
                    </span>
                  ) : null}
                </motion.button>
              ))}
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={permission === 'granted' ? sendTestNotification : enableNotifications}
                className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-semibold bg-emerald-50/70 dark:bg-slate-800/80 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-slate-700"
              >
                <div className="flex items-center gap-2">
                  {permission === 'granted' ? (
                    <BellRing className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <Bell className="w-4 h-4 text-slate-500" />
                  )}
                  <span>
                    {permission === 'granted' ? 'Real-Time Notifications Active' : 'Enable Real-Time Alerts'}
                  </span>
                </div>
                <span className="text-[10px] font-bold underline">
                  {permission === 'granted' ? 'Test Chime' : 'Turn On'}
                </span>
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={logout}
                className="w-full flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Sign Out Account
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
