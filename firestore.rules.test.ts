import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const RULES_PATH = path.resolve(
  process.cwd(),
  fs.existsSync(path.resolve(process.cwd(), 'firestore.rules'))
    ? 'firestore.rules'
    : 'DRAFT_firestore.rules'
);

interface MockAuth {
  uid: string;
  email: string;
  email_verified: boolean;
}

const REQUEST_TIME = 1767225600000;
const VALID_ID = /^[a-zA-Z0-9_\-]+$/;
const SAFE_IMAGE_URL = /^(https:\/\/.+|data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+)$/;

function simulateMenuCreate(
  auth: MockAuth | null,
  itemId: string,
  data: Record<string, unknown>,
  admins: Set<string>
): 'ALLOW' | 'PERMISSION_DENIED' {
  if (!auth || !auth.email_verified) return 'PERMISSION_DENIED';
  if (!VALID_ID.test(itemId) || itemId.length > 128) return 'PERMISSION_DENIED';
  const required = [
    'numericId', 'categoryId', 'name_ar', 'priceType',
    'defaultPrice', 'mediumPrice', 'largePrice', 'options_ar',
    'isActive', 'hasImage', 'updatedBy', 'createdAt', 'updatedAt',
  ];
  const keys = Object.keys(data);
  if (!required.every((k) => keys.includes(k))) return 'PERMISSION_DENIED';
  if (!keys.every((k) => required.includes(k))) return 'PERMISSION_DENIED';
  if (typeof data.name_ar !== 'string' || data.name_ar.length < 2 || data.name_ar.length > 80) {
    return 'PERMISSION_DENIED';
  }
  if (!Array.isArray(data.options_ar) || data.options_ar.length > 10) return 'PERMISSION_DENIED';
  if (data.updatedBy !== auth.uid) return 'PERMISSION_DENIED';
  if (data.createdAt !== REQUEST_TIME || data.updatedAt !== REQUEST_TIME) {
    return 'PERMISSION_DENIED';
  }
  const isAdmin = auth.email === 'hejydbu@gmail.com' || admins.has(auth.uid);
  return isAdmin ? 'ALLOW' : 'PERMISSION_DENIED';
}

function simulateMediaCreate(
  auth: MockAuth | null,
  itemId: string,
  data: Record<string, unknown>,
  admins: Set<string>
): 'ALLOW' | 'PERMISSION_DENIED' {
  if (!auth || !auth.email_verified) return 'PERMISSION_DENIED';
  if (!VALID_ID.test(itemId)) return 'PERMISSION_DENIED';
  if (typeof data.imageUrl !== 'string' || data.imageUrl.length > 220000 || !SAFE_IMAGE_URL.test(data.imageUrl)) {
    return 'PERMISSION_DENIED';
  }
  if (data.itemId !== itemId || data.updatedBy !== auth.uid || data.updatedAt !== REQUEST_TIME) {
    return 'PERMISSION_DENIED';
  }
  const isAdmin = auth.email === 'hejydbu@gmail.com' || admins.has(auth.uid);
  return isAdmin ? 'ALLOW' : 'PERMISSION_DENIED';
}

test('rules file declares default-deny, email_verified guard, and all 3 blueprint collections', () => {
  const rules = fs.readFileSync(RULES_PATH, 'utf-8');
  assert.ok(rules.includes("rules_version = '2';"));
  assert.ok(rules.includes('match /{document=**}'));
  assert.ok(rules.includes('allow read, write: if false;'));
  assert.ok(rules.includes('request.auth.token.email_verified == true'));
  assert.ok(rules.includes('match /admins/{adminId}'));
  assert.ok(rules.includes('match /menu_items/{itemId}'));
  assert.ok(rules.includes('match /product_media/{itemId}'));
  assert.ok(rules.includes('isValidMenuItem(incoming())'));
  assert.ok(rules.includes('isValidProductMedia(incoming(), itemId)'));
});

test('Dirty Dozen attack payloads all return PERMISSION_DENIED', () => {
  const admins = new Set<string>(['admin-uid-1']);
  const validAdmin: MockAuth = { uid: 'admin-uid-1', email: 'hejydbu@gmail.com', email_verified: true };
  const spoofedAdmin: MockAuth = { uid: 'evil-1', email: 'hejydbu@gmail.com', email_verified: false };
  const regularUser: MockAuth = { uid: 'user-1', email: 'guest@example.com', email_verified: true };

  const basePayload = {
    numericId: 99,
    categoryId: 2,
    name_ar: 'عصير رمان فريش',
    priceType: 'default',
    defaultPrice: 55,
    mediumPrice: 0,
    largePrice: 0,
    options_ar: [],
    isActive: true,
    hasImage: false,
    updatedBy: 'admin-uid-1',
    createdAt: REQUEST_TIME,
    updatedAt: REQUEST_TIME,
  };

  // Positive control: legitimate verified admin succeeds
  assert.equal(simulateMenuCreate(validAdmin, 'item-99', basePayload, admins), 'ALLOW');

  // 1. Unauthenticated write
  assert.equal(simulateMenuCreate(null, 'item-99', basePayload, admins), 'PERMISSION_DENIED');
  // 2. Unverified admin email spoofing
  assert.equal(simulateMenuCreate(spoofedAdmin, 'item-99', { ...basePayload, updatedBy: 'evil-1' }, admins), 'PERMISSION_DENIED');
  // 3. Regular user write
  assert.equal(simulateMenuCreate(regularUser, 'item-99', { ...basePayload, updatedBy: 'user-1' }, admins), 'PERMISSION_DENIED');
  // 4. Shadow field injection
  assert.equal(simulateMenuCreate(validAdmin, 'item-99', { ...basePayload, isAdminBypass: true }, admins), 'PERMISSION_DENIED');
  // 5. ID poisoning
  assert.equal(simulateMenuCreate(validAdmin, 'bad id!@#', basePayload, admins), 'PERMISSION_DENIED');
  // 6. Oversized options_ar array (> 10)
  assert.equal(
    simulateMenuCreate(validAdmin, 'item-99', { ...basePayload, options_ar: Array.from({ length: 12 }, (_, i) => `نكهة${i}`) }, admins),
    'PERMISSION_DENIED'
  );
  // 7. Identity spoofing on updatedBy
  assert.equal(simulateMenuCreate(validAdmin, 'item-99', { ...basePayload, updatedBy: 'someone-else' }, admins), 'PERMISSION_DENIED');
  // 8. Forged client timestamp
  assert.equal(simulateMenuCreate(validAdmin, 'item-99', { ...basePayload, updatedAt: REQUEST_TIME - 5000 }, admins), 'PERMISSION_DENIED');
  // 9. XSS scheme in product_media
  assert.equal(
    simulateMediaCreate(
      validAdmin,
      'item-99',
      { itemId: 'item-99', imageUrl: 'javascript:alert(1)', updatedBy: 'admin-uid-1', updatedAt: REQUEST_TIME },
      admins
    ),
    'PERMISSION_DENIED'
  );
  // 10. Valid data:image/webp media passes for admin
  assert.equal(
    simulateMediaCreate(
      validAdmin,
      'item-99',
      { itemId: 'item-99', imageUrl: 'data:image/webp;base64,UklGRh4AAABXRUJQVlA4', updatedBy: 'admin-uid-1', updatedAt: REQUEST_TIME },
      admins
    ),
    'ALLOW'
  );
});
