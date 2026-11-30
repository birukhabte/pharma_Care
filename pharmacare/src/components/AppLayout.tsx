'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import { canRead, getUserRole, Resource } from '@/lib/permissions';
import { useTranslation } from '@/i18n';

const ROUTE_GUARDS: Array<{ prefix: string; resource: Resource; roles?: string[] }> = [
  { prefix: '/sales', resource: 'sales', roles: ['admin', 'pharmacist', 'cashier'] },
  { prefix: '/inventory', resource: 'inventory', roles: ['admin', 'inventory_manager'] },
  { prefix: '/suppliers', resource: 'suppliers', roles: ['admin', 'inventory_manager'] },
  { prefix: '/prescriptions', resource: 'prescriptions', roles: ['admin', 'pharmacist'] },
  { prefix: '/reports', resource: 'reports' },
  { prefix: '/users', resource: 'users', roles: ['admin'] },
  { prefix: '/settings', resource: 'settings', roles: ['admin'] },
  { prefix: '/medicine-management', resource: 'medicines' },
  { prefix: '/customers', resource: 'customers' },
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useTranslation();

  useEffect(() => {
    const role = getUserRole();
    if (!role) {
      setAuthorized(false);
      router.replace('/sign-up-login-screen');
      return;
    }

    const guard = ROUTE_GUARDS.find((g) => pathname.startsWith(g.prefix));
    if (guard) {
      const allowedByResource = canRead(role, guard.resource);
      const allowedByRole = !guard.roles || guard.roles.includes(role);
      if (!allowedByResource || !allowedByRole) {
        setAuthorized(false);
        router.replace('/dashboard');
        return;
      }
    }

    setAuthorized(true);
  }, [pathname, router]);

  const handleToggleCollapse = useCallback(() => {
    setCollapsed(prev => !prev);
  }, []);

  const handleToggleMobile = useCallback(() => {
    setMobileOpen(prev => !prev);
  }, []);

  if (!authorized) {
    return (
      <div className="min-h-screen bg-[#f5f7f9] flex items-center justify-center text-slate-500 text-sm">
        {t('common.checkingAccess')}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f7f9] flex">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-20 lg:hidden"
          onClick={handleToggleMobile}
        />
      )}

      {/* Sidebar */}
      <div
        className={`
          fixed lg:static inset-y-0 left-0 z-30
          transform transition-transform duration-300
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        <Sidebar collapsed={collapsed} onToggle={handleToggleCollapse} />
      </div>

      {/* Main content */}
      <div
        className={`
          flex-1 flex flex-col min-w-0 transition-all duration-300
          ${collapsed ? 'lg:ml-16' : 'lg:ml-60'}
        `}
      >
        <Topbar
          onMobileMenuToggle={handleToggleMobile}
          mobileMenuOpen={mobileOpen}
        />
        <main className="flex-1 overflow-auto bg-[#f5f7f9]">
          <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}