import test from 'node:test';
import assert from 'node:assert/strict';
import { IRAQ_FRESH_MENU } from '../data/menu';
import {
  computeDashboardStats,
  getNextNumericItemId,
  isSafeProductImageUrl,
  mergeCatalogWithOverrides,
  validateMenuItemDraft,
  type FirestoreMenuItemRecord,
} from './catalog';

test('mergeCatalogWithOverrides merges overrides, hides inactive items on public view, and attaches product photos', () => {
  const cloudItems: FirestoreMenuItemRecord[] = [
    {
      docId: 'item-1',
      numericId: 1,
      categoryId: 1,
      name_ar: 'زبادي خوخ سبيشال',
      priceType: 'default',
      defaultPrice: 52,
      mediumPrice: 0,
      largePrice: 0,
      options_ar: [],
      isActive: true,
      hasImage: true,
      updatedBy: 'admin-1',
    },
    {
      docId: 'item-2',
      numericId: 2,
      categoryId: 1,
      name_ar: 'زبادي مانجو',
      priceType: 'default',
      defaultPrice: 45,
      mediumPrice: 0,
      largePrice: 0,
      options_ar: [],
      isActive: false,
      hasImage: false,
      updatedBy: 'admin-1',
    },
    {
      docId: 'item-69',
      numericId: 69,
      categoryId: 2,
      name_ar: 'عصير رمان فريش',
      priceType: 'default',
      defaultPrice: 60,
      mediumPrice: 0,
      largePrice: 0,
      options_ar: [],
      isActive: true,
      hasImage: true,
      updatedBy: 'admin-1',
    },
  ];

  const mediaMap: Record<string, string> = {
    'item-1': 'data:image/webp;base64,UklGRh4AAABXRUJQVlA4',
    'item-69': 'https://example.com/pomegranate.jpg',
    'item-3': 'javascript:alert(1)', // Must be ignored as unsafe
  };

  const publicCats = mergeCatalogWithOverrides(IRAQ_FRESH_MENU.categories, cloudItems, mediaMap, false);
  const adminCats = mergeCatalogWithOverrides(IRAQ_FRESH_MENU.categories, cloudItems, mediaMap, true);

  // Public view hides item-2 (inactive) and includes item-69 (custom)
  const publicCat1 = publicCats.find((c) => c.id === 1)!;
  assert.equal(publicCat1.items.length, 5);
  assert.equal(publicCat1.items[0].name_ar, 'زبادي خوخ سبيشال');
  assert.equal(publicCat1.items[0].imageUrl, 'data:image/webp;base64,UklGRh4AAABXRUJQVlA4');
  assert.equal(publicCat1.items.find((i) => i.id === 3)?.imageUrl, undefined);

  const publicCat2 = publicCats.find((c) => c.id === 2)!;
  assert.equal(publicCat2.items.length, 9);
  assert.equal(publicCat2.items[8].name_ar, 'عصير رمان فريش');
  assert.equal(publicCat2.items[8].isCustom, true);

  // Admin view still sees inactive item-2
  const adminCat1 = adminCats.find((c) => c.id === 1)!;
  assert.equal(adminCat1.items.length, 6);
  assert.equal(adminCat1.items.find((i) => i.id === 2)?.isActive, false);

  assert.equal(getNextNumericItemId(adminCats), 70);

  const stats = computeDashboardStats(adminCats);
  assert.equal(stats.totalItems, 69);
  assert.equal(stats.activeItems, 68);
  assert.equal(stats.hiddenItems, 1);
  assert.equal(stats.itemsWithImages, 2);
});

test('validateMenuItemDraft enforces blueprint schema bounds', () => {
  const validDefault = validateMenuItemDraft({
    categoryId: 2,
    name_ar: 'عصير بطيخ',
    priceType: 'default',
    defaultPrice: 45,
    mediumPrice: 0,
    largePrice: 0,
    options_ar: [],
    isActive: true,
  });
  assert.equal(validDefault.valid, true);

  const invalid = validateMenuItemDraft({
    categoryId: 12,
    name_ar: 'أ',
    priceType: 'multi',
    defaultPrice: 0,
    mediumPrice: -5,
    largePrice: 0,
    options_ar: Array.from({ length: 11 }, (_, i) => `نكهة ${i}`),
    isActive: true,
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.name_ar);
  assert.ok(invalid.errors.categoryId);
  assert.ok(invalid.errors.mediumPrice);
  assert.ok(invalid.errors.largePrice);
  assert.ok(invalid.errors.options_ar);
});

test('isSafeProductImageUrl blocks javascript/svg schemes and allows https & safe raster base64', () => {
  assert.equal(isSafeProductImageUrl('https://cdn.example.com/drink.webp'), true);
  assert.equal(isSafeProductImageUrl('data:image/jpeg;base64,/9j/4AAQSkZJRg=='), true);
  assert.equal(isSafeProductImageUrl('data:image/svg+xml;base64,PHN2Zz4='), false);
  assert.equal(isSafeProductImageUrl('javascript:alert(1)'), false);
  assert.equal(isSafeProductImageUrl('http://insecure.example.com/pic.jpg'), false);
});
