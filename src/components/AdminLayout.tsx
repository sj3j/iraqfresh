import type { ReactNode } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  ExternalLink,
  LayoutDashboard,
  Loader2,
  LogOut,
  Package,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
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
        className="min-h-screen bg-[#121215] text-[#F4F4F6] flex flex-col items-center justify-center gap-3 px-4"
      >
        <Loader2 className="w-7 h-7 animate-spin text-[#A3E635]" />
        <p className="text-sm text-[#A1A1AA]">جاري التحقق من صلاحية الدخول...</p>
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
      label: 'إدارة الأصناف',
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
    <div dir="rtl" className="min-h-screen bg-[#121215] text-[#F4F4F6] flex flex-col">
      <header className="sticky top-0 z-30 bg-[#121215]/95 backdrop-blur-md border-b border-white/[0.08]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Zone 1: Brand */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-[#A3E635]/15 border border-[#A3E635]/30 flex items-center justify-center text-[#A3E635]">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <p className="text-base font-extrabold tracking-tight text-white">عراق فريش</p>
              <p className="text-[11px] font-medium text-[#A1A1AA]">بوابة إدارة المنيو</p>
            </div>
          </div>

          {/* Zone 2: Primary Navigation */}
          <nav aria-label="تنقل لوحة الإدارة" className="flex items-center gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors ${
                    item.active
                      ? 'bg-[#A3E635] text-[#0D1A12]'
                      : 'text-[#A1A1AA] hover:text-white hover:bg-white/[0.06]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">{item.label}</span>
                </Link>
              );
            })}
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium text-[#A1A1AA] hover:text-white hover:bg-white/[0.06] transition-colors"
            >
              <ExternalLink className="w-4 h-4 shrink-0" />
              <span className="hidden md:inline">عرض المنيو</span>
            </Link>
          </nav>

          {/* Zone 3: Admin Identity & Sign Out */}
          <div className="flex items-center gap-2.5 shrink-0">
            <span
              className={`hidden sm:inline-flex items-center px-2.5 py-1 rounded-lg border text-[11px] font-bold ${roleDef.badgeClass}`}
            >
              {roleDef.label_ar}
            </span>
            <div className="hidden lg:block text-left" dir="ltr">
              <p className="text-xs font-medium text-white truncate max-w-[180px]">
                {user.displayName || roleDef.label_en}
              </p>
              <p className="text-[11px] text-[#71717A] truncate max-w-[180px]">
                {user.email}
              </p>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.05] hover:bg-red-500/15 hover:text-red-300 border border-white/[0.08] text-xs font-semibold text-[#D4D4D8] transition-colors cursor-pointer"
              aria-label="تسجيل الخروج"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">خروج</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {children}
      </main>
    </div>
  );
}
