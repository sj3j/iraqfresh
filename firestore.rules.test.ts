import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const RULES_PATH = path.resolve(
  process.cwd(),
  fs.existsSync(path.resolve(process.cwd(), 'DRAFT_firestore.rules'))
    ? 'DRAFT_firestore.rules'
    : 'firestore.rules'
);

type AdminRole = 'owner' | 'manager' | 'editor' | 'viewer';

interface MockAuth {
  uid: string;
  email: string;
  email_verified: boolean;
}

interface MockAdminDoc {
  adminId: string;
  email: string;
  displayName: string;
  role: AdminRole;
  isActive: boolean;
  addedBy: string;
  updatedBy: string;
  createdAt: number;
  updatedAt: number;
}

const REQUEST_TIME = 1767225600000;
const VALID_ID = /^[a-zA-Z0-9_\-]+$/;
const VALID_EMAIL = /^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$/;
const SAFE_IMAGE_URL = /^(https:\/\/.+|data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+)$/;
const BOOTSTRAPPED_OWNERS = new Set(['almdrydyl335@gmail.com', 'hejydbu@gmail.com']);

function emailToAdminDocId(email: string): string {
  return email
    .toLowerCase()
    .replace(/@/g, '__at__')
    .replace(/\./g, '__dot__')
    .replace(/[^a-z0-9_\-]/g, '_');
}

function getCallerRole(auth: MockAuth | null, admins: Map<string, MockAdminDoc>): AdminRole | null {
  if (!auth || !auth.email_verified || auth.email.length < 5 || auth.email.length > 100) {
    return null;
  }
  const lower = auth.email.toLowerCase();
  if (BOOTSTRAPPED_OWNERS.has(lower)) return 'owner';
  const doc = admins.get(emailToAdminDocId(lower));
  if (!doc || !doc.isActive || doc.email !== lower) return null;
  return doc.role;
}

function simulateAdminCreate(
  auth: MockAuth | null,
  adminId: string,
  data: Record<string, unknown>,
  admins: Map<string, MockAdminDoc>
): 'ALLOW' | 'PERMISSION_DENIED' {
  if (!auth || !auth.email_verified) return 'PERMISSION_DENIED';
  if (!VALID_ID.test(adminId) || adminId.length < 5 || adminId.length > 128) return 'PERMISSION_DENIED';
  const required = [
    'adminId', 'email', 'displayName', 'role',
    'isActive', 'addedBy', 'updatedBy', 'createdAt', 'updatedAt',
  ];
  const keys = Object.keys(data);
  if (!required.every((k) => keys.includes(k)) || !keys.every((k) => required.includes(k))) {
    return 'PERMISSION_DENIED';
  }
  if (
    typeof data.email !== 'string' ||
    data.email !== data.email.toLowerCase() ||
    !VALID_EMAIL.test(data.email) ||
    data.email.length > 100
  ) {
    return 'PERMISSION_DENIED';
  }
  if (data.adminId !== adminId || data.adminId !== emailToAdminDocId(data.email)) {
    return 'PERMISSION_DENIED';
  }
  if (typeof data.displayName !== 'string' || data.displayName.length > 60) {
    return 'PERMISSION_DENIED';
  }
  if (!['owner', 'manager', 'editor', 'viewer'].includes(String(data.role))) {
    return 'PERMISSION_DENIED';
  }
  if (typeof data.isActive !== 'boolean') return 'PERMISSION_DENIED';
  if (data.addedBy !== auth.uid || data.updatedBy !== auth.uid) return 'PERMISSION_DENIED';
  if (data.createdAt !== REQUEST_TIME || data.updatedAt !== REQUEST_TIME) return 'PERMISSION_DENIED';
  if (BOOTSTRAPPED_OWNERS.has(data.email)) return 'PERMISSION_DENIED';
  return getCallerRole(auth, admins) === 'owner' ? 'ALLOW' : 'PERMISSION_DENIED';
}

function simulateMenuCreate(
  auth: MockAuth | null,
  itemId: string,
  data: Record<string, unknown>,
  admins: Map<string, MockAdminDoc>
): 'ALLOW' | 'PERMISSION_DENIED' {
  if (!auth || !auth.email_verified) return 'PERMISSION_DENIED';
  if (!VALID_ID.test(itemId) || itemId.length > 128) return 'PERMISSION_DENIED';
  const required = [
    'numericId', 'categoryId', 'name_ar', 'priceType',
    'defaultPrice', 'mediumPrice', 'largePrice', 'options_ar',
    'isActive', 'hasImage', 'updatedBy', 'createdAt', 'updatedAt',
  ];
  const keys = Object.keys(data);
  if (!required.every((k) => keys.includes(k)) || !keys.every((k) => required.includes(k))) {
    return 'PERMISSION_DENIED';
  }
  if (typeof data.name_ar !== 'string' || data.name_ar.length < 2 || data.name_ar.length > 80) {
    return 'PERMISSION_DENIED';
  }
  if (!Array.isArray(data.options_ar) || data.options_ar.length > 10) return 'PERMISSION_DENIED';
  if (data.updatedBy !== auth.uid) return 'PERMISSION_DENIED';
  if (data.createdAt !== REQUEST_TIME || data.updatedAt !== REQUEST_TIME) return 'PERMISSION_DENIED';
  const role = getCallerRole(auth, admins);
  return role && ['owner', 'manager', 'editor'].includes(role) ? 'ALLOW' : 'PERMISSION_DENIED';
}

