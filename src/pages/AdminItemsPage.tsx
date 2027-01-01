import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { IRAQ_FRESH_MENU, isMultiSizePrice } from '../data/menu';
import { DrinkThumbnail } from '../components/DrinkThumbnail';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import {
  isSafeProductImageUrl,
  validateMenuItemDraft,
  type ManagedMenuItem,
  type MenuItemDraft,
} from '../utils/catalog';
import { compressProductImageFile } from '../utils/imageUpload';

type FilterMode = 'all' | 'with-image' | 'no-image' | 'hidden';

interface EditorState {
  mode: 'create' | 'edit';
  numericId?: number;
  docId?: string;
  categoryId: number;
  name_ar: string;
  priceType: 'default' | 'multi';
  defaultPrice: string;
  mediumPrice: string;
  largePrice: string;
  optionsText: string;
  isActive: boolean;
  imagePreview: string | null;
  imageChanged: boolean;
  imageUrlInput: string;
}

function createEmptyEditor(defaultCategoryId: number): EditorState {
  return {
    mode: 'create',
    categoryId: defaultCategoryId,
    name_ar: '',
    priceType: 'default',
    defaultPrice: '40',
    mediumPrice: '50',
    largePrice: '65',
    optionsText: '',
    isActive: true,
    imagePreview: null,
    imageChanged: false,
    imageUrlInput: '',
  };
}

function createEditorFromItem(item: ManagedMenuItem): EditorState {
  if (isMultiSizePrice(item.prices)) {
    return {
      mode: 'edit',
      numericId: item.id,
      docId: item.docId,
      categoryId: item.categoryId,
      name_ar: item.name_ar,
      priceType: 'multi',
      defaultPrice: '40',
      mediumPrice: String(item.prices.medium),
      largePrice: String(item.prices.large),
      optionsText: (item.options_ar ?? []).join('، '),
      isActive: item.isActive,
      imagePreview: item.imageUrl ?? null,
      imageChanged: false,
      imageUrlInput:
        item.imageUrl && item.imageUrl.startsWith('https://') ? item.imageUrl : '',
    };
  }
  return {
    mode: 'edit',
    numericId: item.id,
    docId: item.docId,
    categoryId: item.categoryId,
    name_ar: item.name_ar,
    priceType: 'default',
    defaultPrice: String(item.prices.default),
    mediumPrice: '50',
    largePrice: '65',
    optionsText: (item.options_ar ?? []).join('، '),
    isActive: item.isActive,
    imagePreview: item.imageUrl ?? null,
    imageChanged: false,
    imageUrlInput:
      item.imageUrl && item.imageUrl.startsWith('https://') ? item.imageUrl : '',
  };
}

