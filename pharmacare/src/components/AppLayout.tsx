'use client';

import React from 'react';

/**
 * AppLayout is now a lightweight pass-through because PersistentShell
 * in RootLayout keeps Sidebar and Topbar mounted across route changes.
 */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
