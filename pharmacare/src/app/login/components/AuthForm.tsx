'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import {
  Eye,
  EyeOff,
  KeyRound,
  RotateCcw,
  Loader2,
  ShieldCheck,
  Pill,
  Package,
  CreditCard,
  ChevronDown,
  Copy,
  Check,
  AlertCircle,
  X,
} from 'lucide-react';
import { useTranslation } from '@/i18n';
import LanguageSwitcher from '@/components/LanguageSwitcher';

type LoginFormData = {
  email: string;
  password: string;
};

const demoCredentials = [
  { roleKey: 'roles.admin', email: 'admin@pharmacare.et', password: 'Pharma@2026', icon: ShieldCheck },
  { roleKey: 'roles.pharmacist', email: 'tigist.haile@pharmacare.et', password: 'Staff@2026', icon: Pill },
  { roleKey: 'roles.inventory_manager', email: 'dawit.tesfaye@pharmacare.et', password: 'Invent@2026', icon: Package },
  { roleKey: 'roles.cashier', email: 'meron.bekele@pharmacare.et', password: 'Cashier@2026', icon: CreditCard },
];

function CaduceusIllustration() {
  return (
    <svg
      viewBox="0 0 180 180"
      className="w-24 h-24 sm:w-36 sm:h-36 md:w-44 md:h-44 mx-auto drop-shadow-sm"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Staff */}
      <rect x="86" y="28" width="8" height="128" rx="4" fill="#93C5FD" />
      <circle cx="90" cy="24" r="10" fill="#BFDBFE" />
      {/* Wings */}
      <path
        d="M86 44C64 36 42 36 26 44C32 54 44 60 56 60C44 64 36 66 32 72C48 74 68 68 86 58V44Z"
        fill="#60A5FA"
      />
      <path
        d="M94 44C116 36 138 36 154 44C148 54 136 60 124 60C136 64 144 66 148 72C132 74 112 68 94 58V44Z"
        fill="#60A5FA"
      />
      {/* Left-to-right green snake */}
      <path
        d="M60 66C52 80 70 92 90 96C110 100 120 112 104 124C92 132 76 136 84 146"
        stroke="#86EFAC"
        strokeWidth="9"
        strokeLinecap="round"
      />
      {/* Right-to-left light-blue snake */}
      <path
        d="M120 66C128 80 110 92 90 96C70 100 60 112 76 124C88 132 104 136 96 146"
        stroke="#BFDBFE"
        strokeWidth="9"
        strokeLinecap="round"
      />
    </svg>
  );
}

function MedicineBottleIllustration() {
  return (
    <svg
      viewBox="0 0 110 110"
      className="w-20 h-20 mx-auto"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Capsule behind bottle */}
      <rect x="64" y="28" width="26" height="62" rx="13" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
      <path d="M77 28C84.1797 28 90 33.8203 90 41V77C90 84.1797 84.1797 90 77 90V28Z" fill="#EF4444" />
      {/* Bottle cap */}
      <rect x="28" y="14" width="38" height="14" rx="3" fill="#94A3B8" />
      <path d="M35 17V25M42 17V25M49 17V25M56 17V25" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
      {/* Bottle neck */}
      <rect x="33" y="28" width="28" height="6" fill="#CBD5E1" />
      {/* Bottle body */}
      <rect x="24" y="34" width="46" height="58" rx="6" fill="#E0F2FE" />
      {/* Red label */}
      <rect x="24" y="46" width="46" height="28" fill="#EF4444" />
      {/* White medical cross */}
      <rect x="44" y="52" width="6" height="16" rx="1" fill="#FFFFFF" />
      <rect x="39" y="57" width="16" height="6" rx="1" fill="#FFFFFF" />
    </svg>
  );
}

function CopyButton({ text, title }: { text: string; title: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 transition-colors cursor-pointer"
      title={title}
    >
      {copied ? <Check size={11} className="text-emerald-600" /> : <Copy size={11} />}
    </button>
  );
}

