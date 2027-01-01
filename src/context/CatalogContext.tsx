import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { IRAQ_FRESH_MENU, isMultiSizePrice } from '../data/menu';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from '../firebase/config';
import {
  getNextNumericItemId,
  isSafeProductImageUrl,
  makeItemDocId,
  mergeCatalogWithOverrides,
  validateMenuItemDraft,
  type FirestoreMenuItemRecord,
  type ManagedMenuCategory,
  type ManagedMenuItem,
  type MenuItemDraft,
} from '../utils/catalog';

interface CatalogContextValue {
  publicCategories: ManagedMenuCategory[];
  adminCategories: ManagedMenuCategory[];
  loading: boolean;
  syncError: string | null;
  refreshCatalog: () => Promise<void>;
  saveMenuItem: (draft: MenuItemDraft, imageUrl?: string | null) => Promise<void>;
  uploadItemImage: (item: ManagedMenuItem, imageUrl: string) => Promise<void>;
  removeItemImage: (item: ManagedMenuItem) => Promise<void>;
  toggleItemActive: (item: ManagedMenuItem) => Promise<void>;
  deleteItemRecord: (item: ManagedMenuItem) => Promise<void>;
}

const CatalogContext = createContext<CatalogContextValue | null>(null);

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [cloudItems, setCloudItems] = useState<FirestoreMenuItemRecord[]>([]);
  const [mediaMap, setMediaMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [syncError, setSyncError] = useState<string | null>(null);

  const refreshCatalog = useCallback(async () => {
    setSyncError(null);
    try {
      const [itemsSnap, mediaSnap] = await Promise.all([
        getDocs(query(collection(db, 'menu_items'), limit(200))).catch((err) =>
          handleFirestoreError(err, OperationType.LIST, 'menu_items')
        ),
        getDocs(query(collection(db, 'product_media'), limit(200))).catch((err) =>
          handleFirestoreError(err, OperationType.LIST, 'product_media')
        ),
      ]);

      const nextItems: FirestoreMenuItemRecord[] = [];
      itemsSnap.docs.slice(0, 300).forEach((d) => {
        const data = d.data();
        if (typeof data.numericId === 'number' && typeof data.name_ar === 'string') {
          nextItems.push({
            docId: d.id,
            numericId: data.numericId,
            categoryId: Number(data.categoryId) || 1,
            name_ar: data.name_ar,
            priceType: data.priceType === 'multi' ? 'multi' : 'default',
            defaultPrice: Number(data.defaultPrice) || 0,
            mediumPrice: Number(data.mediumPrice) || 0,
            largePrice: Number(data.largePrice) || 0,
            options_ar: Array.isArray(data.options_ar)
              ? data.options_ar.filter((o): o is string => typeof o === 'string')
              : [],
            isActive: data.isActive !== false,
            hasImage: Boolean(data.hasImage),
            updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : '',
            createdAt: data.createdAt,
            updatedAt: data.updatedAt,
          });
        }
      });

      const nextMedia: Record<string, string> = {};
      mediaSnap.docs.slice(0, 300).forEach((d) => {
        const data = d.data();
        if (typeof data.imageUrl === 'string' && isSafeProductImageUrl(data.imageUrl)) {
          nextMedia[d.id] = data.imageUrl;
        }
      });

      setCloudItems(nextItems);
      setMediaMap(nextMedia);
    } catch (err) {
      // Keep default static menu usable even if offline or restricted
      const message = err instanceof Error ? err.message : 'تعذر مزامنة المنيو السحابي.';
      setSyncError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  const publicCategories = useMemo(
    () =>
      mergeCatalogWithOverrides(
        IRAQ_FRESH_MENU.categories,
        cloudItems,
        mediaMap,
        false
      ),
    [cloudItems, mediaMap]
  );

  const adminCategories = useMemo(
    () =>
      mergeCatalogWithOverrides(
        IRAQ_FRESH_MENU.categories,
        cloudItems,
        mediaMap,
        true
      ),
    [cloudItems, mediaMap]
  );

  const requireAdminUid = (): string => {
    const uid = auth.currentUser?.uid;
    if (!uid) {
      throw new Error('يجب تسجيل الدخول كمسؤول لإجراء هذا التعديل.');
    }
    return uid;
  };

  const upsertMediaDoc = useCallback(
    async (docId: string, imageUrl: string, uid: string) => {
      if (!isSafeProductImageUrl(imageUrl)) {
        throw new Error('رابط أو ملف الصورة غير صالح أو يتجاوز الحد المسموح.');
      }
      const mediaPath = `product_media/${docId}`;
      const mediaRef = doc(db, 'product_media', docId);
      try {
        const existing = await getDoc(mediaRef);
        if (existing.exists()) {
          await updateDoc(mediaRef, {
            imageUrl,
            updatedBy: uid,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(mediaRef, {
            itemId: docId,
            imageUrl,
            updatedBy: uid,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, mediaPath);
      }
    },
    []
  );

  const saveMenuItem = useCallback(
    async (draft: MenuItemDraft, imageUrl?: string | null) => {
      const uid = requireAdminUid();
      const validation = validateMenuItemDraft(draft);
      if (!validation.valid) {
        const firstError = Object.values(validation.errors)[0] || 'البيانات المدخلة غير صالحة.';
        throw new Error(firstError);
      }

      const numericId = draft.numericId ?? getNextNumericItemId(adminCategories);
      const docId = draft.docId ?? makeItemDocId(numericId);
      const cleanOptions = draft.options_ar.map((o) => o.trim()).filter(Boolean).slice(0, 10);

      const willHaveImage =
        imageUrl === null
          ? false
          : typeof imageUrl === 'string' && imageUrl.length > 0
            ? true
            : Boolean(mediaMap[docId]);

      const itemPath = `menu_items/${docId}`;
      const itemRef = doc(db, 'menu_items', docId);

      try {
        const existing = await getDoc(itemRef);
        if (existing.exists()) {
          await updateDoc(itemRef, {
            categoryId: draft.categoryId,
            name_ar: draft.name_ar.trim(),
            priceType: draft.priceType,
            defaultPrice: draft.priceType === 'default' ? Number(draft.defaultPrice) : 0,
            mediumPrice: draft.priceType === 'multi' ? Number(draft.mediumPrice) : 0,
            largePrice: draft.priceType === 'multi' ? Number(draft.largePrice) : 0,
            options_ar: cleanOptions,
            isActive: draft.isActive,
            hasImage: willHaveImage,
            updatedBy: uid,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(itemRef, {
            numericId,
            categoryId: draft.categoryId,
            name_ar: draft.name_ar.trim(),
            priceType: draft.priceType,
            defaultPrice: draft.priceType === 'default' ? Number(draft.defaultPrice) : 0,
            mediumPrice: draft.priceType === 'multi' ? Number(draft.mediumPrice) : 0,
            largePrice: draft.priceType === 'multi' ? Number(draft.largePrice) : 0,
            options_ar: cleanOptions,
            isActive: draft.isActive,
            hasImage: willHaveImage,
            updatedBy: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, itemPath);
      }

      if (typeof imageUrl === 'string' && imageUrl.length > 0) {
        await upsertMediaDoc(docId, imageUrl, uid);
      } else if (imageUrl === null && mediaMap[docId]) {
        try {
          await deleteDoc(doc(db, 'product_media', docId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `product_media/${docId}`);
        }
      }

      await refreshCatalog();
    },
    [adminCategories, mediaMap, refreshCatalog, upsertMediaDoc]
  );

  const uploadItemImage = useCallback(
    async (item: ManagedMenuItem, imageUrl: string) => {
      const uid = requireAdminUid();
      await upsertMediaDoc(item.docId, imageUrl, uid);

      // Update or create metadata record so hasImage stays in sync
      const draft: MenuItemDraft = {
        numericId: item.id,
        docId: item.docId,
        categoryId: item.categoryId,
        name_ar: item.name_ar,
        priceType: isMultiSizePrice(item.prices) ? 'multi' : 'default',
        defaultPrice: isMultiSizePrice(item.prices) ? 0 : item.prices.default,
        mediumPrice: isMultiSizePrice(item.prices) ? item.prices.medium : 0,
        largePrice: isMultiSizePrice(item.prices) ? item.prices.large : 0,
        options_ar: item.options_ar ?? [],
        isActive: item.isActive,
      };
      await saveMenuItem(draft, imageUrl);
    },
    [saveMenuItem, upsertMediaDoc]
  );

  const removeItemImage = useCallback(
    async (item: ManagedMenuItem) => {
      requireAdminUid();
      const draft: MenuItemDraft = {
        numericId: item.id,
        docId: item.docId,
        categoryId: item.categoryId,
        name_ar: item.name_ar,
        priceType: isMultiSizePrice(item.prices) ? 'multi' : 'default',
        defaultPrice: isMultiSizePrice(item.prices) ? 0 : item.prices.default,
        mediumPrice: isMultiSizePrice(item.prices) ? item.prices.medium : 0,
        largePrice: isMultiSizePrice(item.prices) ? item.prices.large : 0,
        options_ar: item.options_ar ?? [],
        isActive: item.isActive,
      };
      await saveMenuItem(draft, null);
    },
    [saveMenuItem]
  );

  const toggleItemActive = useCallback(
    async (item: ManagedMenuItem) => {
      const draft: MenuItemDraft = {
        numericId: item.id,
        docId: item.docId,
        categoryId: item.categoryId,
        name_ar: item.name_ar,
        priceType: isMultiSizePrice(item.prices) ? 'multi' : 'default',
        defaultPrice: isMultiSizePrice(item.prices) ? 0 : item.prices.default,
        mediumPrice: isMultiSizePrice(item.prices) ? item.prices.medium : 0,
        largePrice: isMultiSizePrice(item.prices) ? item.prices.large : 0,
        options_ar: item.options_ar ?? [],
        isActive: !item.isActive,
      };
      await saveMenuItem(draft);
    },
    [saveMenuItem]
  );

  const deleteItemRecord = useCallback(
    async (item: ManagedMenuItem) => {
      requireAdminUid();
      try {
        await deleteDoc(doc(db, 'menu_items', item.docId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `menu_items/${item.docId}`);
      }
      if (mediaMap[item.docId]) {
        try {
          await deleteDoc(doc(db, 'product_media', item.docId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `product_media/${item.docId}`);
        }
      }
      await refreshCatalog();
    },
    [mediaMap, refreshCatalog]
  );

  const value = useMemo<CatalogContextValue>(
    () => ({
      publicCategories,
      adminCategories,
      loading,
      syncError,
      refreshCatalog,
      saveMenuItem,
      uploadItemImage,
      removeItemImage,
      toggleItemActive,
      deleteItemRecord,
    }),
    [
      publicCategories,
      adminCategories,
      loading,
      syncError,
      refreshCatalog,
      saveMenuItem,
      uploadItemImage,
      removeItemImage,
      toggleItemActive,
      deleteItemRecord,
    ]
  );

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog(): CatalogContextValue {
  const ctx = useContext(CatalogContext);
  if (!ctx) {
    throw new Error('useCatalog must be used inside CatalogProvider');
  }
  return ctx;
}
