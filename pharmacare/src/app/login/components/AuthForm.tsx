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

type FloatingPill = {
  kind: 'capsule' | 'tablet';
  style: React.CSSProperties;
};

const FLOATING_ELEMENTS: FloatingPill[] = [
  {
    kind: 'capsule',
    style: {
      left: 96,
      top: 4,
      width: 64,
      height: 27,
      transform: 'rotate(-28deg)',
      opacity: 0.55,
      boxShadow: 'inset 0 -5px 0 rgba(0,0,0,0.15), 0 6px 14px rgba(0,0,0,0.18)',
    },
  },
  {
    kind: 'tablet',
    style: {
      left: 40,
      top: 86,
      width: 26,
      height: 26,
      transform: 'rotate(20deg)',
      opacity: 0.5,
      boxShadow: 'inset 0 -3px 0 rgba(0,0,0,0.10), 0 6px 14px rgba(0,0,0,0.18)',
    },
  },
  {
    kind: 'capsule',
    style: {
      left: 190,
      top: 96,
      width: 58,
      height: 24,
      transform: 'rotate(35deg)',
      opacity: 0.45,
      boxShadow: 'inset 0 -4px 0 rgba(0,0,0,0.15), 0 6px 14px rgba(0,0,0,0.18)',
    },
  },
  {
    kind: 'tablet',
    style: {
      left: 300,
      top: 36,
      width: 44,
      height: 44,
      transform: 'rotate(-15deg)',
      opacity: 0.4,
      boxShadow: 'inset 0 -3px 0 rgba(0,0,0,0.10), 0 6px 14px rgba(0,0,0,0.18)',
    },
  },
  {
    kind: 'capsule',
    style: {
      right: 40,
      bottom: 80,
      width: 90,
      height: 38,
      transform: 'rotate(-40deg)',
      opacity: 0.5,
      boxShadow: 'inset 0 -7px 0 rgba(0,0,0,0.15), 0 6px 14px rgba(0,0,0,0.18)',
    },
  },
  {
    kind: 'tablet',
    style: {
      right: 160,
      bottom: 150,
      width: 34,
      height: 34,
      transform: 'rotate(10deg)',
      opacity: 0.45,
      boxShadow: 'inset 0 -3px 0 rgba(0,0,0,0.10), 0 6px 14px rgba(0,0,0,0.18)',
    },
  },
  {
    kind: 'capsule',
    style: {
      left: '46%',
      bottom: 30,
      width: 54,
      height: 23,
      transform: 'rotate(18deg)',
      opacity: 0.45,
      boxShadow: 'inset 0 -4px 0 rgba(0,0,0,0.15), 0 6px 14px rgba(0,0,0,0.18)',
    },
  },
  {
    kind: 'tablet',
    style: {
      right: 300,
      bottom: 22,
      width: 30,
      height: 30,
      transform: 'rotate(0deg)',
      opacity: 0.45,
      boxShadow: 'inset 0 -3px 0 rgba(0,0,0,0.10), 0 6px 14px rgba(0,0,0,0.18)',
    },
  },
  {
    kind: 'capsule',
    style: {
      right: 70,
      top: 24,
      width: 70,
      height: 29,
      transform: 'rotate(22deg)',
      opacity: 0.4,
      boxShadow: 'inset 0 -5px 0 rgba(0,0,0,0.15), 0 6px 14px rgba(0,0,0,0.18)',
    },
  },
  {
    kind: 'tablet',
    style: {
      left: 24,
      bottom: 60,
      width: 36,
      height: 36,
      transform: 'rotate(-10deg)',
      opacity: 0.4,
      boxShadow: 'inset 0 -3px 0 rgba(0,0,0,0.10), 0 6px 14px rgba(0,0,0,0.18)',
    },
  },
  {
    kind: 'capsule',
    style: {
      left: 120,
      bottom: 150,
      width: 56,
      height: 24,
      transform: 'rotate(-60deg)',
      opacity: 0.35,
      boxShadow: 'inset 0 -4px 0 rgba(0,0,0,0.15), 0 6px 14px rgba(0,0,0,0.18)',
    },
  },
];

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
      className="inline-flex items-center gap-1 px-1 py-0.5 rounded text-[11px] text-white/70 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
      title={title}
    >
      {copied ? <Check size={11} className="text-[#f3d27c]" /> : <Copy size={11} />}
    </button>
  );
}

