import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Loader2, LogOut, ShieldCheck } from 'lucide-react';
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
    <div dir="rtl" className="storefront flex min-h-screen flex-col bg-cream text-ink">
      {/* Matching Storefront Top Strip */}
      <header className="relative bg-fresh text-cream">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-[calc(9px+env(safe-area-inset-top))] bg-cream"
        >
          <div className="absolute top-[calc(100%-1px)] h-[22px] w-full bg-[url('/milk-edge.svg')] bg-center" />
        </div>
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 pt-[calc(34px+env(safe-area-inset-top))] pb-4 sm:px-6 md:pt-10 md:pb-5">
          <img
            src="/iraq-fresh.svg"
            width="166"
            height="34"
            alt={IRAQ_FRESH_MENU.brand.name_ar}
            className="w-[136px] sm:w-[160px]"
          />
          <Link
            to="/"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-[13px] bg-white/14 px-3.5 text-xs font-bold text-white transition-colors hover:bg-white/24"
          >
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
            <span>العودة للمنيو</span>
          </Link>
        </div>
      </header>

      <div className="flex flex-1 items-center justify-center px-4 py-10">
        <main
          data-testid="secret-signin-card"
          className="w-full max-w-md rounded-[22px] border border-line bg-white p-6 sm:p-8"
        >
          <div className="space-y-1.5">
            <p className="text-xs font-bold text-fresh">بوابة إدارة المنيو</p>
            <h1 className="text-2xl font-extrabold text-ink">
              تسجيل دخول المسؤولين
            </h1>
            <p className="text-sm leading-relaxed text-muted">
              هذه الصفحة مخصصة لمالكي ومسؤولي {IRAQ_FRESH_MENU.brand.name_ar} لتحديث الأسعار،
              رفع صور المشروبات، وإدارة صلاحيات الفريق.
            </p>
          </div>

          {!authReady || checkingAdmin ? (
            <div className="mt-6 flex items-center justify-center gap-2.5 rounded-2xl border border-line bg-cream py-5 text-sm font-semibold text-muted">
              <Loader2 className="h-4 w-4 animate-spin text-fresh" aria-hidden="true" />
              <span>جارٍ التحقق من حالة الجلسة...</span>
            </div>
          ) : user && !isAdmin ? (
            <div
              role="alert"
              className="mt-6 space-y-4 rounded-2xl border border-berry/25 bg-berry/[0.06] p-4"
            >
              <div className="flex items-start gap-2.5 text-berry">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <div className="text-xs leading-relaxed">
                  <p className="font-bold">هذا الحساب لا يملك صلاحية الإدارة</p>
                  <p className="mt-1 text-ink">
                    تم تسجيل الدخول بـ{' '}
                    <span dir="ltr" className="font-latin font-bold text-fresh">
                      {user.email}
                    </span>
                    . يرجى استخدام حساب مسؤول معتمد أو التواصل مع المالك لإضافتك.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={signOutUser}
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-[13px] border border-line bg-white px-4 text-xs font-bold text-ink transition-colors hover:border-fresh hover:text-fresh"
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
                  className="flex items-start gap-2 rounded-xl border border-berry/25 bg-berry/[0.06] p-3 text-xs font-medium text-berry"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{authError}</span>
                </div>
              )}

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={signingIn}
                className="flex min-h-12 w-full items-center justify-center gap-2.5 rounded-[14px] bg-fresh px-4 text-sm font-extrabold text-white transition-colors hover:bg-ink disabled:opacity-60"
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

          <div className="mt-6 border-t border-line pt-4 text-center">
            <Link
              to="/"
              className="text-xs font-bold text-fresh transition-colors hover:text-ink"
            >
              العودة إلى منيو العملاء
            </Link>
          </div>
        </main>
      </div>
    </div>
  );
}
