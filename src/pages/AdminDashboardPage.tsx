import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Copy,
  Image as ImageIcon,
  Layers,
  Package,
  Plus,
  RefreshCw,
  Tag,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import { ADMIN_TEAM_PATH } from '../utils/adminRoles';
import {
  ADMIN_ITEMS_PATH,
  computeDashboardStats,
  SECRET_ADMIN_SIGNIN_PATH,
} from '../utils/catalog';

export function AdminDashboardPage() {
  const { isOwner, canEditCatalog } = useAuth();
  const { adminCategories, loading, syncError, refreshCatalog } = useCatalog();
  const [refreshing, setRefreshing] = useState(false);
  const [copiedSecret, setCopiedSecret] = useState(false);

  const stats = useMemo(() => computeDashboardStats(adminCategories), [adminCategories]);
  const photoCoverage =
    stats.totalItems > 0 ? Math.round((stats.itemsWithImages / stats.totalItems) * 100) : 0;

  const secretFullUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${SECRET_ADMIN_SIGNIN_PATH}`
      : SECRET_ADMIN_SIGNIN_PATH;

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshCatalog();
    } finally {
      setRefreshing(false);
    }
  };

  const handleCopySecret = async () => {
    try {
      await navigator.clipboard.writeText(secretFullUrl);
      setCopiedSecret(true);
      window.setTimeout(() => setCopiedSecret(false), 2000);
    } catch {
      setCopiedSecret(false);
    }
  };

  return (
    <div className="space-y-8" data-testid="admin-dashboard-page">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            لوحة التحكم
          </h1>
          <p className="text-sm text-[#A1A1AA] mt-1">
            نظرة فورية على أصناف منيو عراق فريش، الأسعار، وتغطية صور المنتجات.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing || loading}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#1B1B20] hover:bg-[#23232A] border border-white/[0.08] text-sm font-semibold text-[#E4E4E7] transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            <span>تحديث</span>
          </button>
          {canEditCatalog && (
            <Link
              to={`${ADMIN_ITEMS_PATH}?new=1`}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#A3E635] hover:bg-[#91D125] text-[#0D1A12] text-sm font-bold transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة صنف جديد</span>
            </Link>
          )}
        </div>
      </div>

      {syncError && (
        <div className="rounded-xl bg-amber-500/10 border border-amber-500/25 px-4 py-3 text-sm text-amber-200">
          {syncError}
        </div>
      )}

      {/* KPI Strip */}
      <section aria-label="إحصائيات المنيو" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-[#1B1B20] border border-white/[0.07] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#A1A1AA]">إجمالي الأصناف</span>
            <Package className="w-4 h-4 text-[#A3E635]" />
          </div>
          <p className="text-3xl font-extrabold text-white mt-3 tabular-nums">
            {stats.totalItems}
          </p>
          <p className="text-xs text-[#71717A] mt-1">
            موزعة على {stats.totalCategories} أقسام
          </p>
        </div>

        <div className="rounded-2xl bg-[#1B1B20] border border-white/[0.07] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#A1A1AA]">الأصناف النشطة</span>
            <Layers className="w-4 h-4 text-[#A3E635]" />
          </div>
          <p className="text-3xl font-extrabold text-white mt-3 tabular-nums">
            {stats.activeItems}
          </p>
          <p className="text-xs text-[#71717A] mt-1">
            {stats.hiddenItems === 0
              ? 'جميع الأصناف ظاهرة للعملاء'
              : `${stats.hiddenItems} صنف مخفي مؤقتاً`}
          </p>
        </div>

        <div className="rounded-2xl bg-[#1B1B20] border border-white/[0.07] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#A1A1AA]">بطاقات بصور</span>
            <ImageIcon className="w-4 h-4 text-[#A3E635]" />
          </div>
          <p className="text-3xl font-extrabold text-white mt-3 tabular-nums">
            {stats.itemsWithImages}
            <span className="text-base font-semibold text-[#71717A] mr-1">
              / {stats.totalItems}
            </span>
          </p>
          <div className="mt-2.5 h-1.5 w-full rounded-full bg-white/[0.07] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#A3E635] transition-all duration-300"
              style={{ width: `${photoCoverage}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl bg-[#1B1B20] border border-white/[0.07] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#A1A1AA]">متوسط السعر</span>
            <Tag className="w-4 h-4 text-[#A3E635]" />
          </div>
          <p className="text-3xl font-extrabold text-white mt-3 tabular-nums">
            {stats.averagePrice}
            <span className="text-sm font-semibold text-[#A1A1AA] mr-1">ج.م</span>
          </p>
          <p className="text-xs text-[#71717A] mt-1">
            {stats.multiSizeItems} بحجمين • {stats.flavorOptionItems} بنكهات
          </p>
        </div>
      </section>

      {/* Main Split: Categories Coverage + Quick Access */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 rounded-2xl bg-[#1B1B20] border border-white/[0.07] overflow-hidden">
          <div className="px-5 py-4 border-b border-white/[0.07] flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-white">الأقسام وتغطية الصور</h2>
              <p className="text-xs text-[#A1A1AA] mt-0.5">
                اضغط على أي قسم لإدارة أصنافه ورفع صور البطاقات مباشرة
              </p>
            </div>
            <Link
              to={ADMIN_ITEMS_PATH}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#A3E635] hover:text-[#6EE7A0]"
            >
              <span>كل الأصناف</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-white/[0.06]">
            {stats.byCategory.map((cat) => {
              const pct = cat.total > 0 ? Math.round((cat.withImages / cat.total) * 100) : 0;
              return (
                <Link
                  key={cat.id}
                  to={`${ADMIN_ITEMS_PATH}?category=${cat.id}`}
                  className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-white/[0.03] transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">{cat.name_ar}</p>
                    <p className="text-xs text-[#A1A1AA] mt-0.5">
                      {cat.total} صنف • {cat.withImages} بصورة
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="w-24 sm:w-32 h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#A3E635]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-xs font-semibold text-[#A1A1AA] w-9 text-left tabular-nums">
                      {pct}%
                    </span>
                    <ArrowLeft className="w-4 h-4 text-[#71717A]" />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <aside className="space-y-4">
          <div className="rounded-2xl bg-[#1B1B20] border border-white/[0.07] p-5 space-y-4">
            <h2 className="text-base font-bold text-white">إجراءات سريعة</h2>
            <div className="space-y-2.5">
              {isOwner && (
                <Link
                  to={ADMIN_TEAM_PATH}
                  className="flex items-center justify-between px-4 py-3 rounded-xl bg-[#A3E635]/10 hover:bg-[#A3E635]/15 border border-[#A3E635]/25 text-sm font-semibold text-white transition-colors"
                >
                  <span className="flex items-center gap-2.5">
                    <Users className="w-4 h-4 text-[#A3E635]" />
                    إدارة المسؤولين والأدوار
                  </span>
                  <ArrowLeft className="w-4 h-4 text-[#A3E635]" />
                </Link>
              )}
              <Link
                to={ADMIN_ITEMS_PATH}
                className="flex items-center justify-between px-4 py-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] text-sm font-semibold text-white transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <ImageIcon className="w-4 h-4 text-[#A3E635]" />
                  {canEditCatalog ? 'رفع صور بطاقات المنتجات' : 'استعراض أصناف المنيو'}
                </span>
                <ArrowLeft className="w-4 h-4 text-[#71717A]" />
              </Link>
              {canEditCatalog && (
                <Link
                  to={`${ADMIN_ITEMS_PATH}?new=1`}
                  className="flex items-center justify-between px-4 py-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] text-sm font-semibold text-white transition-colors"
                >
                  <span className="flex items-center gap-2.5">
                    <Plus className="w-4 h-4 text-[#A3E635]" />
                    إضافة مشروب أو سعر جديد
                  </span>
                  <ArrowLeft className="w-4 h-4 text-[#71717A]" />
                </Link>
              )}
            </div>
          </div>

          {/* Private Bookmark Helper (visible only to authenticated admin) */}
          <div className="rounded-2xl bg-[#1B1B20] border border-white/[0.07] p-5 space-y-3">
            <h2 className="text-sm font-bold text-white">رابط الدخول السري للإدارة</h2>
            <p className="text-xs text-[#A1A1AA] leading-relaxed">
              هذا الرابط غير ظاهر في المنيو العام. احفظه في المفضلة للوصول السريع لاحقاً:
            </p>
            <div
              dir="ltr"
              className="flex items-center justify-between gap-2 rounded-xl bg-[#121215] border border-white/[0.08] px-3 py-2"
            >
              <code className="text-xs text-[#A3E635] truncate">{SECRET_ADMIN_SIGNIN_PATH}</code>
              <button
                type="button"
                onClick={handleCopySecret}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs font-medium text-white shrink-0 transition-colors cursor-pointer"
              >
                {copiedSecret ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#A3E635]" />
                    <span>تم</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>نسخ</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
