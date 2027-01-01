import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { AlertCircle, Loader2, Lock, LogOut, ShieldCheck } from 'lucide-react';
import { IRAQ_FRESH_MENU } from '../data/menu';
import { useAuth } from '../context/AuthContext';
import { ADMIN_DASHBOARD_PATH } from '../utils/catalog';

export function SecretSignInPage() {
  const { user, authReady, isAdmin, checkingAdmin, authError, signInWithGoogle, signOutUser } =
    useAuth();
  const [signingIn, setSigningIn] = useState(false);

  if (authReady && !checkingAdmin && user && isAdmin) {
    return <Navigate to={ADMIN_DASHBOARD_PATH} replace />;
  }

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div
      dir="rtl"
      className="flex min-h-screen flex-col items-center justify-center bg-[#121215] px-4 py-10 text-[#F4F3EF]"
    >
      <main
        data-testid="secret-signin-card"
        className="w-full max-w-md rounded-3xl border border-white/[0.1] bg-[#1B1B20] p-6 shadow-[0_24px_64px_rgba(0,0,0,0.55)] sm:p-8"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#A3E635]/30 bg-[#A3E635]/12 text-[#A3E635]">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-[#F4F3EF]">
              بوابة إدارة {IRAQ_FRESH_MENU.brand.name_ar}
            </h1>
            <p dir="ltr" className="font-latin text-xs font-medium text-zinc-400">
              {IRAQ_FRESH_MENU.brand.name_en} · Restricted Access
            </p>
          </div>
        </div>

        <p className="mt-5 text-sm leading-relaxed text-zinc-400">
          هذه الصفحة مخصصة لمسؤولي المتجر فقط لإدارة الأصناف وتحديث الأسعار ورفع صور بطاقات المشروبات.
        </p>

        {!authReady || checkingAdmin ? (
          <div className="mt-6 flex items-center justify-center gap-2.5 rounded-2xl border border-white/[0.08] bg-[#121215] py-5 text-sm text-zinc-300">
            <Loader2 className="h-4 w-4 animate-spin text-[#A3E635]" aria-hidden="true" />
            <span>جارٍ التحقق من حالة الجلسة...</span>
          </div>
        ) : user && !isAdmin ? (
          <div
            role="alert"
            className="mt-6 space-y-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4"
          >
            <div className="flex items-start gap-2.5 text-rose-200">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" aria-hidden="true" />
              <div className="text-xs leading-relaxed">
                <p className="font-bold text-rose-100">هذا الحساب لا يملك صلاحية الإدارة</p>
                <p className="mt-1 text-rose-200/85">
                  تم تسجيل الدخول بـ{' '}
                  <span dir="ltr" className="font-latin font-semibold">
                    {user.email}
                  </span>
                  . يرجى استخدام حساب المسؤول المعتمد.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={signOutUser}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/[0.12] bg-[#121215] px-4 text-xs font-bold text-zinc-200 transition-colors hover:border-white/[0.25] hover:text-white cursor-pointer"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>تسجيل الخروج والتبديل لحساب آخر</span>
            </button>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {authError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={signingIn}
              className="flex h-12 w-full items-center justify-center gap-2.5 rounded-xl bg-[#A3E635] px-4 text-sm font-extrabold text-[#121215] transition-colors hover:bg-[#BEF264] disabled:opacity-60 cursor-pointer"
            >
              {signingIn ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>جارٍ فتح نافذة تسجيل الدخول...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>تسجيل الدخول بحساب Google للمسؤول</span>
                </>
              )}
            </button>
          </div>
        )}

        <div className="mt-6 border-t border-white/[0.08] pt-4 text-center">
          <Link
            to="/"
            className="text-xs font-semibold text-zinc-400 transition-colors hover:text-[#A3E635]"
          >
            العودة إلى المنيو العام
          </Link>
        </div>
      </main>
    </div>
  );
}
