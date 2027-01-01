import type { ReactNode } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  ExternalLink,
  LayoutDashboard,
  Loader2,
  LogOut,
  Package,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { IRAQ_FRESH_MENU } from '../data/menu';
import { ADMIN_TEAM_PATH, ROLE_DEFINITIONS } from '../utils/adminRoles';
import { ADMIN_DASHBOARD_PATH, ADMIN_ITEMS_PATH } from '../utils/catalog';

interface AdminLayoutProps {
  children: ReactNode;
}

export function AdminLayout({ children }: AdminLayoutProps) {
  const { user, authReady, isAdmin, role, isOwner, checkingAdmin, signOutUser } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  if (!authReady || checkingAdmin) {
    return (
      <div
        dir="rtl"
        className="storefront min-h-screen bg-cream text-ink flex flex-col items-center justify-center gap-3 px-4"
      >
        <Loader2 className="w-7 h-7 animate-spin text-fresh" aria-hidden="true" />
        <p className="text-sm font-semibold text-muted">جاري التحقق من صلاحية الدخول...</p>
      </div>
    );
  }

  if (!user || !isAdmin || !role) {
    return <Navigate to="/" replace />;
  }

  const handleSignOut = async () => {
    await signOutUser();
    navigate('/', { replace: true });
  };

  const roleDef = ROLE_DEFINITIONS[role];

  const navItems = [
    {
      to: ADMIN_DASHBOARD_PATH,
      label: 'لوحة التحكم',
      icon: LayoutDashboard,
      active: location.pathname === ADMIN_DASHBOARD_PATH,
    },
    {
      to: ADMIN_ITEMS_PATH,
      label: 'الأصناف',
      icon: Package,
      active: location.pathname === ADMIN_ITEMS_PATH,
    },
    ...(isOwner
      ? [
          {
            to: ADMIN_TEAM_PATH,
            label: 'المسؤولون',
            icon: Users,
            active: location.pathname === ADMIN_TEAM_PATH,
          },
        ]
      : []),
  ];

  return (
    <div dir="rtl" className="storefront min-h-screen bg-cream text-ink flex flex-col">
      {/* Storefront-matched Fresh Blue Header with wavy milk edge */}
      <header className="relative bg-fresh text-cream">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-[calc(9px+env(safe-area-inset-top))] bg-cream"
        >
          <div className="absolute top-[calc(100%-1px)] h-[22px] w-full bg-[url('/milk-edge.svg')] bg-center" />
        </div>

        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 pt-[calc(34px+env(safe-area-inset-top))] pb-4 sm:px-6 md:pt-10 md:pb-5">
          {/* Zone 1: Brand wordmark */}
          <Link
            to={ADMIN_DASHBOARD_PATH}
            className="shrink-0 rounded-lg focus-visible:outline-white"
            aria-label={`${IRAQ_FRESH_MENU.brand.name_ar} — لوحة الإدارة`}
          >
            <img
              src="/iraq-fresh.svg"
              width="166"
              height="34"
              alt={IRAQ_FRESH_MENU.brand.name_ar}
              className="w-[126px] sm:w-[152px]"
            />
          </Link>

          {/* Zone 2: Desktop Primary Navigation */}
          <nav
            aria-label="تنقل لوحة الإدارة"
            className="hidden md:flex items-center gap-6"
          >
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`relative py-2 text-sm font-bold whitespace-nowrap shrink-0 transition-colors ${
                  item.active
                    ? 'text-white after:absolute after:inset-x-0 after:bottom-0 after:h-[2.5px] after:rounded-full after:bg-cream'
                    : 'text-cream/80 hover:text-white'
                }`}
              >
                {item.label}
              </Link>
            ))}
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 py-2 text-sm font-semibold text-cream/80 hover:text-white whitespace-nowrap shrink-0 transition-colors"
            >
              <span>عرض المنيو</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </Link>
          </nav>

          {/* Zone 3: Identity & Sign Out */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden lg:block text-left leading-tight" dir="ltr">
              <p className="text-xs font-bold text-white truncate max-w-[180px]">
                {user.displayName || roleDef.label_en}
                <span className="font-normal text-cream/75"> · {roleDef.label_en}</span>
              </p>
              <p className="text-[11px] text-cream/75 truncate max-w-[180px]">
                {user.email}
              </p>
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-[13px] bg-white/14 px-3.5 py-2 text-xs font-bold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-berry"
              aria-label="تسجيل الخروج"
            >
              <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>خروج</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Rail (mirrors storefront CategoryBar) */}
      <nav
        aria-label="تنقل لوحة الإدارة للجوال"
        className="sticky top-0 z-30 border-b border-line bg-cream md:hidden"
      >
        <div className="no-scrollbar mx-auto flex max-w-6xl items-center gap-2 overflow-x-auto px-3.5 py-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-[13px] border px-3.5 text-sm font-bold whitespace-nowrap transition-colors ${
                  item.active
                    ? 'border-fresh bg-fresh text-white'
                    : 'border-line bg-white text-fresh hover:border-fresh'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
          <Link
            to="/"
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-[13px] border border-line bg-white px-3.5 text-sm font-bold text-fresh whitespace-nowrap transition-colors hover:border-fresh"
          >
            <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>المنيو</span>
          </Link>
        </div>
      </nav>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>

      <footer className="border-t border-line px-4 py-5 text-center text-xs text-muted">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-2.5 gap-y-1">
          <span className="font-bold text-fresh">{IRAQ_FRESH_MENU.brand.name_ar}</span>
          <span aria-hidden="true">·</span>
          <span>بوابة إدارة المنيو</span>
          <span aria-hidden="true">·</span>
          <span>{roleDef.label_ar}</span>
        </div>
      </footer>
    </div>
  );
}
