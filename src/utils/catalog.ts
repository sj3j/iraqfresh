import {
  isMultiSizePrice,
  type MenuCategory,
  type MenuItem,
} from '../data/menu';

export interface FirestoreMenuItemRecord {
  docId: string;
  numericId: number;
  categoryId: number;
  name_ar: string;
  priceType: 'default' | 'multi';
  defaultPrice: number;
  mediumPrice: number;
  largePrice: number;
  options_ar: string[];
  isActive: boolean;
  hasImage: boolean;
  updatedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ManagedMenuItem extends MenuItem {
  docId: string;
  categoryId: number;
  isActive: boolean;
  imageUrl?: string;
  isCustom?: boolean;
  hasCloudOverride?: boolean;
}

export interface ManagedMenuCategory extends Omit<MenuCategory, 'items'> {
  items: ManagedMenuItem[];
}

export interface MenuItemDraft {
  numericId?: number;
  docId?: string;
  categoryId: number;
  name_ar: string;
  priceType: 'default' | 'multi';
  defaultPrice: number;
  mediumPrice: number;
  largePrice: number;
  options_ar: string[];
  isActive: boolean;
}

export interface DashboardStats {
  totalCategories: number;
  totalItems: number;
  activeItems: number;
  hiddenItems: number;
  itemsWithImages: number;
  multiSizeItems: number;
  flavorOptionItems: number;
  averagePrice: number;
  byCategory: {
    id: number;
    name_ar: string;
    total: number;
    withImages: number;
  }[];
}

export const SECRET_ADMIN_SIGNIN_PATH = '/portal-iraq-fresh-9x7k';
export const ADMIN_DASHBOARD_PATH = '/admin/dashboard';
export const ADMIN_ITEMS_PATH = '/admin/items';

export const MAX_IMAGE_URL_LENGTH = 220000;
const SAFE_IMAGE_REGEX = /^(https:\/\/.+|data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+)$/;

export function makeItemDocId(numericId: number): string {
  return `item-${numericId}`;
}

export function isSafeProductImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (trimmed.length < 10 || trimmed.length > MAX_IMAGE_URL_LENGTH) {
    return false;
  }
  return SAFE_IMAGE_REGEX.test(trimmed);
}