export function AdminItemsPage() {
  const { canEditCatalog, canDeleteCatalog } = useAuth();
  const {
    adminCategories,
    loading,
    saveMenuItem,
    uploadItemImage,
    removeItemImage,
    toggleItemActive,
    deleteItemRecord,
  } = useCatalog();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialCat = Number(searchParams.get('category')) || 0;
  const [selectedCategory, setSelectedCategory] = useState<number>(initialCat);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');

  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [confirmDeleteDocId, setConfirmDeleteDocId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const [editor, setEditor] = useState<EditorState | null>(null);
  const [editorSaving, setEditorSaving] = useState(false);
  const [editorCompressing, setEditorCompressing] = useState(false);
  const [editorError, setEditorError] = useState<string | null>(null);
  const modalFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      if (canEditCatalog) {
        const catId = Number(searchParams.get('category')) || 1;
        setEditor(createEmptyEditor(catId));
        setEditorError(null);
      }
      const next = new URLSearchParams(searchParams);
      next.delete('new');
      setSearchParams(next, { replace: true });
    }
  }, [canEditCatalog, searchParams, setSearchParams]);

  const showFeedback = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  };

  const categoryNameById = useMemo(() => {
    const map = new Map<number, string>();
    for (const c of IRAQ_FRESH_MENU.categories) {
      map.set(c.id, c.name_ar.replace(/^قسم /, ''));
    }
    return map;
  }, []);

  const flatItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list: ManagedMenuItem[] = [];

    for (const cat of adminCategories) {
      if (selectedCategory !== 0 && cat.id !== selectedCategory) continue;
      for (const item of cat.items) {
        if (filterMode === 'with-image' && !item.imageUrl) continue;
        if (filterMode === 'no-image' && item.imageUrl) continue;
        if (filterMode === 'hidden' && item.isActive) continue;

        if (q) {
          const matchesName = item.name_ar.toLowerCase().includes(q);
          const matchesCat = cat.name_ar.toLowerCase().includes(q);
          const matchesOpt = item.options_ar?.some((o) => o.toLowerCase().includes(q));
          if (!matchesName && !matchesCat && !matchesOpt) continue;
        }

        list.push(item);
      }
    }

    return list;
  }, [adminCategories, selectedCategory, filterMode, searchQuery]);

  const handleQuickImageUpload = async (
    item: ManagedMenuItem,
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setBusyItemId(item.docId);
    try {
      const compressed = await compressProductImageFile(file);
      await uploadItemImage(item, compressed);
      showFeedback('success', `تم رفع صورة "${item.name_ar}" بنجاح.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر رفع الصورة.';
      showFeedback('error', msg);
    } finally {
      setBusyItemId(null);
    }
  };

  const handleRemoveImage = async (item: ManagedMenuItem) => {
    setBusyItemId(item.docId);
    try {
      await removeItemImage(item);
      showFeedback('success', `تم حذف صورة "${item.name_ar}".`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر حذف الصورة.';
      showFeedback('error', msg);
    } finally {
      setBusyItemId(null);
    }
  };

  const handleToggleActive = async (item: ManagedMenuItem) => {
    setBusyItemId(item.docId);
    try {
      await toggleItemActive(item);
      showFeedback(
        'success',
        item.isActive
          ? `تم إخفاء "${item.name_ar}" من المنيو.`
          : `تم تفعيل "${item.name_ar}" في المنيو.`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر تحديث حالة الصنف.';
      showFeedback('error', msg);
    } finally {
      setBusyItemId(null);
    }
  };

  const handleDeleteRecord = async (item: ManagedMenuItem) => {
    setBusyItemId(item.docId);
    setConfirmDeleteDocId(null);
    try {
      await deleteItemRecord(item);
      showFeedback(
        'success',
        item.isCustom
          ? `تم حذف الصنف "${item.name_ar}" نهائياً.`
          : `تمت استعادة الإعدادات الافتراضية لصنف "${item.name_ar}".`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر حذف الصنف.';
      showFeedback('error', msg);
    } finally {
      setBusyItemId(null);
    }
  };

  const handleModalFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !editor) return;

    setEditorError(null);
    setEditorCompressing(true);
    try {
      const compressed = await compressProductImageFile(file);
      setEditor((prev) =>
        prev
          ? {
              ...prev,
              imagePreview: compressed,
              imageChanged: true,
              imageUrlInput: '',
            }
          : prev
      );
    } catch (err) {
      setEditorError(err instanceof Error ? err.message : 'تعذر معالجة الصورة.');
    } finally {
      setEditorCompressing(false);
    }
  };

  const handleApplyHttpsUrl = () => {
    if (!editor) return;
    const trimmed = editor.imageUrlInput.trim();
    if (!trimmed) {
      setEditorError('يرجى لصق رابط صورة يبدأ بـ https://');
      return;
    }
    if (!trimmed.startsWith('https://') || !isSafeProductImageUrl(trimmed)) {
      setEditorError('رابط الصورة غير صالح. يجب أن يبدأ بـ https://');
      return;
    }
    setEditorError(null);
    setEditor((prev) =>
      prev
        ? {
            ...prev,
            imagePreview: trimmed,
            imageChanged: true,
          }
        : prev
    );
  };

  const handleSubmitEditor = async (e: FormEvent) => {
    e.preventDefault();
    if (!editor) return;

    const options = editor.optionsText
      .split(/[،,]/)
      .map((s) => s.trim())
      .filter(Boolean);

    const draft: MenuItemDraft = {
      numericId: editor.numericId,
      docId: editor.docId,
      categoryId: editor.categoryId,
      name_ar: editor.name_ar.trim(),
      priceType: editor.priceType,
      defaultPrice: Number(editor.defaultPrice) || 0,
      mediumPrice: Number(editor.mediumPrice) || 0,
      largePrice: Number(editor.largePrice) || 0,
      options_ar: options,
      isActive: editor.isActive,
    };

    const validation = validateMenuItemDraft(draft);
    if (!validation.valid) {
      setEditorError(Object.values(validation.errors)[0] || 'يرجى مراجعة الحقول المدخلة.');
      return;
    }

    setEditorSaving(true);
    setEditorError(null);
    try {
      const imageArg = editor.imageChanged ? editor.imagePreview : undefined;
      await saveMenuItem(draft, imageArg);
      showFeedback(
        'success',
        editor.mode === 'create'
          ? `تمت إضافة "${draft.name_ar}" إلى المنيو.`
          : `تم حفظ تعديلات "${draft.name_ar}".`
      );
      setEditor(null);
    } catch (err) {
      setEditorError(err instanceof Error ? err.message : 'تعذر حفظ التغييرات.');
    } finally {
      setEditorSaving(false);
    }
  };

  return (
    <div className="space-y-6" data-testid="admin-items-page">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            إدارة الأصناف والصور
          </h1>
          <p className="mt-1 text-sm text-muted">
            عدّل الأسعار أو ارفع صورة لكل مشروب ليظهر التحديث فوراً في منيو العملاء.
          </p>
        </div>

        {canEditCatalog && (
          <button
            type="button"
            onClick={() => {
              setEditor(createEmptyEditor(selectedCategory || 1));
              setEditorError(null);
            }}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-[13px] bg-fresh px-4 text-sm font-bold text-white whitespace-nowrap transition-colors hover:bg-ink"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>إضافة صنف جديد</span>
          </button>
        )}
      </div>

      {!canEditCatalog && (
        <div
          role="note"
          className="rounded-2xl border border-line bg-white px-4 py-3 text-xs font-medium text-muted"
        >
          حسابك بدور <strong className="text-ink">مشاهد (Viewer)</strong> — يمكنك استعراض
          الأصناف والأسعار والصور بحرية دون صلاحية التعديل أو الحذف.
        </div>
      )}

      {/* Inline Feedback Toast */}
      {feedback && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm font-semibold ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-berry/25 bg-berry/[0.07] text-berry'
          }`}
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            {feedback.text}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="rounded-lg p-1 text-current opacity-70 hover:opacity-100"
            aria-label="إغلاق الإشعار"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="space-y-3.5 rounded-[20px] border border-line bg-white p-4">
        <div className="flex flex-col gap-3 md:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-fresh"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث باسم المشروب أو القسم أو النكهة..."
              className="h-11 w-full rounded-[13px] border border-line bg-cream pr-10 pl-3 text-sm text-ink placeholder:text-muted transition-colors focus:border-fresh focus:bg-white"
            />
          </div>

          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
            {(
              [
                { id: 'all', label: 'الكل' },
                { id: 'with-image', label: 'بصورة' },
                { id: 'no-image', label: 'بدون صورة' },
                { id: 'hidden', label: 'مخفي' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={filterMode === tab.id}
                onClick={() => setFilterMode(tab.id)}
                className={`min-h-11 shrink-0 rounded-[13px] border px-3.5 text-xs font-bold whitespace-nowrap transition-colors ${
                  filterMode === tab.id
                    ? 'border-fresh bg-fresh text-white'
                    : 'border-line bg-cream text-fresh hover:border-fresh'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Category Filter Scroll Row (mirrors storefront CategoryBar) */}
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
          <button
            type="button"
            aria-pressed={selectedCategory === 0}
            onClick={() => setSelectedCategory(0)}
            className={`min-h-10 shrink-0 rounded-[12px] border px-3.5 text-xs font-bold whitespace-nowrap transition-colors ${
              selectedCategory === 0
                ? 'border-fresh bg-fresh text-white'
                : 'border-line bg-white text-fresh hover:border-fresh'
            }`}
          >
            كل الأقسام
          </button>
          {IRAQ_FRESH_MENU.categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              aria-pressed={selectedCategory === cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`min-h-10 shrink-0 rounded-[12px] border px-3.5 text-xs font-bold whitespace-nowrap transition-colors ${
                selectedCategory === cat.id
                  ? 'border-fresh bg-fresh text-white'
                  : 'border-line bg-white text-fresh hover:border-fresh'
              }`}
            >
              {cat.name_ar.replace(/^قسم /, '')}
            </button>
          ))}
        </div>
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between px-1 text-xs font-semibold text-muted">
        <span>
          عرض <strong className="font-extrabold text-ink tabular-nums">{flatItems.length}</strong>{' '}
          صنف
        </span>
        {loading && (
          <span className="inline-flex items-center gap-1.5 text-fresh">
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            <span>جاري المزامنة...</span>
          </span>
        )}
      </div>

      {/* Items Grid */}
      {flatItems.length === 0 ? (
        <div className="rounded-[20px] border border-line bg-white px-6 py-14 text-center">
          <p className="text-base font-extrabold text-ink">لا توجد أصناف مطابقة للبحث</p>
          <p className="mt-1 text-sm text-muted">
            جرّب تغيير الفلتر أو إضافة صنف جديد للقائمة.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {flatItems.map((item) => {
            const isBusy = busyItemId === item.docId;
            const categoryLabel = categoryNameById.get(item.categoryId) || '';
            const confirmingDelete = confirmDeleteDocId === item.docId;

            return (
              <article
                key={item.docId}
                className={`flex flex-col overflow-hidden rounded-[20px] border bg-white transition-colors ${
                  item.isActive
                    ? 'border-line hover:border-edge'
                    : 'border-amber-300 bg-amber-50/35'
                }`}
              >
                {/* Product Visual Preview (Photo or live Customer DrinkThumbnail) */}
                <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-line bg-cream">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.name_ar}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 px-4 pb-8 text-center">
                      <div className="scale-125">
                        <DrinkThumbnail item={item} />
                      </div>
                      <span className="text-xs font-semibold text-muted">
                        أيقونة المنيو الافتراضية
                      </span>
                    </div>
                  )}

                  {/* Quick Upload / Replace / Delete Overlay */}
                  {canEditCatalog && (
                    <div
                      className={`absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 p-2.5 ${
                        item.imageUrl
                          ? 'bg-gradient-to-t from-ink/85 via-ink/45 to-transparent'
                          : 'border-t border-line/70 bg-white/90'
                      }`}
                    >
                      <label
                        className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-[11px] px-3 py-1.5 text-xs font-bold transition-colors ${
                          isBusy
                            ? 'pointer-events-none bg-line text-muted'
                            : item.imageUrl
                              ? 'bg-white text-fresh hover:bg-ice'
                              : 'bg-ice text-fresh hover:bg-fresh hover:text-white'
                        }`}
                      >
                        {isBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>{item.imageUrl ? 'تغيير الصورة' : 'رفع صورة'}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="sr-only"
                          disabled={isBusy}
                          onChange={(e) => handleQuickImageUpload(item, e)}
                        />
                      </label>

                      {item.imageUrl && canDeleteCatalog && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleRemoveImage(item)}
                          className="grid h-9 w-9 place-items-center rounded-[11px] bg-white/90 text-berry transition-colors hover:bg-berry hover:text-white disabled:opacity-40"
                          title="حذف الصورة"
                          aria-label={`حذف صورة ${item.name_ar}`}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-muted">
                      <span>{categoryLabel}</span>
                      {!item.isActive && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-bold text-amber-800">مخفي</span>
                        </>
                      )}
                      {item.isCustom && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-bold text-fresh">مضاف يدوياً</span>
                        </>
                      )}
                    </div>

                    <h3 className="mt-1 text-base font-extrabold leading-snug text-ink">
                      {item.name_ar}
                    </h3>

                    <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm tabular-nums">
                      {isMultiSizePrice(item.prices) ? (
                        <>
                          <span className="font-extrabold text-fresh">
                            <span className="ml-1 text-xs font-semibold text-muted">وسط</span>
                            {item.prices.medium}
                            <span className="mr-0.5 text-xs font-semibold text-muted">ج.م</span>
                          </span>
                          <span aria-hidden="true" className="text-line">
                            |
                          </span>
                          <span className="font-extrabold text-fresh">
                            <span className="ml-1 text-xs font-semibold text-muted">كبير</span>
                            {item.prices.large}
                            <span className="mr-0.5 text-xs font-semibold text-muted">ج.م</span>
                          </span>
                        </>
                      ) : (
                        <span className="font-extrabold text-fresh">
                          {item.prices.default}
                          <span className="mr-1 text-xs font-semibold text-muted">ج.م</span>
                        </span>
                      )}
                    </div>

                    {item.options_ar && item.options_ar.length > 0 && (
                      <p className="mt-2 line-clamp-1 text-xs text-muted">
                        النكهات: {item.options_ar.join(' · ')}
                      </p>
                    )}
                  </div>

                  {/* Card Action Bar */}
                  {canEditCatalog && (
                    <div className="flex items-center justify-between gap-2 border-t border-line pt-3">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setEditor(createEditorFromItem(item));
                          setEditorError(null);
                        }}
                        className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-[12px] bg-ice px-3 text-xs font-extrabold text-fresh transition-colors hover:bg-fresh hover:text-white disabled:opacity-40"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>تعديل</span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggleActive(item)}
                        className="inline-flex min-h-10 items-center justify-center gap-1 rounded-[12px] border border-line bg-white px-3 text-xs font-bold text-muted transition-colors hover:border-fresh hover:text-fresh disabled:opacity-40"
                        title={item.isActive ? 'إخفاء من المنيو' : 'إظهار في المنيو'}
                      >
                        {item.isActive ? (
                          <>
                            <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>إخفاء</span>
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5 text-fresh" aria-hidden="true" />
                            <span className="text-fresh">إظهار</span>
                          </>
                        )}
                      </button>

                      {canDeleteCatalog &&
                        (item.isCustom || item.hasCloudOverride) &&
                        (confirmingDelete ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDeleteRecord(item)}
                              className="min-h-10 rounded-[12px] bg-berry px-2.5 text-xs font-bold text-white"
                            >
                              تأكيد
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteDocId(null)}
                              className="min-h-10 rounded-[12px] border border-line bg-white px-2.5 text-xs font-bold text-muted"
                            >
                              إلغاء
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteDocId(item.docId)}
                            className="grid h-10 w-10 place-items-center rounded-[12px] border border-line bg-white text-muted transition-colors hover:border-berry/40 hover:bg-berry/[0.08] hover:text-berry disabled:opacity-40"
                            title={
                              item.isCustom ? 'حذف الصنف نهائياً' : 'استعادة الإعداد الافتراضي'
                            }
                            aria-label={
                              item.isCustom
                                ? `حذف ${item.name_ar}`
                                : `استعادة الإعداد الافتراضي لـ ${item.name_ar}`
                            }
                          >
                            {item.isCustom ? (
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <RotateCcw className="h-4 w-4" aria-hidden="true" />
                            )}
                          </button>
                        ))}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add / Edit Item Modal (Light Storefront Dialog Language) */}
      {editor && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={editor.mode === 'create' ? 'إضافة صنف جديد' : 'تعديل الصنف'}
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-line bg-white text-ink shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-white px-5 py-4">
              <h2 className="text-lg font-extrabold text-ink">
                {editor.mode === 'create' ? 'إضافة صنف جديد' : 'تعديل الصنف'}
              </h2>
              <button
                type="button"
                onClick={() => setEditor(null)}
                className="grid h-10 w-10 place-items-center rounded-xl text-muted transition-colors hover:bg-ice hover:text-fresh"
                aria-label="إغلاق"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSubmitEditor} className="space-y-4 p-5">
              {editorError && (
                <div
                  role="alert"
                  className="rounded-xl border border-berry/25 bg-berry/[0.06] px-3.5 py-2.5 text-xs font-semibold text-berry"
                >
                  {editorError}
                </div>
              )}

              {/* Product Card Image Upload Area */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-ink">
                  صورة بطاقة المنتج (نسبة 4:3)
                </label>

                <div className="space-y-3 rounded-2xl border border-dashed border-edge bg-cream p-3.5">
                  {editor.imagePreview ? (
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-white">
                      <img
                        src={editor.imagePreview}
                        alt="معاينة الصورة"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                      {(canDeleteCatalog || editor.mode === 'create') && (
                        <button
                          type="button"
                          onClick={() =>
                            setEditor((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    imagePreview: null,
                                    imageChanged: true,
                                    imageUrlInput: '',
                                  }
                                : prev
                            )
                          }
                          className="absolute top-2 left-2 inline-flex min-h-9 items-center gap-1 rounded-lg bg-berry px-2.5 py-1 text-xs font-bold text-white transition-colors hover:bg-ink"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>إزالة</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center gap-1.5 py-5 text-center text-muted">
                      <ImageIcon className="h-7 w-7 text-edge" aria-hidden="true" />
                      <p className="text-xs font-medium">
                        اختر صورة من جهازك (JPG / PNG / WebP)
                      </p>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={modalFileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      onChange={handleModalFileChange}
                    />
                    <button
                      type="button"
                      disabled={editorCompressing}
                      onClick={() => modalFileInputRef.current?.click()}
                      className="inline-flex min-h-10 items-center gap-2 rounded-[12px] bg-fresh px-3.5 text-xs font-bold text-white transition-colors hover:bg-ink disabled:opacity-50"
                    >
                      {editorCompressing ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>
                        {editor.imagePreview ? 'رفع صورة بديلة' : 'اختيار صورة من الجهاز'}
                      </span>
                    </button>
                  </div>

                  {/* Optional HTTPS URL input */}
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="url"
                      dir="ltr"
                      value={editor.imageUrlInput}
                      onChange={(e) =>
                        setEditor((prev) =>
                          prev ? { ...prev, imageUrlInput: e.target.value } : prev
                        )
                      }
                      placeholder="https://... (أو الصق رابط صورة مباشر)"
                      className="h-10 flex-1 rounded-xl border border-line bg-white px-3 text-xs text-ink placeholder:text-muted focus:border-fresh"
                    />
                    <button
                      type="button"
                      onClick={handleApplyHttpsUrl}
                      className="h-10 rounded-xl bg-ice px-3.5 text-xs font-bold text-fresh transition-colors hover:bg-fresh hover:text-white"
                    >
                      تطبيق
                    </button>
                  </div>
                </div>
              </div>

              {/* Item Name */}
              <div className="space-y-1.5">
                <label htmlFor="item-name-ar" className="block text-xs font-bold text-ink">
                  اسم الصنف (بالعربية)
                </label>
                <input
                  id="item-name-ar"
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={editor.name_ar}
                  onChange={(e) =>
                    setEditor((prev) => (prev ? { ...prev, name_ar: e.target.value } : prev))
                  }
                  placeholder="مثال: عصير مانجو فريش"
                  className="h-11 w-full rounded-[13px] border border-line bg-cream px-3.5 text-sm text-ink placeholder:text-muted focus:border-fresh focus:bg-white"
                />
              </div>

              {/* Category */}
              <div className="space-y-1.5">
                <label htmlFor="item-category" className="block text-xs font-bold text-ink">
                  القسم
                </label>
                <select
                  id="item-category"
                  value={editor.categoryId}
                  onChange={(e) =>
                    setEditor((prev) =>
                      prev ? { ...prev, categoryId: Number(e.target.value) } : prev
                    )
                  }
                  className="h-11 w-full rounded-[13px] border border-line bg-cream px-3.5 text-sm font-semibold text-ink focus:border-fresh focus:bg-white"
                >
                  {IRAQ_FRESH_MENU.categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name_ar}
                    </option>
                  ))}
                </select>
              </div>

              {/* Pricing Mode */}
              <div className="space-y-2">
                <span className="block text-xs font-bold text-ink">نظام التسعير</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    aria-pressed={editor.priceType === 'default'}
                    onClick={() =>
                      setEditor((prev) => (prev ? { ...prev, priceType: 'default' } : prev))
                    }
                    className={`min-h-11 rounded-[13px] border text-xs font-bold transition-colors ${
                      editor.priceType === 'default'
                        ? 'border-fresh bg-ice text-fresh inset-ring-1 inset-ring-fresh'
                        : 'border-line bg-white text-muted hover:border-fresh'
                    }`}
                  >
                    سعر موحد
                  </button>
                  <button
                    type="button"
                    aria-pressed={editor.priceType === 'multi'}
                    onClick={() =>
                      setEditor((prev) => (prev ? { ...prev, priceType: 'multi' } : prev))
                    }
                    className={`min-h-11 rounded-[13px] border text-xs font-bold transition-colors ${
                      editor.priceType === 'multi'
                        ? 'border-fresh bg-ice text-fresh inset-ring-1 inset-ring-fresh'
                        : 'border-line bg-white text-muted hover:border-fresh'
                    }`}
                  >
                    حجمان (وسط / كبير)
                  </button>
                </div>

                {editor.priceType === 'default' ? (
                  <div className="pt-1">
                    <label
                      htmlFor="item-default-price"
                      className="mb-1 block text-xs font-semibold text-muted"
                    >
                      السعر (ج.م)
                    </label>
                    <input
                      id="item-default-price"
                      type="number"
                      min={1}
                      max={5000}
                      required
                      value={editor.defaultPrice}
                      onChange={(e) =>
                        setEditor((prev) =>
                          prev ? { ...prev, defaultPrice: e.target.value } : prev
                        )
                      }
                      className="h-11 w-full rounded-[13px] border border-line bg-cream px-3.5 text-sm font-bold text-ink tabular-nums focus:border-fresh focus:bg-white"
                    />
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div>
                      <label
                        htmlFor="item-medium-price"
                        className="mb-1 block text-xs font-semibold text-muted"
                      >
                        سعر الوسط (ج.م)
                      </label>
                      <input
                        id="item-medium-price"
                        type="number"
                        min={1}
                        max={5000}
                        required
                        value={editor.mediumPrice}
                        onChange={(e) =>
                          setEditor((prev) =>
                            prev ? { ...prev, mediumPrice: e.target.value } : prev
                          )
                        }
                        className="h-11 w-full rounded-[13px] border border-line bg-cream px-3.5 text-sm font-bold text-ink tabular-nums focus:border-fresh focus:bg-white"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="item-large-price"
                        className="mb-1 block text-xs font-semibold text-muted"
                      >
                        سعر الكبير (ج.م)
                      </label>
                      <input
                        id="item-large-price"
                        type="number"
                        min={1}
                        max={5000}
                        required
                        value={editor.largePrice}
                        onChange={(e) =>
                          setEditor((prev) =>
                            prev ? { ...prev, largePrice: e.target.value } : prev
                          )
                        }
                        className="h-11 w-full rounded-[13px] border border-line bg-cream px-3.5 text-sm font-bold text-ink tabular-nums focus:border-fresh focus:bg-white"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Optional Flavor Chips */}
              <div className="space-y-1.5">
                <label htmlFor="item-options" className="block text-xs font-bold text-ink">
                  النكهات الاختيارية (اختياري — افصل بينها بفاصلة)
                </label>
                <input
                  id="item-options"
                  type="text"
                  value={editor.optionsText}
                  onChange={(e) =>
                    setEditor((prev) =>
                      prev ? { ...prev, optionsText: e.target.value } : prev
                    )
                  }
                  placeholder="مثال: خوخ، تفاح، مانجو"
                  className="h-11 w-full rounded-[13px] border border-line bg-cream px-3.5 text-sm text-ink placeholder:text-muted focus:border-fresh focus:bg-white"
                />
              </div>

              {/* Active Toggle */}
              <label className="flex cursor-pointer items-center justify-between rounded-[13px] border border-line bg-cream px-4 py-3">
                <span className="text-xs font-bold text-ink">إظهار الصنف في منيو العملاء</span>
                <input
                  type="checkbox"
                  checked={editor.isActive}
                  onChange={(e) =>
                    setEditor((prev) =>
                      prev ? { ...prev, isActive: e.target.checked } : prev
                    )
                  }
                  className="h-4 w-4 accent-fresh"
                />
              </label>

              {/* Footer Actions */}
              <div className="flex items-center gap-2.5 pt-2">
                <button
                  type="submit"
                  disabled={editorSaving || editorCompressing}
                  className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-[14px] bg-fresh text-sm font-extrabold text-white transition-colors hover:bg-ink disabled:opacity-50"
                >
                  {editorSaving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  <span>{editor.mode === 'create' ? 'إضافة الصنف' : 'حفظ التعديلات'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditor(null)}
                  className="min-h-12 rounded-[14px] border border-line bg-white px-5 text-sm font-bold text-muted transition-colors hover:border-fresh hover:text-fresh"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
