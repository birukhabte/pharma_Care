'use client';

import React, { useState, useEffect, memo } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import AppLogo from '@/components/ui/AppLogo';
import { getUserRole, getUserAccountType, canRead } from '@/lib/permissions';
import { api } from '@/lib/api';
import { useTranslation } from '@/i18n';
import {
  LayoutDashboard,
  Pill,
  ShoppingCart,
  BarChart3,
  Package,
  Users,
  Settings,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Truck,
  ClipboardList,
  UserCog,
  Bell,
  Store,
  Building2,
  Warehouse,
  Wallet,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  X
} from 'lucide-react';

interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: React.ReactNode;
  badge?: number;
  group: string;
  resource: string; // For permission checking
  requiredRoles?: string[]; // Optional: specific roles that can see this
  accountTypes?: Array<'PHARMACY' | 'WHOLESALER' | 'PLATFORM_ADMIN'>;
}

const navItems: NavItem[] = [
  {
    id: 'nav-dashboard',
    label: 'nav.dashboard',
    href: '/dashboard',
    icon: <LayoutDashboard size={22} strokeWidth={2.5} />,
    group: 'main',
    resource: 'dashboard',
  },
  {
    id: 'nav-sales',
    label: 'nav.sales',
    href: '/sales',
    icon: <ShoppingCart size={22} strokeWidth={2.5} />,
    group: 'main',
    resource: 'sales',
    requiredRoles: ['admin', 'pharmacist', 'cashier'],
  },
  {
    id: 'nav-inventory',
    label: 'nav.inventory',
    href: '/inventory',
    icon: <Package size={22} strokeWidth={2.5} />,
    group: 'main',
    resource: 'inventory',
    requiredRoles: ['admin', 'inventory_manager'],
  },
  {
    id: 'nav-suppliers',
    label: 'nav.suppliers',
    href: '/suppliers',
    icon: <Truck size={22} strokeWidth={2.5} />,
    group: 'main',
    resource: 'suppliers',
    requiredRoles: ['admin', 'inventory_manager'],
  },
  {
    id: 'nav-prescriptions',
    label: 'nav.prescriptions',
    href: '/prescriptions',
    icon: <ClipboardList size={22} strokeWidth={2.5} />,
    group: 'main',
    resource: 'prescriptions',
    requiredRoles: ['admin', 'pharmacist'],
  },
  {
    id: 'nav-customers',
    label: 'Customers',
    href: '/customers',
    icon: <Users size={22} strokeWidth={2.5} />,
    group: 'main',
    resource: 'customers',
  },
  {
    id: 'nav-notifications',
    label: 'nav.notifications',
    href: '/notifications',
    icon: <Bell size={22} strokeWidth={2.5} />,
    group: 'main',
    resource: 'notifications',
  },
  {
    id: 'nav-reports',
    label: 'nav.reports',
    href: '/reports',
    icon: <BarChart3 size={22} strokeWidth={2.5} />,
    group: 'analytics',
    resource: 'reports',
  },
  {
    id: 'nav-users',
    label: 'nav.users',
    href: '/users',
    icon: <UserCog size={22} strokeWidth={2.5} />,
    group: 'system',
    resource: 'users',
    requiredRoles: ['admin'],
  },
  {
    id: 'nav-storefront',
    label: 'Public Storefront',
    href: '/storefront',
    icon: <Store size={22} strokeWidth={2.5} />,
    group: 'system',
    resource: 'settings',
    requiredRoles: ['admin'],
  },
  {
    id: 'nav-settings',
    label: 'nav.settings',
    href: '/settings',
    icon: <Settings size={22} strokeWidth={2.5} />,
    group: 'system',
    resource: 'settings',
    requiredRoles: ['admin'],
    accountTypes: ['PHARMACY', 'PLATFORM_ADMIN'],
  },
  // Pharmacy Marketplace
  {
    id: 'nav-marketplace',
    label: 'Wholesale Marketplace',
    href: '/marketplace',
    icon: <ShoppingBag size={22} strokeWidth={2.5} />,
    group: 'main',
    resource: 'marketplace',
    accountTypes: ['PHARMACY', 'PLATFORM_ADMIN'],
  },
  {
    id: 'nav-marketplace-orders',
    label: 'B2B Orders',
    href: '/marketplace/orders',
    icon: <ClipboardList size={22} strokeWidth={2.5} />,
    group: 'main',
    resource: 'marketplace',
    accountTypes: ['PHARMACY', 'PLATFORM_ADMIN'],
  },
  // Platform Admin Wholesaler Management
  {
    id: 'nav-admin-wholesalers',
    label: 'Wholesalers Admin',
    href: '/admin/wholesalers',
    icon: <ShieldCheck size={22} strokeWidth={2.5} />,
    group: 'system',
    resource: 'admin_wholesalers',
    requiredRoles: ['admin'],
    accountTypes: ['PHARMACY', 'PLATFORM_ADMIN'],
  },
  // Wholesaler Portal Navigation
  {
    id: 'nav-w-dashboard',
    label: 'Wholesaler Dashboard',
    href: '/wholesaler/dashboard',
    icon: <LayoutDashboard size={22} strokeWidth={2.5} />,
    group: 'main',
    resource: 'wholesaler_dashboard',
    accountTypes: ['WHOLESALER'],
  },
  {
    id: 'nav-w-catalog',
    label: 'Catalog & Pricing',
    href: '/wholesaler/catalog',
    icon: <Pill size={22} strokeWidth={2.5} />,
    group: 'main',
    resource: 'wholesaler_catalog',
    accountTypes: ['WHOLESALER'],
  },
  {
    id: 'nav-w-inventory',
    label: 'Warehouse Inventory',
    href: '/wholesaler/inventory',
    icon: <Warehouse size={22} strokeWidth={2.5} />,
    group: 'main',
    resource: 'wholesaler_inventory',
    accountTypes: ['WHOLESALER'],
  },
  {
    id: 'nav-w-customers',
    label: 'Pharmacy Customers',
    href: '/wholesaler/customers',
    icon: <Users size={22} strokeWidth={2.5} />,
    group: 'main',
    resource: 'wholesaler_customers',
    accountTypes: ['WHOLESALER'],
  },
  {
    id: 'nav-w-orders',
    label: 'Wholesale Orders',
    href: '/wholesaler/orders',
    icon: <ShoppingCart size={22} strokeWidth={2.5} />,
    group: 'main',
    resource: 'wholesaler_orders',
    accountTypes: ['WHOLESALER'],
  },
  {
    id: 'nav-w-purchasing',
    label: 'Purchasing & Suppliers',
    href: '/wholesaler/purchasing',
    icon: <Package size={22} strokeWidth={2.5} />,
    group: 'main',
    resource: 'wholesaler_purchases',
    accountTypes: ['WHOLESALER'],
  },
  {
    id: 'nav-w-deliveries',
    label: 'Deliveries',
    href: '/wholesaler/deliveries',
    icon: <Truck size={22} strokeWidth={2.5} />,
    group: 'main',
    resource: 'wholesaler_deliveries',
    accountTypes: ['WHOLESALER'],
  },
  {
    id: 'nav-w-finance',
    label: 'Finance & Payments',
    href: '/wholesaler/finance',
    icon: <Wallet size={22} strokeWidth={2.5} />,
    group: 'main',
    resource: 'wholesaler_finance',
    accountTypes: ['WHOLESALER'],
  },
  {
    id: 'nav-w-returns',
    label: 'Returns & Expiry',
    href: '/wholesaler/returns',
    icon: <RotateCcw size={22} strokeWidth={2.5} />,
    group: 'main',
    resource: 'wholesaler_returns',
    accountTypes: ['WHOLESALER'],
  },
  {
    id: 'nav-w-reports',
    label: 'Wholesale Reports',
    href: '/wholesaler/reports',
    icon: <BarChart3 size={22} strokeWidth={2.5} />,
    group: 'analytics',
    resource: 'wholesaler_reports',
    accountTypes: ['WHOLESALER'],
  },
  {
    id: 'nav-w-staff',
    label: 'Wholesaler Staff',
    href: '/wholesaler/staff',
    icon: <UserCog size={22} strokeWidth={2.5} />,
    group: 'system',
    resource: 'wholesaler_staff',
    accountTypes: ['WHOLESALER'],
  },
  {
    id: 'nav-w-profile',
    label: 'Business Profile',
    href: '/wholesaler/profile',
    icon: <Building2 size={22} strokeWidth={2.5} />,
    group: 'system',
    resource: 'wholesaler_profile',
    accountTypes: ['WHOLESALER'],
  },
];

