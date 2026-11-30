'use client';

import { useRouter } from 'next/navigation';
import { ArrowLeft, Home } from 'lucide-react';
import { useTranslation } from '@/i18n';
import LanguageSwitcher from '@/components/LanguageSwitcher';

export default function NotFound() {
    const router = useRouter();
    const { t } = useTranslation();

    const handleGoHome = () => {
        router?.push('/');
    };

    const handleGoBack = () => {
        if (typeof window !== 'undefined') {
            window.history?.back();
        }
    };

    return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-4 relative">
            <div className="absolute top-4 right-4">
                <LanguageSwitcher variant="light" />
            </div>
            <div className="text-center max-w-md">
                <div className="flex justify-center mb-6">
                    <div className="relative">
                        <h1 className="text-9xl font-bold text-teal-700 opacity-20">404</h1>
                    </div>
                </div>

                <h2 className="text-2xl font-medium text-slate-800 mb-2">{t('notFound.title')}</h2>
                <p className="text-slate-600 mb-8">
                    {t('notFound.description')}
                </p>

                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                    <button
                        onClick={handleGoBack}
                        className="inline-flex items-center justify-center gap-2 bg-teal-700 text-white px-6 py-3 rounded-lg font-medium hover:bg-teal-800 transition-colors duration-200"
                    >
                        <ArrowLeft size={16} />
                        {t('actions.back')}
                    </button>

                    <button
                        onClick={handleGoHome}
                        className="inline-flex items-center justify-center gap-2 border border-slate-200 bg-white text-slate-700 px-6 py-3 rounded-lg font-medium hover:bg-slate-50 transition-colors duration-200"
                    >
                        <Home size={16} />
                        {t('actions.backToHome')}
                    </button>
                </div>
            </div>
        </div>
    );
}