function simulateMenuDelete(
  auth: MockAuth | null,
  itemId: string,
  admins: Map<string, MockAdminDoc>
): 'ALLOW' | 'PERMISSION_DENIED' {
  if (!auth || !auth.email_verified || !VALID_ID.test(itemId)) return 'PERMISSION_DENIED';
  const role = getCallerRole(auth, admins);
  return role && ['owner', 'manager'].includes(role) ? 'ALLOW' : 'PERMISSION_DENIED';
}

function simulateMediaCreate(
  auth: MockAuth | null,
  itemId: string,
  data: Record<string, unknown>,
  admins: Map<string, MockAdminDoc>
): 'ALLOW' | 'PERMISSION_DENIED' {
  if (!auth || !auth.email_verified || !VALID_ID.test(itemId)) return 'PERMISSION_DENIED';
  if (typeof data.imageUrl !== 'string' || data.imageUrl.length > 220000 || !SAFE_IMAGE_URL.test(data.imageUrl)) {
    return 'PERMISSION_DENIED';
  }
  if (data.itemId !== itemId || data.updatedBy !== auth.uid || data.updatedAt !== REQUEST_TIME) {
    return 'PERMISSION_DENIED';
  }
  const role = getCallerRole(auth, admins);
  return role && ['owner', 'manager', 'editor'].includes(role) ? 'ALLOW' : 'PERMISSION_DENIED';
}

test('rules file declares default-deny, bootstrapped owners, RBAC roles, and all 3 collections', () => {
  const rules = fs.readFileSync(RULES_PATH, 'utf-8');
  assert.ok(rules.includes("rules_version = '2';"));
  assert.ok(rules.includes('match /{document=**}'));
  assert.ok(rules.includes('allow read, write: if false;'));
  assert.ok(rules.includes('request.auth.token.email_verified == true'));
  assert.ok(rules.includes('almdrydyl335@gmail.com'));
  assert.ok(rules.includes('hejydbu@gmail.com'));
  assert.ok(rules.includes('match /admins/{adminId}'));
  assert.ok(rules.includes('match /menu_items/{itemId}'));
  assert.ok(rules.includes('match /product_media/{itemId}'));
  assert.ok(rules.includes('isValidAdminUser(incoming(), adminId)'));
  assert.ok(rules.includes('isValidMenuItem(incoming())'));
  assert.ok(rules.includes('isValidProductMedia(incoming(), itemId)'));
});