export function validateMenuItemDraft(draft: MenuItemDraft): {
  valid: boolean;
  errors: Record<string, string>;
} {
  const errors: Record<string, string> = {};
  const trimmedName = draft.name_ar.trim();

  if (trimmedName.length < 2 || trimmedName.length > 80) {
    errors.name_ar = 'اسم المشروب يجب أن يكون بين حرفين و 80 حرفاً.';
  }

  if (!Number.isInteger(draft.categoryId) || draft.categoryId < 1 || draft.categoryId > 10) {
    errors.categoryId = 'يرجى اختيار قسم صحيح.';
  }

  if (draft.priceType === 'default') {
    if (!Number.isFinite(draft.defaultPrice) || draft.defaultPrice <= 0 || draft.defaultPrice > 5000) {
      errors.defaultPrice = 'السعر يجب أن يكون رقماً صحيحاً أكبر من 0 وأقل من 5000 ج.م.';
    }
  } else {
    if (!Number.isFinite(draft.mediumPrice) || draft.mediumPrice <= 0 || draft.mediumPrice > 5000) {
      errors.mediumPrice = 'سعر الحجم الوسط غير صالح.';
    }
    if (!Number.isFinite(draft.largePrice) || draft.largePrice <= 0 || draft.largePrice > 5000) {
      errors.largePrice = 'سعر الحجم الكبير غير صالح.';
    }
  }

  if (draft.options_ar.length > 10) {
    errors.options_ar = 'الحد الأقصى لعدد النكهات هو 10 نكهات.';
  } else if (draft.options_ar.some((opt) => opt.trim().length < 1 || opt.trim().length > 40)) {
    errors.options_ar = 'كل نكهة يجب أن تحتوي على نص بين 1 و 40 حرفاً.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function mergeCatalogWithOverrides(
  baseCategories: MenuCategory[],
  cloudRecords: FirestoreMenuItemRecord[],
  mediaMap: Record<string, string>,
  includeInactive: boolean
): ManagedMenuCategory[] {
  const overrideByNumericId = new Map<number, FirestoreMenuItemRecord>();
  const baseIds = new Set<number>();

  for (const rec of cloudRecords) {
    overrideByNumericId.set(rec.numericId, rec);
  }

  const categoriesMap = new Map<number, ManagedMenuCategory>();
  for (const cat of baseCategories) {
    const items: ManagedMenuItem[] = [];
    for (const item of cat.items) {
      baseIds.add(item.id);
      const override = overrideByNumericId.get(item.id);
      const docId = override?.docId ?? makeItemDocId(item.id);
      const rawImage = mediaMap[docId];
      const safeImage = rawImage && isSafeProductImageUrl(rawImage) ? rawImage : undefined;

      if (override) {
        const prices =
          override.priceType === 'multi'
            ? { medium: override.mediumPrice, large: override.largePrice }
            : { default: override.defaultPrice };

        const mergedItem: ManagedMenuItem = {
          id: override.numericId,
          docId,
          categoryId: override.categoryId,
          name_ar: override.name_ar,
          prices,
          options_ar: override.options_ar.length > 0 ? override.options_ar : undefined,
          isActive: override.isActive,
          imageUrl: safeImage,
          isCustom: false,
          hasCloudOverride: true,
        };

        // Handle category reassignment cleanly in second pass if category changed
        if (override.categoryId === cat.id) {
          if (includeInactive || mergedItem.isActive) {
            items.push(mergedItem);
          }
        }
      } else {
        items.push({
          ...item,
          docId,
          categoryId: cat.id,
          isActive: true,
          imageUrl: safeImage,
          isCustom: false,
          hasCloudOverride: false,
        });
      }
    }

    categoriesMap.set(cat.id, {
      ...cat,
      items,
    });
  }

  // Add reassigned base items and brand-new custom cloud items
  for (const rec of cloudRecords) {
    const isBase = baseIds.has(rec.numericId);
    const originalBaseCat = isBase
      ? baseCategories.find((c) => c.items.some((i) => i.id === rec.numericId))?.id
      : undefined;

    if (isBase && originalBaseCat === rec.categoryId) {
      continue;
    }

    const targetCategory = categoriesMap.get(rec.categoryId);
    if (!targetCategory) continue;
    if (!includeInactive && !rec.isActive) continue;

    const rawImage = mediaMap[rec.docId];
    const safeImage = rawImage && isSafeProductImageUrl(rawImage) ? rawImage : undefined;
    const prices =
      rec.priceType === 'multi'
        ? { medium: rec.mediumPrice, large: rec.largePrice }
        : { default: rec.defaultPrice };

    targetCategory.items.push({
      id: rec.numericId,
      docId: rec.docId,
      categoryId: rec.categoryId,
      name_ar: rec.name_ar,
      prices,
      options_ar: rec.options_ar.length > 0 ? rec.options_ar : undefined,
      isActive: rec.isActive,
      imageUrl: safeImage,
      isCustom: !isBase,
      hasCloudOverride: true,
    });
  }

  return Array.from(categoriesMap.values());
}

export function getNextNumericItemId(categories: ManagedMenuCategory[]): number {
  let maxId = 68;
  for (const cat of categories) {
    for (const item of cat.items) {
      if (item.id > maxId) maxId = item.id;
    }
  }
  return maxId + 1;
}

export function computeDashboardStats(categories: ManagedMenuCategory[]): DashboardStats {
  let totalItems = 0;
  let activeItems = 0;
  let hiddenItems = 0;
  let itemsWithImages = 0;
  let multiSizeItems = 0;
  let flavorOptionItems = 0;
  let priceSum = 0;

  const byCategory = categories.map((cat) => {
    let withImages = 0;
    for (const item of cat.items) {
      totalItems++;
      if (item.isActive) activeItems++;
      else hiddenItems++;

      if (item.imageUrl) {
        itemsWithImages++;
        withImages++;
      }

      if (isMultiSizePrice(item.prices)) {
        multiSizeItems++;
        priceSum += (item.prices.medium + item.prices.large) / 2;
      } else {
        priceSum += item.prices.default;
      }

      if (item.options_ar && item.options_ar.length > 0) {
        flavorOptionItems++;
      }
    }

    return {
      id: cat.id,
      name_ar: cat.name_ar,
      total: cat.items.length,
      withImages,
    };
  });

  return {
    totalCategories: categories.length,
    totalItems,
    activeItems,
    hiddenItems,
    itemsWithImages,
    multiSizeItems,
    flavorOptionItems,
    averagePrice: totalItems > 0 ? Math.round(priceSum / totalItems) : 0,
    byCategory,
  };
}
