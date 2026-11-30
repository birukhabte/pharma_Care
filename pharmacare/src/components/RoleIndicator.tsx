'use client';

import { useEffect, useState } from 'react';
import { Shield, Crown, Package } from 'lucide-react';
import { getUserRole } from '@/lib/permissions';
import { useTranslation } from '@/i18n';

export default function RoleIndicator() {
  const [role, setRole] = useState<string | null>(null);
  const { t } = useTranslation();

  useEffect(() => {
    setRole(getUserRole());
  }, []);

  if (!role) return null;

  const icons = {
    admin: <Crown size={16} className="text-amber-600" />,
    pharmacist: <Shield size={16} className="text-blue-600" />,
    inventory_manager: <Package size={16} className="text-teal-600" />,
  };

  const colors = {
    admin: 'bg-amber-50 border-amber-200 text-amber-800',
    pharmacist: 'bg-blue-50 border-blue-200 text-blue-800',
    inventory_manager: 'bg-teal-50 border-teal-200 text-teal-800',
  };

  return (
    <div className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border ${colors[role as keyof typeof colors]}`}>
      {icons[role as keyof typeof icons]}
      <div>
        <p className="text-xs font-semibold">{t(`roles.${role}`)}</p>
        <p className="text-xs opacity-75">{t(`roles.descriptions.${role}`)}</p>
      </div>
    </div>
  );
}
