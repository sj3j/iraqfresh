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
      map.set(c.id, c.name_ar);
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
        item.isActive ? `تم إخفاء "${item.name_ar}" من المنيو.` : `تم تفعيل "${item.name_ar}" في المنيو.`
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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            إدارة الأصناف والصور
          </h1>
          <p className="text-sm text-[#A1A1AA] mt-1">
            عدّل الأسعار أو ارفع صورة لكل بطاقة منتج ليظهر التحديث فوراً في المنيو العام.
          </p>
        </div>

        {canEditCatalog && (
          <button
            type="button"
            onClick={() => {
              setEditor(createEmptyEditor(selectedCategory || 1));
              setEditorError(null);
            }}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#A3E635] hover:bg-[#91D125] text-[#0D1A12] text-sm font-bold transition-colors cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة صنف جديد</span>
          </button>
        )}
      </div>

      {!canEditCatalog && (
        <div
          role="note"
          className="rounded-xl bg-zinc-500/10 border border-white/[0.1] px-4 py-3 text-xs font-medium text-zinc-300"
        >
          حسابك بدور <strong>مشاهد (Viewer)</strong> — يمكنك استعراض الأصناف والأسعار والصور بحرية دون صلاحية التعديل أو الحذف.
        </div>
      )}

      {/* Inline Feedback Toast */}
      {feedback && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-medium border ${
            feedback.type === 'success'
              ? 'bg-[#A3E635]/10 border-[#A3E635]/30 text-[#86EFAC]'
              : 'bg-red-500/10 border-red-500/30 text-red-300'
          }`}
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {feedback.text}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-current opacity-70 hover:opacity-100 cursor-pointer"
            aria-label="إغلاق الإشعار"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="rounded-2xl bg-[#1B1B20] border border-white/[0.07] p-4 space-y-3.5">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#71717A] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث باسم المشروب أو القسم أو النكهة..."
              className="w-full h-10 pr-10 pl-3 rounded-xl bg-[#121215] border border-white/[0.08] text-sm text-white placeholder:text-[#71717A] focus:outline-none focus:border-[#A3E635]/50"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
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
                onClick={() => setFilterMode(tab.id)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  filterMode === tab.id
                    ? 'bg-white text-[#121215]'
                    : 'bg-[#121215] text-[#A1A1AA] hover:text-white border border-white/[0.07]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Category Filter Scroll Row */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => setSelectedCategory(0)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              selectedCategory === 0
                ? 'bg-[#A3E635] text-[#0D1A12]'
                : 'bg-white/[0.04] text-[#A1A1AA] hover:text-white'
            }`}
          >
            كل الأقسام
          </button>
          {IRAQ_FRESH_MENU.categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                selectedCategory === cat.id
                  ? 'bg-[#A3E635] text-[#0D1A12]'
                  : 'bg-white/[0.04] text-[#A1A1AA] hover:text-white'
              }`}
            >
              {cat.name_ar}
            </button>
          ))}
        </div>
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between text-xs text-[#A1A1AA] px-1">
        <span>
          عرض <strong className="text-white tabular-nums">{flatItems.length}</strong> صنف
        </span>
        {loading && (
          <span className="inline-flex items-center gap-1.5 text-[#A3E635]">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            جاري المزامنة...
          </span>
        )}
      </div>

      {/* Items Grid */}
      {flatItems.length === 0 ? (
        <div className="rounded-2xl bg-[#1B1B20] border border-white/[0.07] py-14 px-6 text-center">
          <p className="text-base font-bold text-white">لا توجد أصناف مطابقة للبحث</p>
          <p className="text-sm text-[#A1A1AA] mt-1">
            جرّب تغيير الفلتر أو إضافة صنف جديد للقائمة.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {flatItems.map((item) => {
            const isBusy = busyItemId === item.docId;
            const categoryLabel = categoryNameById.get(item.categoryId) || '';
            const confirmingDelete = confirmDeleteDocId === item.docId;

            return (
              <article
                key={item.docId}
                className={`rounded-2xl bg-[#1B1B20] border overflow-hidden flex flex-col transition-colors ${
                  item.isActive
                    ? 'border-white/[0.07] hover:border-white/[0.14]'
                    : 'border-amber-500/25 opacity-75'
                }`}
              >
                {/* 4:3 Product Card Image Preview + Quick Upload */}
                <div className="relative aspect-[4/3] w-full bg-[#15151A] border-b border-white/[0.06] overflow-hidden group">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.name_ar}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-[#71717A] px-4 text-center">
                      <ImageIcon className="w-8 h-8 opacity-40" />
                      <span className="text-xs">لا توجد صورة للبطاقة</span>
                    </div>
                  )}

                  {/* Top status badge */}
                  <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                    {!item.isActive && (
                      <span className="px-2 py-0.5 rounded-md bg-amber-500/90 text-[#121215] text-[11px] font-bold">
                        مخفي
                      </span>
                    )}
                    {item.isCustom && (
                      <span className="px-2 py-0.5 rounded-md bg-[#A3E635]/90 text-[#0D1A12] text-[11px] font-bold">
                        جديد
                      </span>
                    )}
                  </div>

                  {/* Quick Upload / Replace / Delete Overlay */}
                  {canEditCatalog && (
                    <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-[#121215]/95 via-[#121215]/60 to-transparent flex items-center justify-between gap-2">
                      <label
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                          isBusy
                            ? 'bg-white/10 text-white/50 pointer-events-none'
                            : 'bg-[#A3E635] hover:bg-[#91D125] text-[#0D1A12]'
                        }`}
                      >
                        {isBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Upload className="w-3.5 h-3.5" />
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
                          className="p-1.5 rounded-lg bg-[#121215]/85 hover:bg-red-500/25 text-red-300 border border-white/10 transition-colors cursor-pointer disabled:opacity-40"
                          title="حذف الصورة"
                          aria-label={`حذف صورة ${item.name_ar}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-medium text-[#71717A]">{categoryLabel}</p>
                    <h3 className="text-base font-bold text-white mt-0.5 leading-snug">
                      {item.name_ar}
                    </h3>

                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                      {isMultiSizePrice(item.prices) ? (
                        <>
                          <span className="px-2 py-1 rounded-md bg-white/[0.05] text-[#E4E4E7] font-semibold tabular-nums">
                            وسط: {item.prices.medium} ج.م
                          </span>
                          <span className="px-2 py-1 rounded-md bg-white/[0.05] text-[#E4E4E7] font-semibold tabular-nums">
                            كبير: {item.prices.large} ج.م
                          </span>
                        </>
                      ) : (
                        <span className="px-2 py-1 rounded-md bg-[#A3E635]/10 text-[#A3E635] font-bold tabular-nums">
                          {item.prices.default} ج.م
                        </span>
                      )}
                    </div>

                    {item.options_ar && item.options_ar.length > 0 && (
                      <p className="text-[11px] text-[#A1A1AA] mt-2 line-clamp-1">
                        النكهات: {item.options_ar.join(' • ')}
                      </p>
                    )}
                  </div>

                  {/* Card Action Bar */}
                  {canEditCatalog && (
                    <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setEditor(createEditorFromItem(item));
                          setEditorError(null);
                        }}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] text-xs font-bold text-white transition-colors cursor-pointer disabled:opacity-40"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>تعديل</span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggleActive(item)}
                        className="inline-flex items-center justify-center gap-1 py-2 px-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] text-xs font-semibold text-[#D4D4D8] transition-colors cursor-pointer disabled:opacity-40"
                        title={item.isActive ? 'إخفاء من المنيو' : 'إظهار في المنيو'}
                      >
                        {item.isActive ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5" />
                            <span>إخفاء</span>
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5 text-[#A3E635]" />
                            <span className="text-[#A3E635]">إظهار</span>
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
                              className="py-2 px-2.5 rounded-xl bg-red-500 text-white text-xs font-bold cursor-pointer"
                            >
                              تأكيد
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteDocId(null)}
                              className="py-2 px-2 rounded-xl bg-white/[0.08] text-xs text-white cursor-pointer"
                            >
                              إلغاء
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteDocId(item.docId)}
                            className="p-2 rounded-xl bg-white/[0.04] hover:bg-red-500/15 text-[#A1A1AA] hover:text-red-300 transition-colors cursor-pointer disabled:opacity-40"
                            title={item.isCustom ? 'حذف الصنف نهائياً' : 'استعادة الإعداد الافتراضي'}
                            aria-label={
                              item.isCustom
                                ? `حذف ${item.name_ar}`
                                : `استعادة الإعداد الافتراضي لـ ${item.name_ar}`
                            }
                          >
                            {item.isCustom ? (
                              <Trash2 className="w-3.5 h-3.5" />
                            ) : (
                              <RotateCcw className="w-3.5 h-3.5" />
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

      {/* Add / Edit Item Modal */}
      {editor && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={editor.mode === 'create' ? 'إضافة صنف جديد' : 'تعديل الصنف'}
        >
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-[#1B1B20] border border-white/[0.1] shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 bg-[#1B1B20] border-b border-white/[0.08]">
              <h2 className="text-lg font-extrabold text-white">
                {editor.mode === 'create' ? 'إضافة صنف جديد' : 'تعديل الصنف'}
              </h2>
              <button
                type="button"
                onClick={() => setEditor(null)}
                className="p-1.5 rounded-lg text-[#A1A1AA] hover:text-white hover:bg-white/[0.08] cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitEditor} className="p-5 space-y-4">
              {editorError && (
                <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-3.5 py-2.5 text-xs font-medium text-red-300">
                  {editorError}
                </div>
              )}

              {/* Product Card Image Upload Area */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-[#D4D4D8]">
                  صورة بطاقة المنتج (نسبة 4:3)
                </label>

                <div className="rounded-xl bg-[#121215] border border-dashed border-white/[0.14] p-3 space-y-3">
                  {editor.imagePreview ? (
                    <div className="relative aspect-[4/3] w-full rounded-lg overflow-hidden bg-[#18181D]">
                      <img
                        src={editor.imagePreview}
                        alt="معاينة الصورة"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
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
                          className="absolute top-2 left-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/75 hover:bg-red-600 text-xs font-bold text-white transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>إزالة</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="py-6 flex flex-col items-center justify-center text-center gap-1.5 text-[#71717A]">
                      <ImageIcon className="w-7 h-7 opacity-50" />
                      <p className="text-xs">اختر صورة من جهازك (JPG / PNG / WebP)</p>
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
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#A3E635] hover:bg-[#91D125] text-[#0D1A12] text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {editorCompressing ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      <span>{editor.imagePreview ? 'رفع صورة بديلة' : 'اختيار صورة من الجهاز'}</span>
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
                      className="flex-1 h-9 px-3 rounded-lg bg-[#1B1B20] border border-white/[0.08] text-xs text-white placeholder:text-[#71717A] focus:outline-none focus:border-[#A3E635]/50"
                    />
                    <button
                      type="button"
                      onClick={handleApplyHttpsUrl}
                      className="h-9 px-3 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] text-xs font-semibold text-white cursor-pointer"
                    >
                      تطبيق
                    </button>
                  </div>
                </div>
              </div>

              {/* Item Name */}
              <div className="space-y-1.5">
                <label htmlFor="item-name-ar" className="block text-xs font-bold text-[#D4D4D8]">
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
                  className="w-full h-11 px-3.5 rounded-xl bg-[#121215] border border-white/[0.09] text-sm text-white placeholder:text-[#71717A] focus:outline-none focus:border-[#A3E635]/60"
                />
              </div>

              {/* Category */}
              <div className="space-y-1.5">
                <label htmlFor="item-category" className="block text-xs font-bold text-[#D4D4D8]">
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
                  className="w-full h-11 px-3.5 rounded-xl bg-[#121215] border border-white/[0.09] text-sm text-white focus:outline-none focus:border-[#A3E635]/60"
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
                <span className="block text-xs font-bold text-[#D4D4D8]">نظام التسعير</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setEditor((prev) => (prev ? { ...prev, priceType: 'default' } : prev))
                    }
                    className={`py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      editor.priceType === 'default'
                        ? 'bg-[#A3E635]/15 border-[#A3E635] text-[#A3E635]'
                        : 'bg-[#121215] border-white/[0.08] text-[#A1A1AA]'
                    }`}
                  >
                    سعر موحد
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setEditor((prev) => (prev ? { ...prev, priceType: 'multi' } : prev))
                    }
                    className={`py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      editor.priceType === 'multi'
                        ? 'bg-[#A3E635]/15 border-[#A3E635] text-[#A3E635]'
                        : 'bg-[#121215] border-white/[0.08] text-[#A1A1AA]'
                    }`}
                  >
                    حجمان (وسط / كبير)
                  </button>
                </div>

                {editor.priceType === 'default' ? (
                  <div className="pt-1">
                    <label
                      htmlFor="item-default-price"
                      className="block text-xs text-[#A1A1AA] mb-1"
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
                      className="w-full h-11 px-3.5 rounded-xl bg-[#121215] border border-white/[0.09] text-sm text-white focus:outline-none focus:border-[#A3E635]/60"
                    />
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div>
                      <label
                        htmlFor="item-medium-price"
                        className="block text-xs text-[#A1A1AA] mb-1"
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
                        className="w-full h-11 px-3.5 rounded-xl bg-[#121215] border border-white/[0.09] text-sm text-white focus:outline-none focus:border-[#A3E635]/60"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="item-large-price"
                        className="block text-xs text-[#A1A1AA] mb-1"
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
                        className="w-full h-11 px-3.5 rounded-xl bg-[#121215] border border-white/[0.09] text-sm text-white focus:outline-none focus:border-[#A3E635]/60"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Optional Flavor Chips */}
              <div className="space-y-1.5">
                <label htmlFor="item-options" className="block text-xs font-bold text-[#D4D4D8]">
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
                  className="w-full h-11 px-3.5 rounded-xl bg-[#121215] border border-white/[0.09] text-sm text-white placeholder:text-[#71717A] focus:outline-none focus:border-[#A3E635]/60"
                />
              </div>

              {/* Active Toggle */}
              <label className="flex items-center justify-between rounded-xl bg-[#121215] border border-white/[0.08] px-4 py-3 cursor-pointer">
                <span className="text-xs font-bold text-white">إظهار الصنف في المنيو العام</span>
                <input
                  type="checkbox"
                  checked={editor.isActive}
                  onChange={(e) =>
                    setEditor((prev) =>
                      prev ? { ...prev, isActive: e.target.checked } : prev
                    )
                  }
                  className="w-4 h-4 accent-[#A3E635]"
                />
              </label>

              {/* Footer Actions */}
              <div className="pt-2 flex items-center gap-2.5">
                <button
                  type="submit"
                  disabled={editorSaving || editorCompressing}
                  className="flex-1 h-11 rounded-xl bg-[#4ADE80] hover:bg-[#3FCF72] text-[#0D1A12] text-sm font-extrabold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {editorSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{editor.mode === 'create' ? 'إضافة الصنف' : 'حفظ التعديلات'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditor(null)}
                  className="h-11 px-5 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] text-sm font-semibold text-white transition-colors cursor-pointer"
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