export default function AuthForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [demoOpen, setDemoOpen] = useState(true);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState<'email' | 'reset'>('email');
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [devResetCode, setDevResetCode] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState<string | null>(null);
  const router = useRouter();
  const { t } = useTranslation();

  const showDemoAccounts = process.env.NODE_ENV !== 'production';

  const loginForm = useForm<LoginFormData>({
    defaultValues: { email: '', password: '' },
  });

  const handleLoginSubmit = async (data: LoginFormData) => {
    setIsLoading(true);
    setAuthError(null);
    try {
      const { api } = await import('@/lib/api');
      await api.login(data.email, data.password);
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      toast.success(t('auth.welcomeToast', { name: user.fullName || '' }));
      router.push('/dashboard');
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : t('auth.invalidCredentials');
      setAuthError(message);
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  const openForgotModal = () => {
    setForgotEmail(loginForm.getValues('email') || '');
    setForgotStep('email');
    setResetCode('');
    setDevResetCode(null);
    setNewPassword('');
    setConfirmPassword('');
    setForgotError(null);
    setForgotOpen(true);
  };

  const handleRequestResetCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail.trim()) {
      setForgotError('Please enter your email address');
      return;
    }
    setForgotLoading(true);
    setForgotError(null);
    try {
      const { api } = await import('@/lib/api');
      const res = await api.forgotPassword(forgotEmail.trim());
      if (res?.devResetCode) {
        setDevResetCode(res.devResetCode);
        setResetCode(res.devResetCode);
      }
      setForgotStep('reset');
      toast.success(res?.message || 'Reset code generated');
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to request reset code';
      setForgotError(msg);
    } finally {
      setForgotLoading(false);
    }
  };

  const handleConfirmPasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (resetCode.trim().length !== 6) {
      setForgotError('Please enter the 6-digit reset code');
      return;
    }
    if (newPassword.length < 6) {
      setForgotError('Password must be at least 6 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      setForgotError('Passwords do not match');
      return;
    }
    setForgotLoading(true);
    setForgotError(null);
    try {
      const { api } = await import('@/lib/api');
      const res = await api.resetPassword(forgotEmail.trim(), resetCode.trim(), newPassword);
      toast.success(res?.message || 'Password reset successfully!');
      loginForm.setValue('email', forgotEmail.trim());
      setForgotOpen(false);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to reset password';
      setForgotError(msg);
    } finally {
      setForgotLoading(false);
    }
  };

  const handleReset = () => {
    loginForm.reset({ email: '', password: '' });
    setAuthError(null);
  };

  const fillCredentials = (cred: (typeof demoCredentials)[0]) => {
    loginForm.setValue('email', cred.email, { shouldValidate: true });
    loginForm.setValue('password', cred.password, { shouldValidate: true });
    setAuthError(null);
    toast.info(t('auth.demoFilledToast', { role: t(cred.roleKey) }));
  };

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#F2F2F2]">
      {/* Left Dark Charcoal Branding Panel */}
      <div className="w-full md:w-[34%] lg:w-[32%] bg-[#3D3D3D] text-white flex flex-col items-center justify-center px-6 py-7 sm:px-8 sm:py-10 md:py-12 select-none">
        <CaduceusIllustration />
        <h1 className="mt-4 sm:mt-6 text-center text-2xl sm:text-3xl lg:text-4xl font-normal italic tracking-wide leading-snug text-white">
          {t('auth.brandTitleLine1')}
          <br />
          {t('auth.brandTitleLine2')}
          <br />
          {t('auth.brandTitleLine3')}
        </h1>
      </div>

      {/* Right Light Form Panel */}
      <div className="flex-1 flex items-center justify-center px-4 pt-14 pb-8 sm:px-12 sm:py-10 bg-[#F2F2F2] relative">
        <div className="absolute top-4 right-4 sm:top-6 sm:right-6">
          <LanguageSwitcher variant="light" />
        </div>
        <div className="w-full max-w-xl flex items-stretch gap-8 sm:gap-12">
          {/* Vertical Blue Accent Line */}
          <div className="hidden sm:block w-[2px] bg-[#0066CC] rounded-full self-stretch my-2" />

          {/* Sign In Form Container */}
          <div className="flex-1 max-w-sm mx-auto">
            {/* Medicine Bottle + Sign In Header */}
            <div className="text-center mb-6">
              <MedicineBottleIllustration />
              <h2 className="mt-2 text-lg font-bold text-slate-900">{t('auth.signInTitle')}</h2>
            </div>

            {authError && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
              >
                <AlertCircle size={15} className="mt-0.5 flex-shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={loginForm.handleSubmit(handleLoginSubmit)} className="space-y-4">
              {/* User Name (Email) */}
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-sm italic text-slate-800 mb-1"
                >
                  {t('auth.userNameLabel')}
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder={t('auth.emailPlaceholder')}
                  className={`w-full h-9 px-3 rounded border bg-white text-sm text-slate-800 placeholder:text-slate-400 outline-none transition-colors ${
                    loginForm.formState.errors.email
                      ? 'border-red-400 focus:border-red-500'
                      : 'border-slate-300 focus:border-[#0066CC]'
                  }`}
                  {...loginForm.register('email', {
                    required: t('auth.emailRequired'),
                    pattern: {
                      value: emailPattern,
                      message: t('auth.emailInvalid'),
                    },
                  })}
                />
                {loginForm.formState.errors.email && (
                  <p className="text-xs text-red-600 mt-1">
                    {loginForm.formState.errors.email.message}
                  </p>
                )}
              </div>

              {/* Password */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="login-password"
                    className="block text-sm italic text-slate-800"
                  >
                    {t('auth.passwordLabel')}
                  </label>
                  <button
                    type="button"
                    onClick={openForgotModal}
                    className="text-xs font-medium text-[#0066CC] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder={t('auth.passwordPlaceholder')}
                    className={`w-full h-9 pl-3 pr-9 rounded border bg-white text-sm text-slate-800 placeholder:text-slate-400 outline-none transition-colors ${
                      loginForm.formState.errors.password
                        ? 'border-red-400 focus:border-red-500'
                        : 'border-slate-300 focus:border-[#0066CC]'
                    }`}
                    {...loginForm.register('password', {
                      required: t('auth.passwordRequired'),
                      minLength: { value: 6, message: t('auth.passwordMinLength') },
                    })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                {loginForm.formState.errors.password && (
                  <p className="text-xs text-red-600 mt-1">
                    {loginForm.formState.errors.password.message}
                  </p>
                )}
              </div>

              {/* Sign In & Reset Pill Buttons */}
              <div className="pt-2 flex items-center justify-center gap-4">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="flex-1 h-9 px-4 rounded-full bg-[#0066CC] hover:bg-[#0055AD] active:bg-[#00448A] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shadow-sm border border-[#004C99] transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>{t('auth.signingIn')}</span>
                    </>
                  ) : (
                    <>
                      <KeyRound size={14} />
                      <span>{t('auth.signInButton')}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleReset}
                  disabled={isLoading}
                  className="flex-1 h-9 px-4 rounded-full bg-[#0066CC] hover:bg-[#0055AD] active:bg-[#00448A] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shadow-sm border border-[#004C99] transition-colors disabled:opacity-60 cursor-pointer"
                >
                  <RotateCcw size={14} />
                  <span>{t('auth.resetButton')}</span>
                </button>
              </div>
            </form>

            {/* Collapsible Demo Accounts (non-production only) */}
            {showDemoAccounts && (
              <div className="mt-6 border border-slate-300 rounded-lg overflow-hidden bg-white">
                <button
                  type="button"
                  onClick={() => setDemoOpen((prev) => !prev)}
                  aria-expanded={demoOpen}
                  className="w-full px-3 py-2 flex items-center justify-between text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck size={14} className="text-[#0066CC]" />
                    {t('auth.demoAccountsTitle')}
                  </span>
                  <ChevronDown
                    size={14}
                    className={`text-slate-400 transition-transform ${demoOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                {demoOpen && (
                  <div className="p-2 grid grid-cols-1 gap-1.5 border-t border-slate-200 bg-slate-50/70">
                    {demoCredentials.map((cred) => {
                      const RoleIcon = cred.icon;
                      return (
                        <div
                          key={cred.email}
                          className="p-2 rounded border border-slate-200 bg-white flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-800 inline-flex items-center gap-1">
                              <RoleIcon size={12} className="text-[#0066CC]" />
                              {t(cred.roleKey)}
                            </p>
                            <div className="flex items-center gap-1 text-[11px] text-slate-500 font-mono">
                              <span className="truncate">{cred.email}</span>
                              <CopyButton text={cred.email} title={t('auth.copyTooltip')} />
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => fillCredentials(cred)}
                            className="px-2.5 py-1 rounded-full bg-[#0066CC] hover:bg-[#0055AD] text-white text-[11px] font-semibold flex-shrink-0 cursor-pointer"
                          >
                            {t('auth.demoUseButton')}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Forgot / Reset Password Modal */}
      {forgotOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {forgotStep === 'email' ? 'Forgot Password' : 'Reset Password'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {forgotStep === 'email'
                    ? 'Enter your registered email to receive a 6-digit reset code'
                    : `Enter the 6-digit code and a new password for ${forgotEmail}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setForgotOpen(false)}
                className="p-1.5 hover:bg-slate-100 rounded-lg"
              >
                <X size={18} className="text-slate-500" />
              </button>
            </div>

            {forgotStep === 'email' ? (
              <form onSubmit={handleRequestResetCode} className="p-5 space-y-4">
                {forgotError && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                    <AlertCircle size={14} className="flex-shrink-0" />
                    <span>{forgotError}</span>
                  </div>
                )}
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="user@pharmacare.et"
                    className="w-full h-9 px-3 rounded border border-slate-300 text-sm focus:outline-none focus:border-[#0066CC]"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setForgotOpen(false)}
                    className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className="px-4 py-2 text-xs font-semibold bg-[#0066CC] hover:bg-[#0055AD] text-white rounded-lg disabled:opacity-60 inline-flex items-center gap-1.5"
                  >
                    {forgotLoading && <Loader2 size={13} className="animate-spin" />}
                    Send Reset Code
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleConfirmPasswordReset} className="p-5 space-y-3.5">
                {forgotError && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                    <AlertCircle size={14} className="flex-shrink-0" />
                    <span>{forgotError}</span>
                  </div>
                )}
                {devResetCode && (
                  <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-800">
                    Dev reset code: <span className="font-mono font-bold">{devResetCode}</span> (expires in 15 min)
                  </div>
                )}
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    6-Digit Reset Code
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value)}
                    placeholder="123456"
                    className="w-full h-9 px-3 rounded border border-slate-300 text-sm font-mono tracking-widest focus:outline-none focus:border-[#0066CC]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    New Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full h-9 px-3 rounded border border-slate-300 text-sm focus:outline-none focus:border-[#0066CC]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="w-full h-9 px-3 rounded border border-slate-300 text-sm focus:outline-none focus:border-[#0066CC]"
                  />
                </div>
                <div className="flex justify-between items-center pt-2">
                  <button
                    type="button"
                    onClick={() => setForgotStep('email')}
                    className="text-xs text-slate-500 hover:text-slate-700"
                  >
                    ← Back
                  </button>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setForgotOpen(false)}
                      className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={forgotLoading}
                      className="px-4 py-2 text-xs font-semibold bg-[#0066CC] hover:bg-[#0055AD] text-white rounded-lg disabled:opacity-60 inline-flex items-center gap-1.5"
                    >
                      {forgotLoading && <Loader2 size={13} className="animate-spin" />}
                      Reset Password
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
