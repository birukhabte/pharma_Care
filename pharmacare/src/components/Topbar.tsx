'use client';

import React, { useState, useEffect, memo } from 'react';
import { Bell, Search, Menu, X, ChevronDown, LogOut, AlertCircle, AlertTriangle, Info, CheckCircle, XCircle, Moon, Sun } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useTranslation } from '@/i18n';
import { useTheme } from '@/hooks/useTheme';
import LanguageSwitcher from '@/components/LanguageSwitcher';

interface TopbarProps {
  onMobileMenuToggle?: () => void;
  mobileMenuOpen?: boolean;
}

interface Notification {
  _id: string;
  type: 'info' | 'warning' | 'alert' | 'success' | 'error' | 'urgent';
  category: string;
  title: string;
  message: string;
  link?: string;
  read: boolean;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  createdAt: string;
}

const Topbar = memo(function Topbar({ onMobileMenuToggle, mobileMenuOpen }: TopbarProps) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { t } = useTranslation();
  const { theme, toggleTheme, mounted: themeMounted } = useTheme();

  // Load user data on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const userData = localStorage.getItem('user');
      if (userData) {
        setUser(JSON.parse(userData));
      }
    }
  }, []);

  // Fetch notifications
  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const response = await api.getNotifications({ limit: 10 });
      setNotifications(response.notifications || []);
      setUnreadCount(response.unreadCount || 0);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch notifications on mount and when notification panel opens
  useEffect(() => {
    fetchNotifications();
    // Poll for new notifications every 60 seconds only when tab is visible
    const interval = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        fetchNotifications();
      }
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  // Also fetch when notification panel opens
  useEffect(() => {
    if (notifOpen) {
      fetchNotifications();
    }
  }, [notifOpen]);

  // Mark notification as read
  const markAsRead = async (notificationId: string) => {
    try {
      await api.markNotificationAsRead(notificationId);
      setNotifications(prev =>
        prev.map(n => n._id === notificationId ? { ...n, read: true } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  // Mark all as read
  const markAllAsRead = async () => {
    try {
      await api.markAllNotificationsAsRead();
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error('Error marking all as read:', error);
    }
  };

  // Handle notification click
  const handleNotificationClick = (notification: Notification) => {
    if (!notification.read) {
      markAsRead(notification._id);
    }
    if (notification.link) {
      router.push(notification.link);
      setNotifOpen(false);
    }
  };

  // Get notification icon based on type
  const getNotificationIcon = (type: string, priority: string) => {
    const iconClass = priority === 'urgent' ? 'text-red-600' : 
                      type === 'error' ? 'text-red-500' :
                      type === 'warning' ? 'text-amber-500' :
                      type === 'success' ? 'text-green-500' :
                      'text-teal-500';
    
    if (type === 'urgent' || type === 'error') return <XCircle size={16} className={iconClass} />;
    if (type === 'warning') return <AlertTriangle size={16} className={iconClass} />;
    if (type === 'success') return <CheckCircle size={16} className={iconClass} />;
    return <Info size={16} className={iconClass} />;
  };

  // Get time ago string
  const getTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (seconds < 60) return t('topbar.justNow');
    if (seconds < 3600) return t('topbar.minutesAgo', { count: Math.floor(seconds / 60) });
    if (seconds < 86400) return t('topbar.hoursAgo', { count: Math.floor(seconds / 3600) });
    return t('topbar.daysAgo', { count: Math.floor(seconds / 86400) });
  };

  // Get priority badge color
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'bg-red-100 text-red-700';
      case 'high': return 'bg-orange-100 text-orange-700';
      case 'medium': return 'bg-yellow-100 text-yellow-700';
      default: return 'bg-blue-100 text-blue-700';
    }
  };

  const handleLogout = () => {
    api.logout();
    router.push('/login');
  };

  const getUserInitials = () => {
    if (!user?.fullName) return 'AT';
    return user.fullName.split(' ').map((n: string) => n[0]).join('').toUpperCase();
  };

  const getUserName = () => user?.fullName || 'Alemayehu Tadesse';
  const getUserEmail = () => user?.email || 'admin@pharmacare.et';
  const getUserRole = () => {
    const roleKey = user?.role;
    return roleKey ? t(`roles.${roleKey}`) : t('roles.admin');
  };

  return (
    <header 
      className="h-16 bg-[#E2EFF5]/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-[#C6D9E3] dark:border-slate-700 flex items-center px-3 sm:px-6 lg:px-8 gap-2 sm:gap-4 sticky top-0 z-20"
    >
      {/* Mobile menu toggle */}
      <button
        className="lg:hidden p-1.5 rounded-lg hover:bg-white/60 dark:hover:bg-slate-800 transition-colors flex-shrink-0"
        onClick={onMobileMenuToggle}
        aria-label={t('topbar.toggleMenu')}
      >
        {mobileMenuOpen ? <X size={20} className="text-[#1B4353] dark:text-slate-200" /> : <Menu size={20} className="text-[#1B4353] dark:text-slate-200" />}
      </button>

      {/* Welcome Title */}
      <div className="min-w-0 flex-1 sm:flex-initial">
        <h2 className="text-sm sm:text-xl font-semibold text-[#1B4353] dark:text-slate-100 truncate">
          Welcome {getUserName()} !
        </h2>
      </div>

      {/* Pill Search */}
      <div className="flex-1 max-w-xs ml-auto hidden sm:block">
        <div className="relative">
          <input
            type="text"
            placeholder={t('topbar.searchPlaceholder')}
            className="w-full pl-4 pr-10 py-1.5 text-sm bg-white dark:bg-slate-800 border border-[#BFD5E0] dark:border-slate-600 rounded-full focus:outline-none focus:ring-2 focus:ring-[#1B4353]/20 dark:focus:ring-sky-500/30 focus:border-[#1B4353] dark:focus:border-sky-500 transition-all text-[#1B4353] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
          />
          <Search
            size={15}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#1B4353]/70 dark:text-slate-400 pointer-events-none"
          />
        </div>
      </div>

      <div className="flex items-center gap-2 sm:ml-2">
        <LanguageSwitcher variant="light" />

        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-full bg-white/70 dark:bg-slate-800 hover:bg-white dark:hover:bg-slate-700 border border-[#C6D9E3] dark:border-slate-600 transition-colors"
          aria-label={themeMounted && theme === 'dark' ? t('topbar.switchToLightMode') : t('topbar.switchToDarkMode')}
          title={themeMounted && theme === 'dark' ? t('topbar.switchToLightMode') : t('topbar.switchToDarkMode')}
        >
          {themeMounted && theme === 'dark' ? (
            <Sun size={18} className="text-amber-400" />
          ) : (
            <Moon size={18} className="text-[#1B4353] dark:text-slate-200" />
          )}
        </button>

        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => setNotifOpen(!notifOpen)}
            className="relative p-2 rounded-full bg-white/70 dark:bg-slate-800 hover:bg-white dark:hover:bg-slate-700 border border-[#C6D9E3] dark:border-slate-600 transition-colors"
            aria-label={t('topbar.notifications')}
          >
            <Bell size={18} className="text-[#1B4353] dark:text-slate-200" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setNotifOpen(false)}
              />
              <div className="fixed sm:absolute right-3 sm:right-0 top-16 sm:top-full mt-1 sm:mt-2 w-[calc(100vw-1.5rem)] sm:w-96 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-modal animate-fade-in z-50">
                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-700">
                  <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">{t('topbar.notifications')}</h3>
                  <div className="flex items-center gap-2">
                    {unreadCount > 0 && (
                      <>
                        <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-medium">
                          {t('topbar.newCount', { count: unreadCount })}
                        </span>
                        <button
                          onClick={markAllAsRead}
                          className="text-xs text-teal-600 dark:text-teal-400 hover:text-teal-700 dark:hover:text-teal-300 font-medium"
                        >
                          {t('topbar.markAllRead')}
                        </button>
                      </>
                    )}
                    <button
                      onClick={fetchNotifications}
                      className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded transition-colors"
                      title={t('topbar.refreshNotifications')}
                    >
                      <svg className="w-4 h-4 text-slate-600 dark:text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                    </button>
                  </div>
                </div>
                
                {loading ? (
                  <div className="px-4 py-8 text-center text-slate-500 dark:text-slate-400 text-sm">
                    {t('topbar.loadingNotifications')}
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="px-4 py-8 text-center text-slate-500 dark:text-slate-400 text-sm">
                    {t('topbar.noNotifications')}
                  </div>
                ) : (
                  <ul className="divide-y divide-slate-50 dark:divide-slate-700 max-h-96 overflow-y-auto scrollbar-thin">
                    {notifications.map((n) => (
                      <li
                        key={n._id}
                        onClick={() => handleNotificationClick(n)}
                        className={`px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-700/50 cursor-pointer transition-colors ${
                          !n.read ? 'bg-teal-50/40 dark:bg-teal-900/20' : ''
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div className="mt-0.5">
                            {getNotificationIcon(n.type, n.priority)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2 mb-1">
                              <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">{n.title}</p>
                              {n.priority === 'urgent' && (
                                <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${getPriorityColor(n.priority)}`}>
                                  {t('topbar.urgent')}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-1">{n.message}</p>
                            <div className="flex items-center justify-between">
                              <p className="text-xs text-slate-400 dark:text-slate-500">{getTimeAgo(n.createdAt)}</p>
                              <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase">{n.category}</span>
                            </div>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                
                <div className="px-4 py-2.5 border-t border-slate-100 dark:border-slate-700 text-center">
                  <button 
                    onClick={() => {
                      router.push('/notifications');
                      setNotifOpen(false);
                    }}
                    className="text-xs text-teal-600 dark:text-teal-400 font-medium hover:text-teal-700 dark:hover:text-teal-300 transition-colors"
                  >
                    {t('topbar.viewAllNotifications')}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* User avatar */}
        <div className="relative">
          <button
            onClick={() => setProfileOpen(!profileOpen)}
            className="flex items-center gap-2 px-2 py-1 rounded-full bg-white/70 dark:bg-slate-800 hover:bg-white dark:hover:bg-slate-700 border border-[#C6D9E3] dark:border-slate-600 transition-colors"
          >
            <div className="w-7 h-7 rounded-full bg-[#1B4353] flex items-center justify-center">
              <span className="text-xs font-semibold text-white">
                {getUserInitials()}
              </span>
            </div>
            <ChevronDown size={14} className="text-[#1B4353] dark:text-slate-300" />
          </button>

          {/* Profile dropdown */}
          {profileOpen && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setProfileOpen(false)}
              />
              <div className="absolute right-0 top-full mt-2 w-56 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-modal z-20 animate-fade-in overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-700">
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {getUserName()}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {getUserEmail()}
                  </p>
                  <p className="text-xs text-teal-600 dark:text-teal-400 font-medium mt-1 capitalize">
                    {getUserRole()}
                  </p>
                </div>
                <div className="p-2">
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                  >
                    <LogOut size={15} />
                    <span>{t('topbar.signOut')}</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
});

export default Topbar;
// Updated: 2026-04-29 - Real-time notifications with backend integration
