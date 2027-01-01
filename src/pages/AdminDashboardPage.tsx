import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Copy,
  Image as ImageIcon,
  Plus,
  RefreshCw,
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
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            لوحة التحكم
          </h1>
          <p className="mt-1 text-sm text-muted">
            نظرة فورية على أصناف منيو عراق فريش، الأسعار، وتغطية صور المنتجات.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing || loading}
            className="inline-flex min-h-11 items-center gap-2 rounded-[13px] border border-line bg-white px-4 text-sm font-bold text-fresh whitespace-nowrap shrink-0 transition-colors hover:border-fresh disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>تحديث</span>
          </button>
          {canEditCatalog && (
            <Link
              to={`${ADMIN_ITEMS_PATH}?new=1`}
              className="inline-flex min-h-11 items-center gap-2 rounded-[13px] bg-fresh px-4 text-sm font-bold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-ink"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>إضافة صنف جديد</span>
            </Link>
          )}
        </div>
      </div>

      {syncError && (
        <div
          role="alert"
          className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900"
        >
          {syncError}
        </div>
      )}

      {/* KPI Strip */}
      <section aria-label="إحصائيات المنيو" className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="rounded-[20px] border border-line bg-white p-5">
          <p className="text-xs font-bold text-muted">إجمالي الأصناف</p>
          <p className="mt-2.5 text-3xl font-extrabold text-ink tabular-nums">
            {stats.totalItems}
          </p>
          <p className="mt-1 text-xs text-muted">
            موزعة على {stats.totalCategories} أقسام
          </p>
        </div>

        <div className="rounded-[20px] border border-line bg-white p-5">
          <p className="text-xs font-bold text-muted">الأصناف النشطة</p>
          <p className="mt-2.5 text-3xl font-extrabold text-fresh tabular-nums">
            {stats.activeItems}
          </p>
          <p className="mt-1 text-xs text-muted">
            {stats.hiddenItems === 0
              ? 'جميع الأصناف ظاهرة للعملاء'
              : `${stats.hiddenItems} صنف مخفي مؤقتاً`}
          </p>
        </div>

        <div className="rounded-[20px] border border-line bg-white p-5">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-xs font-bold text-muted">بطاقات بصور</p>
            <span className="text-xs font-extrabold text-fresh tabular-nums">
              {photoCoverage}%
            </span>
          </div>
          <p className="mt-2.5 text-3xl font-extrabold text-ink tabular-nums">
            {stats.itemsWithImages}
            <span className="mr-1 text-base font-semibold text-muted">
              / {stats.totalItems}
            </span>
          </p>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-ice">
            <div
              className="h-full rounded-full bg-fresh transition-all duration-300"
              style={{ width: `${photoCoverage}%` }}
            />
          </div>
        </div>

        <div className="rounded-[20px] border border-line bg-white p-5">
          <p className="text-xs font-bold text-muted">متوسط السعر</p>
          <p className="mt-2.5 text-3xl font-extrabold text-ink tabular-nums">
            {stats.averagePrice}
            <span className="mr-1 text-sm font-bold text-muted">ج.م</span>
          </p>
          <p className="mt-1 text-xs text-muted">
            {stats.multiSizeItems} بحجمين · {stats.flavorOptionItems} بنكهات
          </p>
        </div>
      </section>

      {/* Main Split: Categories Coverage + Quick Access */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <section className="overflow-hidden rounded-[20px] border border-line bg-white lg:col-span-2">
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
            <div>
              <h2 className="text-base font-extrabold text-ink">الأقسام وتغطية الصور</h2>
              <p className="mt-0.5 text-xs text-muted">
                اضغط على أي قسم لإدارة أصنافه ورفع صور البطاقات مباشرة
              </p>
            </div>
            <Link
              to={ADMIN_ITEMS_PATH}
              className="inline-flex items-center gap-1 text-xs font-extrabold text-fresh whitespace-nowrap shrink-0 transition-colors hover:text-ink"
            >
              <span>كل الأصناف</span>
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="divide-y divide-line">
            {stats.byCategory.map((cat) => {
              const pct = cat.total > 0 ? Math.round((cat.withImages / cat.total) * 100) : 0;
              const cleanName = cat.name_ar.replace(/^قسم /, '');
              return (
                <Link
                  key={cat.id}
                  to={`${ADMIN_ITEMS_PATH}?category=${cat.id}`}
                  className="flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-ice/55"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-ink">{cleanName}</p>
                    <p className="mt-0.5 text-xs text-muted tabular-nums">
                      {cat.total} صنف · {cat.withImages} بصورة
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="h-2 w-24 overflow-hidden rounded-full bg-ice sm:w-32">
                      <div
                        className="h-full rounded-full bg-fresh"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-9 text-left text-xs font-bold text-fresh tabular-nums">
                      {pct}%
                    </span>
                    <ArrowLeft className="h-4 w-4 text-edge" aria-hidden="true" />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <aside className="space-y-5">
          {/* Quick Actions (clean hairline list, no nested cards) */}
          <div className="overflow-hidden rounded-[20px] border border-line bg-white">
            <div className="border-b border-line px-5 py-4">
              <h2 className="text-base font-extrabold text-ink">إجراءات سريعة</h2>
            </div>
            <div className="divide-y divide-line">
              {isOwner && (
                <Link
                  to={ADMIN_TEAM_PATH}
                  className="flex items-center justify-between px-5 py-3.5 text-sm font-bold text-fresh transition-colors hover:bg-ice/60"
                >
                  <span className="flex items-center gap-2.5">
                    <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>إدارة المسؤولين والأدوار</span>
                  </span>
                  <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                </Link>
              )}
              <Link
                to={ADMIN_ITEMS_PATH}
                className="flex items-center justify-between px-5 py-3.5 text-sm font-bold text-ink transition-colors hover:bg-ice/55 hover:text-fresh"
              >
                <span className="flex items-center gap-2.5">
                  <ImageIcon className="h-4 w-4 shrink-0 text-fresh" aria-hidden="true" />
                  <span>
                    {canEditCatalog ? 'رفع صور بطاقات المنتجات' : 'استعراض أصناف المنيو'}
                  </span>
                </span>
                <ArrowLeft className="h-4 w-4 shrink-0 text-edge" aria-hidden="true" />
              </Link>
              {canEditCatalog && (
                <Link
                  to={`${ADMIN_ITEMS_PATH}?new=1`}
                  className="flex items-center justify-between px-5 py-3.5 text-sm font-bold text-ink transition-colors hover:bg-ice/55 hover:text-fresh"
                >
                  <span className="flex items-center gap-2.5">
                    <Plus className="h-4 w-4 shrink-0 text-fresh" aria-hidden="true" />
                    <span>إضافة مشروب أو سعر جديد</span>
                  </span>
                  <ArrowLeft className="h-4 w-4 shrink-0 text-edge" aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>

          {/* Private Bookmark Helper */}
          <div className="space-y-3 rounded-[20px] border border-line bg-white p-5">
            <h2 className="text-sm font-extrabold text-ink">رابط الدخول السري للإدارة</h2>
            <p className="text-xs leading-relaxed text-muted">
              هذا الرابط غير ظاهر في المنيو العام. احفظه في المفضلة للوصول السريع لاحقاً:
            </p>
            <div
              dir="ltr"
              className="flex items-center justify-between gap-2 rounded-[13px] border border-line bg-cream px-3 py-2"
            >
              <code className="truncate font-latin text-xs font-semibold text-fresh">
                {SECRET_ADMIN_SIGNIN_PATH}
              </code>
              <button
                type="button"
                onClick={handleCopySecret}
                className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-lg bg-ice px-2.5 py-1 text-xs font-bold text-fresh transition-colors hover:bg-fresh hover:text-white"
              >
                {copiedSecret ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>تم</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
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