interface SidebarProps {
  collapsed: boolean;
  mobileOpen?: boolean;
  onToggle: () => void;
  onCloseMobile?: () => void;
}

const Sidebar = memo(function Sidebar({ collapsed, mobileOpen = false, onToggle, onCloseMobile }: SidebarProps) {
  const isCollapsed = collapsed && !mobileOpen;
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useTranslation();
  const [userRole, setUserRole] = useState<string | null>(null);
  const [userName, setUserName] = useState('User');
  const [userEmail, setUserEmail] = useState('');
  const [userInitials, setUserInitials] = useState('U');
  const [mounted, setMounted] = useState(false);
  const [isDark, setIsDark] = useState(false);

  const [accountType, setAccountType] = useState<'PHARMACY' | 'WHOLESALER' | 'PLATFORM_ADMIN'>('PHARMACY');

  useEffect(() => {
    setMounted(true);
    
    const role = getUserRole();
    setUserRole(role);
    setAccountType(getUserAccountType());

    // Get user info from localStorage - only on client
    if (typeof window !== 'undefined') {
      const userStr = localStorage.getItem('user');
      if (userStr) {
        try {
          const user = JSON.parse(userStr);
          setUserName(user.fullName || 'User');
          setUserEmail(user.email || '');
          const initials = user.fullName
            ? user.fullName.split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase()
            : 'U';
          setUserInitials(initials);
        } catch (e) {
          // Ignore parse errors
        }
      }
      
      // Check theme
      const checkTheme = () => {
        setIsDark(document.documentElement.classList.contains('dark'));
      };
      
      checkTheme();
      
      // Watch for theme changes
      const observer = new MutationObserver(checkTheme);
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class']
      });
      
      return () => observer.disconnect();
    }
  }, []);

  const handleLogout = () => {
    api.logout();
    router.push('/login');
  };

  // Filter nav items based on user role & accountType
  const visibleNavItems = navItems.filter((item) => {
    if (item.accountTypes && !item.accountTypes.includes(accountType)) {
      return false;
    }
    if (!item.accountTypes && accountType === 'WHOLESALER' && item.resource !== 'notifications') {
      return false;
    }
    if (!canRead(userRole || '', item.resource as any)) {
      return false;
    }

    if (item.requiredRoles && userRole) {
      return item.requiredRoles.includes(userRole);
    }

    return true;
  });

  const groupedItems = {
    main: visibleNavItems.filter((i) => i.group === 'main'),
    analytics: visibleNavItems.filter((i) => i.group === 'analytics'),
    system: visibleNavItems.filter((i) => i.group === 'system'),
  };

  return (
    <aside
      className={`
        h-full bg-[#1B4353] text-white flex flex-col
        transition-all duration-300 ease-in-out
        ${isCollapsed ? 'w-16' : 'w-72 max-w-[85vw] lg:w-64'}
      `}
      style={{ boxSizing: 'border-box' }}
    >
      {/* Top Company Logo Header */}
      <div
        className={`relative flex flex-col items-center justify-center flex-shrink-0 border-b border-white/10 ${
          isCollapsed ? 'py-4 px-2' : 'pt-6 pb-5 px-4'
        }`}
      >
        {mobileOpen && onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden absolute top-3 right-3 p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X size={20} />
          </button>
        )}
        <Link href={accountType === 'WHOLESALER' ? '/wholesaler/dashboard' : '/dashboard'} onClick={onCloseMobile} className="flex flex-col items-center group">
          <div
            className={`rounded-2xl bg-[#3B3B3B] p-1 flex items-center justify-center shadow-sm ring-2 ring-white/20 transition-transform group-hover:scale-105 overflow-hidden ${
              isCollapsed ? 'w-10 h-10' : 'w-14 h-14'
            }`}
          >
            <AppLogo
              src="/assets/images/company-logo.png"
              size={isCollapsed ? 32 : 48}
              className="rounded-xl overflow-hidden"
            />
          </div>
          {!isCollapsed && (
            <div className="mt-2.5 text-center min-w-0 w-full">
              <p className="text-sm font-bold text-white tracking-tight truncate">PharmaCare</p>
              <p className="text-[11px] text-[#9FBAC6] truncate mt-0.5">
                Pharmacy Management
              </p>
            </div>
          )}
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto scrollbar-thin py-4 pl-0 pr-0">
        <ul className="space-y-1.5 mb-4">
          {groupedItems.main.map((item) => {
            const isActive = pathname === item.href;
            const label = t(item.label);
            return (
              <li key={item.id}>
                <Link href={item.href} onClick={onCloseMobile} title={isCollapsed ? label : undefined}>
                  <span
                    className={`flex items-center gap-3 text-sm min-h-[44px] transition-all duration-150 relative ${
                      isCollapsed
                        ? `justify-center mx-2 py-2.5 rounded-xl ${
                            isActive
                              ? 'bg-[#E2EFF5] text-[#1B4353] font-semibold'
                              : 'text-[#DCE7EC] hover:bg-white/10 hover:text-white'
                          }`
                        : isActive
                          ? 'ml-3 pl-4 pr-4 py-2.5 rounded-l-full bg-[#E2EFF5] text-[#1B4353] font-semibold'
                          : 'mx-3 px-3.5 py-2.5 rounded-xl text-[#DCE7EC] hover:bg-white/10 hover:text-white font-medium'
                    }`}
                  >
                    <span className={isActive ? 'text-[#1B4353]' : 'text-[#B5CDD8]'}>
                      {item.icon}
                    </span>
                    {!isCollapsed && <span className="flex-1 truncate">{label}</span>}
                    {!isCollapsed && item.badge !== undefined && (
                      <span
                        className={`ml-auto text-xs font-semibold px-1.5 py-0.5 rounded-full min-w-[20px] text-center ${
                          isActive
                            ? 'bg-[#1B4353] text-white'
                            : 'bg-white/15 text-white'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                    {isCollapsed && item.badge !== undefined && (
                      <span className="absolute top-1 right-1 w-2 h-2 bg-sky-300 rounded-full" />
                    )}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>

        {/* Analytics */}
        {!isCollapsed && groupedItems.analytics.length > 0 && (
          <p className="text-[10px] font-semibold text-[#88A8B6] uppercase tracking-wider px-5 mb-1.5">
            {t('nav.analytics')}
          </p>
        )}
        {isCollapsed && <div className="my-2 mx-2 border-t border-white/10" />}
        <ul className="space-y-1.5 mb-4">
          {groupedItems.analytics.map((item) => {
            const isActive = pathname === item.href;
            const label = t(item.label);
            return (
              <li key={item.id}>
                <Link href={item.href} onClick={onCloseMobile} title={isCollapsed ? label : undefined}>
                  <span
                    className={`flex items-center gap-3 text-sm min-h-[44px] transition-all duration-150 ${
                      isCollapsed
                        ? `justify-center mx-2 py-2.5 rounded-xl ${
                            isActive
                              ? 'bg-[#E2EFF5] text-[#1B4353] font-semibold'
                              : 'text-[#DCE7EC] hover:bg-white/10 hover:text-white'
                          }`
                        : isActive
                          ? 'ml-3 pl-4 pr-4 py-2.5 rounded-l-full bg-[#E2EFF5] text-[#1B4353] font-semibold'
                          : 'mx-3 px-3.5 py-2.5 rounded-xl text-[#DCE7EC] hover:bg-white/10 hover:text-white font-medium'
                    }`}
                  >
                    <span className={isActive ? 'text-[#1B4353]' : 'text-[#B5CDD8]'}>
                      {item.icon}
                    </span>
                    {!isCollapsed && <span className="flex-1 truncate">{label}</span>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>

        {/* System */}
        {!isCollapsed && groupedItems.system.length > 0 && (
          <p className="text-[10px] font-semibold text-[#88A8B6] uppercase tracking-wider px-5 mb-1.5">
            {t('nav.system')}
          </p>
        )}
        {isCollapsed && <div className="my-2 mx-2 border-t border-white/10" />}
        <ul className="space-y-1.5">
          {groupedItems.system.map((item) => {
            const isActive = pathname === item.href;
            const label = t(item.label);
            return (
              <li key={item.id}>
                <Link href={item.href} onClick={onCloseMobile} title={isCollapsed ? label : undefined}>
                  <span
                    className={`flex items-center gap-3 text-sm min-h-[44px] transition-all duration-150 ${
                      isCollapsed
                        ? `justify-center mx-2 py-2.5 rounded-xl ${
                            isActive
                              ? 'bg-[#E2EFF5] text-[#1B4353] font-semibold'
                              : 'text-[#DCE7EC] hover:bg-white/10 hover:text-white'
                          }`
                        : isActive
                          ? 'ml-3 pl-4 pr-4 py-2.5 rounded-l-full bg-[#E2EFF5] text-[#1B4353] font-semibold'
                          : 'mx-3 px-3.5 py-2.5 rounded-xl text-[#DCE7EC] hover:bg-white/10 hover:text-white font-medium'
                    }`}
                  >
                    <span className={isActive ? 'text-[#1B4353]' : 'text-[#B5CDD8]'}>
                      {item.icon}
                    </span>
                    {!isCollapsed && <span className="flex-1 truncate">{label}</span>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Bottom Logout */}
      {mounted && (
        <div className="p-3 border-t border-white/10 flex-shrink-0">
          <button
            type="button"
            onClick={handleLogout}
            title={t('topbar.signOut')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm text-[#DCE7EC] hover:text-white hover:bg-white/10 transition-colors ${
              isCollapsed ? 'justify-center px-2' : ''
            }`}
          >
            <LogOut size={17} className="text-[#B5CDD8] flex-shrink-0" />
            {!isCollapsed && <span className="font-medium">{t('topbar.signOut')}</span>}
          </button>
        </div>
      )}

      {/* Collapse Toggle (desktop only) */}
      <button
        onClick={onToggle}
        className="hidden lg:flex absolute -right-3 top-20 w-6 h-6 bg-[#E2EFF5] border border-[#BFD5E0] rounded-full items-center justify-center shadow-sm hover:bg-white transition-all duration-150 z-10"
        aria-label={isCollapsed ? t('topbar.expandSidebar') : t('topbar.collapseSidebar')}
      >
        {isCollapsed ? (
          <ChevronRight size={12} className="text-[#1B4353]" />
        ) : (
          <ChevronLeft size={12} className="text-[#1B4353]" />
        )}
      </button>
    </aside>
  );
});

export default Sidebar;