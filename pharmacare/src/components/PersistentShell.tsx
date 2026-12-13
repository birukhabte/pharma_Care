'use client';

import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import { canRead, getUserRole, getUserAccountType, getWholesalerStatus, Resource } from '@/lib/permissions';

const ROUTE_GUARDS: Array<{ prefix: string; resource: Resource; roles?: string[] }> = [
  { prefix: '/sales', resource: 'sales', roles: ['admin', 'pharmacist', 'cashier'] },
  { prefix: '/inventory', resource: 'inventory', roles: ['admin', 'inventory_manager'] },
  { prefix: '/suppliers', resource: 'suppliers', roles: ['admin', 'inventory_manager'] },
  { prefix: '/prescriptions', resource: 'prescriptions', roles: ['admin', 'pharmacist'] },
  { prefix: '/reports', resource: 'reports' },
  { prefix: '/users', resource: 'users', roles: ['admin'] },
  { prefix: '/storefront', resource: 'settings', roles: ['admin'] },
  { prefix: '/settings', resource: 'settings', roles: ['admin'] },
  { prefix: '/medicine-management', resource: 'medicines' },
  { prefix: '/customers', resource: 'customers' },
  { prefix: '/marketplace', resource: 'marketplace' },
  { prefix: '/admin/wholesalers', resource: 'admin_wholesalers', roles: ['admin'] },
  { prefix: '/wholesaler/dashboard', resource: 'wholesaler_dashboard' },
  { prefix: '/wholesaler/profile', resource: 'wholesaler_profile' },
  { prefix: '/wholesaler/catalog', resource: 'wholesaler_catalog' },
  { prefix: '/wholesaler/inventory', resource: 'wholesaler_inventory' },
  { prefix: '/wholesaler/customers', resource: 'wholesaler_customers' },
  { prefix: '/wholesaler/orders', resource: 'wholesaler_orders' },
  { prefix: '/wholesaler/purchasing', resource: 'wholesaler_purchases' },
  { prefix: '/wholesaler/deliveries', resource: 'wholesaler_deliveries' },
  { prefix: '/wholesaler/finance', resource: 'wholesaler_finance' },
  { prefix: '/wholesaler/returns', resource: 'wholesaler_returns' },
  { prefix: '/wholesaler/reports', resource: 'wholesaler_reports' },
  { prefix: '/wholesaler/staff', resource: 'wholesaler_staff' },
];

const PUBLIC_PATHS = ['/', '/login', '/sign-up-login-screen', '/wholesaler/register'];

export default function PersistentShell({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  const isPublicRoute = PUBLIC_PATHS.some((p) =>
    p === '/' ? pathname === '/' : pathname.startsWith(p)
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Close mobile drawer on Escape key and lock background scroll while open
  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileOpen]);

  const role = mounted ? getUserRole() : null;
  const accountType = mounted ? getUserAccountType() : 'PHARMACY';
  const wholesalerStatus = mounted ? getWholesalerStatus() : null;

  const isAllowed = useMemo(() => {
    if (isPublicRoute || !mounted) return true;
    if (!role) return false;
    const guard = ROUTE_GUARDS.find((g) => pathname.startsWith(g.prefix));
    if (!guard) return true;
    const allowedByResource = canRead(role, guard.resource);
    const allowedByRole = !guard.roles || guard.roles.includes(role);
    return allowedByResource && allowedByRole;
  }, [isPublicRoute, mounted, role, pathname]);

  useEffect(() => {
    if (!mounted || isPublicRoute) return;
    if (!role) {
      router.replace('/login');
      return;
    }
    if (accountType === 'WHOLESALER' && wholesalerStatus && wholesalerStatus !== 'APPROVED' && pathname.startsWith('/wholesaler/') && !pathname.startsWith('/wholesaler/profile')) {
      router.replace('/wholesaler/profile');
      return;
    }
    if (!isAllowed) {
      router.replace(accountType === 'WHOLESALER' ? (wholesalerStatus === 'APPROVED' ? '/wholesaler/dashboard' : '/wholesaler/profile') : '/dashboard');
    }
  }, [mounted, isPublicRoute, role, accountType, wholesalerStatus, pathname, isAllowed, router]);

  const handleToggleCollapse = useCallback(() => {
    setCollapsed((prev) => !prev);
  }, []);

  const handleToggleMobile = useCallback(() => {
    setMobileOpen((prev) => !prev);
  }, []);

  if (isPublicRoute) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-[#E2EFF5] dark:bg-slate-900 flex overflow-x-clip">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-20 lg:hidden"
          onClick={handleToggleMobile}
        />
      )}

      {/* Persistent Sidebar (never unmounts between app routes) */}
      <div
        className={`
          fixed inset-y-0 left-0 z-30
          transform transition-transform duration-300
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        <Sidebar
          collapsed={collapsed}
          mobileOpen={mobileOpen}
          onToggle={handleToggleCollapse}
          onCloseMobile={() => setMobileOpen(false)}
        />
      </div>

      {/* Main content */}
      <div
        className={`
          flex-1 flex flex-col min-w-0 transition-all duration-300
          ${collapsed ? 'lg:ml-16' : 'lg:ml-64'}
        `}
      >
        <Topbar
          onMobileMenuToggle={handleToggleMobile}
          mobileMenuOpen={mobileOpen}
        />
        <main className="flex-1 overflow-auto bg-[#E2EFF5] dark:bg-slate-900">
          <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
            {!mounted || !isAllowed ? null : children}
          </div>
        </main>
      </div>
    </div>
  );
}