test('Owner & RBAC positive controls and Dirty Dozen attack payloads', () => {
  const admins = new Map<string, MockAdminDoc>([
    [
      emailToAdminDocId('manager@iraqfresh.com'),
      {
        adminId: emailToAdminDocId('manager@iraqfresh.com'),
        email: 'manager@iraqfresh.com',
        displayName: 'Branch Manager',
        role: 'manager',
        isActive: true,
        addedBy: 'owner-uid',
        updatedBy: 'owner-uid',
        createdAt: REQUEST_TIME,
        updatedAt: REQUEST_TIME,
      },
    ],
    [
      emailToAdminDocId('editor@iraqfresh.com'),
      {
        adminId: emailToAdminDocId('editor@iraqfresh.com'),
        email: 'editor@iraqfresh.com',
        displayName: 'Menu Editor',
        role: 'editor',
        isActive: true,
        addedBy: 'owner-uid',
        updatedBy: 'owner-uid',
        createdAt: REQUEST_TIME,
        updatedAt: REQUEST_TIME,
      },
    ],
    [
      emailToAdminDocId('viewer@iraqfresh.com'),
      {
        adminId: emailToAdminDocId('viewer@iraqfresh.com'),
        email: 'viewer@iraqfresh.com',
        displayName: 'Analyst Viewer',
        role: 'viewer',
        isActive: true,
        addedBy: 'owner-uid',
        updatedBy: 'owner-uid',
        createdAt: REQUEST_TIME,
        updatedAt: REQUEST_TIME,
      },
    ],
    [
      emailToAdminDocId('suspended@iraqfresh.com'),
      {
        adminId: emailToAdminDocId('suspended@iraqfresh.com'),
        email: 'suspended@iraqfresh.com',
        displayName: 'Suspended Admin',
        role: 'manager',
        isActive: false,
        addedBy: 'owner-uid',
        updatedBy: 'owner-uid',
        createdAt: REQUEST_TIME,
        updatedAt: REQUEST_TIME,
      },
    ],
  ]);

  const ownerAuth: MockAuth = { uid: 'owner-uid', email: 'almdrydyl335@gmail.com', email_verified: true };
  const spoofedOwner: MockAuth = { uid: 'evil-uid', email: 'almdrydyl335@gmail.com', email_verified: false };
  const managerAuth: MockAuth = { uid: 'mgr-uid', email: 'manager@iraqfresh.com', email_verified: true };
  const editorAuth: MockAuth = { uid: 'ed-uid', email: 'editor@iraqfresh.com', email_verified: true };
  const viewerAuth: MockAuth = { uid: 'vw-uid', email: 'viewer@iraqfresh.com', email_verified: true };
  const suspendedAuth: MockAuth = { uid: 'sus-uid', email: 'suspended@iraqfresh.com', email_verified: true };
  const regularAuth: MockAuth = { uid: 'reg-uid', email: 'guest@example.com', email_verified: true };

  const newStaffId = emailToAdminDocId('newstaff@gmail.com');
  const newStaffPayload = {
    adminId: newStaffId,
    email: 'newstaff@gmail.com',
    displayName: 'كريم',
    role: 'editor',
    isActive: true,
    addedBy: 'owner-uid',
    updatedBy: 'owner-uid',
    createdAt: REQUEST_TIME,
    updatedAt: REQUEST_TIME,
  };

  const baseMenuPayload = {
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
    updatedBy: 'owner-uid',
    createdAt: REQUEST_TIME,
    updatedAt: REQUEST_TIME,
  };

  // Positive controls
  assert.equal(simulateAdminCreate(ownerAuth, newStaffId, newStaffPayload, admins), 'ALLOW');
  assert.equal(simulateMenuCreate(ownerAuth, 'item-99', baseMenuPayload, admins), 'ALLOW');
  assert.equal(simulateMenuCreate(editorAuth, 'item-99', { ...baseMenuPayload, updatedBy: 'ed-uid' }, admins), 'ALLOW');
  assert.equal(simulateMenuDelete(managerAuth, 'item-99', admins), 'ALLOW');

  // Dirty Dozen denials
  // 1. Unauthenticated write
  assert.equal(simulateMenuCreate(null, 'item-99', baseMenuPayload, admins), 'PERMISSION_DENIED');
  // 2. Unverified owner email spoofing
  assert.equal(simulateAdminCreate(spoofedOwner, newStaffId, { ...newStaffPayload, addedBy: 'evil-uid', updatedBy: 'evil-uid' }, admins), 'PERMISSION_DENIED');
  // 3. Viewer cannot edit menu
  assert.equal(simulateMenuCreate(viewerAuth, 'item-99', { ...baseMenuPayload, updatedBy: 'vw-uid' }, admins), 'PERMISSION_DENIED');
  // 4. Editor cannot delete menu items
  assert.equal(simulateMenuDelete(editorAuth, 'item-99', admins), 'PERMISSION_DENIED');
  // 5. Manager cannot add admins
  assert.equal(simulateAdminCreate(managerAuth, newStaffId, { ...newStaffPayload, addedBy: 'mgr-uid', updatedBy: 'mgr-uid' }, admins), 'PERMISSION_DENIED');
  // 6. Inactive admin denied
  assert.equal(simulateMenuCreate(suspendedAuth, 'item-99', { ...baseMenuPayload, updatedBy: 'sus-uid' }, admins), 'PERMISSION_DENIED');
  // 7. Bootstrapped owner cannot be overwritten
  const bootstrappedId = emailToAdminDocId('almdrydyl335@gmail.com');
  assert.equal(
    simulateAdminCreate(ownerAuth, bootstrappedId, { ...newStaffPayload, adminId: bootstrappedId, email: 'almdrydyl335@gmail.com' }, admins),
    'PERMISSION_DENIED'
  );
  // 8. Regular user self-promotion denied
  const regId = emailToAdminDocId('guest@example.com');
  assert.equal(
    simulateAdminCreate(regularAuth, regId, { ...newStaffPayload, adminId: regId, email: 'guest@example.com', role: 'owner', addedBy: 'reg-uid', updatedBy: 'reg-uid' }, admins),
    'PERMISSION_DENIED'
  );
  // 9. Shadow field injection on admin create
  assert.equal(
    simulateAdminCreate(ownerAuth, newStaffId, { ...newStaffPayload, superBypass: true }, admins),
    'PERMISSION_DENIED'
  );
  // 10. Mismatched adminId vs email
  assert.equal(
    simulateAdminCreate(ownerAuth, 'wrong-id-123', { ...newStaffPayload, adminId: 'wrong-id-123' }, admins),
    'PERMISSION_DENIED'
  );
  // 11. Identity spoofing on updatedBy
  assert.equal(simulateMenuCreate(ownerAuth, 'item-99', { ...baseMenuPayload, updatedBy: 'someone-else' }, admins), 'PERMISSION_DENIED');
  // 12. XSS scheme in product_media
  assert.equal(
    simulateMediaCreate(
      ownerAuth,
      'item-99',
      { itemId: 'item-99', imageUrl: 'javascript:alert(1)', updatedBy: 'owner-uid', updatedAt: REQUEST_TIME },
      admins
    ),
    'PERMISSION_DENIED'
  );
});