export default function AuthForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [demoOpen, setDemoOpen] = useState(false);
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
      if (user.accountType === 'WHOLESALER') {
        router.push(user.wholesalerStatus === 'APPROVED' ? '/wholesaler/dashboard' : '/wholesaler/profile');
      } else {
        router.push('/dashboard');
      }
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
    <div
      className="min-h-screen w-full bg-[#2f5848] flex items-center justify-center relative overflow-hidden p-4 sm:p-5"
      style={{ fontFamily: "'Source Sans 3', 'Inter', 'Noto Sans Ethiopic', 'Segoe UI', sans-serif" }}
    >
      {/* Page background blobs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute w-[900px] h-[560px] -right-[260px] -top-[300px] bg-[#3a6553] rounded-full"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute w-[1000px] h-[600px] -left-[380px] -bottom-[360px] bg-[#386250] rounded-full -rotate-12"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute w-[520px] h-[420px] -right-[200px] -bottom-[260px] bg-[#2a5141] rounded-full"
      />

      {/* Floating decorative capsules and tablets */}
      {FLOATING_ELEMENTS.map((item, idx) =>
        item.kind === 'capsule' ? (
          <div
            key={idx}
            aria-hidden="true"
            className="pointer-events-none absolute rounded-full"
            style={{
              ...item.style,
              background: 'linear-gradient(90deg,#b8323a 0%,#d24a4f 48%,#f3d27c 52%,#f7e2a6 100%)',
            }}
          />
        ) : (
          <div
            key={idx}
            aria-hidden="true"
            className="pointer-events-none absolute rounded-full"
            style={{
              ...item.style,
              background: 'radial-gradient(circle at 35% 30%,#ffffff,#dfe9e6)',
            }}
          >
            <div
              className="absolute left-[18%] right-[18%] top-1/2 h-[2px] -mt-[1px] rounded-[1px]"
              style={{ background: 'rgba(0,0,0,0.13)' }}
            />
          </div>
        )
      )}

      {/* Top-right Language Switcher */}
      <div className="absolute top-4 right-4 sm:top-5 sm:right-6 z-20">
        <LanguageSwitcher variant="topbar" />
      </div>

      {/* Main Card — exact 900x560 on desktop */}
      <div
        className="relative w-full max-w-[440px] min-[940px]:w-[900px] min-[940px]:max-w-[900px] min-[940px]:min-h-[560px] rounded-[28px] min-[940px]:rounded-[38px] overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.30)] z-10"
        style={{ background: 'linear-gradient(135deg, #3f6e59 0%, #30594a 100%)' }}
      >
        {/* Desktop SVG wavy white left panel + medical blob illustration */}
        <svg
          width="900"
          height="560"
          viewBox="0 0 900 560"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className="hidden min-[940px]:block absolute left-0 top-0 pointer-events-none select-none"
        >
          <defs>
            <linearGradient id="greenSide" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#3f6e59" />
              <stop offset="1" stopColor="#30594a" />
            </linearGradient>
            <clipPath id="blobClip">
              <path d="M140,95 C230,60 360,80 400,170 C440,260 430,380 360,440 C290,500 150,480 90,420 C30,360 40,250 70,180 C90,135 105,110 140,95 Z" />
            </clipPath>
          </defs>

          <rect width="900" height="560" fill="url(#greenSide)" />

          {/* White wavy left side */}
          <path
            d="M0,0 H345 C395,0 380,85 430,160 C485,240 575,300 565,400 C558,470 505,520 495,560 H0 Z"
            fill="#fbfdfd"
          />

          {/* Faint bubbles on white */}
          <circle cx="212" cy="104" r="33" fill="#eef4f3" />
          <circle cx="116" cy="130" r="16" fill="#eef4f3" />
          <circle cx="62" cy="202" r="27" fill="#eef4f3" />
          <circle cx="397" cy="243" r="11" fill="#e8f0ef" />
          <circle cx="461" cy="305" r="11" fill="#e8f0ef" />
          <circle cx="462" cy="363" r="24" fill="#e8f0ef" />
          <circle cx="380" cy="415" r="16" fill="#eef4f3" />
          <circle cx="322" cy="466" r="11" fill="#eef4f3" />
          <circle cx="383" cy="502" r="22" fill="#eef4f3" />

          {/* Medical image clipped to blob */}
          <path
            d="M140,95 C230,60 360,80 400,170 C440,260 430,380 360,440 C290,500 150,480 90,420 C30,360 40,250 70,180 C90,135 105,110 140,95 Z"
            transform="translate(6,10)"
            fill="#d6e6e4"
          />
          <image
            href="/assets/images/login-blob.jpg"
            x="30"
            y="80"
            width="400"
            height="400"
            preserveAspectRatio="xMidYMid slice"
            clipPath="url(#blobClip)"
          />
        </svg>

        {/* Bottom-left white extension if Demo Accounts expands card past 560px */}
        <div
          aria-hidden="true"
          className="hidden min-[940px]:block pointer-events-none absolute left-0 top-[559px] bottom-0 w-[495px] bg-[#fbfdfd]"
        />

        {/* Capsule frame overlapping the image blob on desktop */}
        <div
          aria-hidden="true"
          className="hidden min-[940px]:block absolute left-[372px] top-[268px] w-[122px] h-[218px] rounded-[61px] overflow-hidden border-[5px] border-white shadow-[0_14px_30px_rgba(31,61,51,0.30)] bg-[#e9e9e9] z-10 pointer-events-none"
        >
          <img
            src="/assets/images/capsules-blue.jpg"
            alt=""
            className="w-full h-full object-cover block"
          />
        </div>

        {/* Mobile/Tablet Top White Wavy Header */}
        <div className="min-[940px]:hidden relative bg-[#fbfdfd] px-6 pt-6 pb-8 text-center">
          <div className="mx-auto w-28 h-28 rounded-full overflow-hidden border-4 border-[#d6e6e4] shadow-md">
            <img
              src="/assets/images/login-blob.jpg"
              alt="PharmaCare Illustration"
              className="w-full h-full object-cover"
            />
          </div>
          <svg
            viewBox="0 0 460 28"
            preserveAspectRatio="none"
            className="absolute left-0 right-0 -bottom-[1px] w-full h-7 pointer-events-none"
            aria-hidden="true"
          >
            <path d="M0,12 C120,30 340,-4 460,16 L460,28 L0,28 Z" fill="#3b6955" />
          </svg>
        </div>

        {/* Card Content Layout: Left 565px spacer on desktop + Right 335px green form column */}
        <div className="relative z-10 flex flex-col min-[940px]:flex-row min-[940px]:min-h-[560px]">
          <div className="hidden min-[940px]:block min-[940px]:w-[565px] min-[940px]:flex-shrink-0" />

          <div className="flex-1 flex flex-col justify-center px-6 py-7 min-[940px]:pl-5 min-[940px]:pr-9">
            <div className="w-full max-w-[290px] mx-auto">
              {/* Brand & Sign In Header */}
              <div className="mb-5">
                <div className="inline-flex items-center gap-2 mb-2.5">
                  <div className="w-7 h-7 rounded-lg bg-white/15 border border-white/20 flex items-center justify-center">
                    <Pill size={14} className="text-[#f3d27c]" />
                  </div>
                  <span className="text-sm font-bold tracking-wide text-[#f3d27c] uppercase">
                    PharmaCare
                  </span>
                </div>
                <h1 className="text-[26px] font-bold text-white leading-tight tracking-tight">
                  {t('auth.signInTitle')}
                </h1>
                <p className="text-xs text-[#cfe3da] mt-1">
                  {t('auth.brandTitleLine1')} {t('auth.brandTitleLine2')} {t('auth.brandTitleLine3')}
                </p>
              </div>

              {authError && (
                <div
                  role="alert"
                  className="mb-3.5 flex items-start gap-2 rounded-xl border border-red-300/40 bg-red-950/45 px-3 py-2 text-xs text-red-100"
                >
                  <AlertCircle size={15} className="mt-0.5 flex-shrink-0 text-red-300" />
                  <span>{authError}</span>
                </div>
              )}

              <form onSubmit={loginForm.handleSubmit(handleLoginSubmit)} className="space-y-3.5">
                {/* User Name (Email) */}
                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-semibold text-[#e6f2ed] mb-1.5"
                  >
                    {t('auth.userNameLabel')}
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    placeholder={t('auth.emailPlaceholder')}
                    className={`w-full h-10 px-3.5 rounded-xl bg-white text-sm text-slate-800 placeholder:text-slate-400 outline-none transition-all shadow-sm border ${
                      loginForm.formState.errors.email
                        ? 'border-red-400 focus:ring-2 focus:ring-red-300'
                        : 'border-white/25 focus:ring-2 focus:ring-[#f3d27c]'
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
                    <p className="text-[11px] text-[#ffd4d4] mt-1">
                      {loginForm.formState.errors.email.message}
                    </p>
                  )}
                </div>

                {/* Password */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="login-password"
                      className="block text-xs font-semibold text-[#e6f2ed]"
                    >
                      {t('auth.passwordLabel')}
                    </label>
                    <button
                      type="button"
                      onClick={openForgotModal}
                      className="text-[11px] font-semibold text-[#f3d27c] hover:text-[#f7e2a6] hover:underline cursor-pointer"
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
                      className={`w-full h-10 pl-3.5 pr-10 rounded-xl bg-white text-sm text-slate-800 placeholder:text-slate-400 outline-none transition-all shadow-sm border ${
                        loginForm.formState.errors.password
                          ? 'border-red-400 focus:ring-2 focus:ring-red-300'
                          : 'border-white/25 focus:ring-2 focus:ring-[#f3d27c]'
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
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800 p-1 cursor-pointer"
                    >
                      {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                  {loginForm.formState.errors.password && (
                    <p className="text-[11px] text-[#ffd4d4] mt-1">
                      {loginForm.formState.errors.password.message}
                    </p>
                  )}
                </div>

                {/* Sign In & Reset Pill Buttons */}
                <div className="pt-2 flex items-center gap-2.5">
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="flex-[1.35] h-10 px-4 rounded-full bg-[#f3d27c] hover:bg-[#f7e2a6] active:bg-[#e5bf60] text-[#1f3d33] text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-md transition-colors disabled:opacity-60 cursor-pointer"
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
                    className="flex-1 h-10 px-3.5 rounded-full bg-white/15 hover:bg-white/25 active:bg-white/30 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 border border-white/25 transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    <RotateCcw size={13} />
                    <span>{t('auth.resetButton')}</span>
                  </button>
                </div>

                <div className="pt-2 text-center">
                  <a
                    href="/wholesaler/register"
                    className="text-xs font-medium text-[#f3d27c] hover:underline"
                  >
                    Are you a pharmaceutical wholesaler? Register here →
                  </a>
                </div>
              </form>

              {/* Collapsible Demo Accounts (non-production only) */}
              {showDemoAccounts && (
                <div className="mt-5 border border-white/20 rounded-2xl overflow-hidden bg-black/15">
                  <button
                    type="button"
                    onClick={() => setDemoOpen((prev) => !prev)}
                    aria-expanded={demoOpen}
                    className="w-full px-3 py-2 flex items-center justify-between text-[11px] font-semibold text-white/95 hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck size={13} className="text-[#f3d27c]" />
                      {t('auth.demoAccountsTitle')}
                    </span>
                    <ChevronDown
                      size={14}
                      className={`text-white/75 transition-transform ${demoOpen ? 'rotate-180' : ''}`}
                    />
                  </button>

                  {demoOpen && (
                    <div className="p-2 grid grid-cols-1 gap-1.5 border-t border-white/15">
                      {demoCredentials.map((cred) => {
                        const RoleIcon = cred.icon;
                        return (
                          <div
                            key={cred.email}
                            onClick={() => fillCredentials(cred)}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                fillCredentials(cred);
                              }
                            }}
                            className="px-2.5 py-1.5 rounded-xl border border-white/15 bg-white/10 hover:bg-white/20 transition-colors flex items-center justify-between gap-2 cursor-pointer"
                          >
                            <div className="min-w-0">
                              <p className="text-[11px] font-semibold text-white inline-flex items-center gap-1">
                                <RoleIcon size={11} className="text-[#f3d27c] flex-shrink-0" />
                                <span className="truncate">{t(cred.roleKey)}</span>
                              </p>
                              <div className="flex items-center gap-1 text-[10px] text-[#d6ebe2] font-mono">
                                <span className="truncate">{cred.email}</span>
                                <CopyButton text={cred.email} title={t('auth.copyTooltip')} />
                              </div>
                            </div>
                            <span className="px-2 py-0.5 rounded-full bg-[#f3d27c] text-[#1f3d33] text-[10px] font-bold flex-shrink-0">
                              {t('auth.demoUseButton')}
                            </span>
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
      </div>

      {/* Forgot / Reset Password Modal */}
      {forgotOpen && (
        <div className="fixed inset-0 bg-black/55 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-[#fbfdfd]">
              <div>
                <h2 className="text-base font-bold text-[#1f3d33]">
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
                    className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#2f5848] focus:ring-2 focus:ring-[#2f5848]/20"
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
                    className="px-4 py-2 text-xs font-semibold bg-[#2f5848] hover:bg-[#3a6553] text-white rounded-lg disabled:opacity-60 inline-flex items-center gap-1.5"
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
                  <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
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
                    className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm font-mono tracking-widest focus:outline-none focus:border-[#2f5848] focus:ring-2 focus:ring-[#2f5848]/20"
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
                    className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#2f5848] focus:ring-2 focus:ring-[#2f5848]/20"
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
                    className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#2f5848] focus:ring-2 focus:ring-[#2f5848]/20"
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
                      className="px-4 py-2 text-xs font-semibold bg-[#2f5848] hover:bg-[#3a6553] text-white rounded-lg disabled:opacity-60 inline-flex items-center gap-1.5"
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
