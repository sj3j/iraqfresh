import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canDeleteCatalogRole,
  canEditCatalogRole,
  canManageAdmins,
  emailToAdminDocId,
  isBootstrappedOwnerEmail,
  validateNewAdminInput,
} from './adminRoles.ts';

test('almdrydyl335@gmail.com and hejydbu@gmail.com are recognized as bootstrapped Owners', () => {
  assert.equal(isBootstrappedOwnerEmail('almdrydyl335@gmail.com'), true);
  assert.equal(isBootstrappedOwnerEmail('ALMDRYDYL335@GMAIL.COM'), true);
  assert.equal(isBootstrappedOwnerEmail('hejydbu@gmail.com'), true);
  assert.equal(isBootstrappedOwnerEmail('other@gmail.com'), false);
});

test('emailToAdminDocId produces deterministic safe Firestore document IDs', () => {
  assert.equal(emailToAdminDocId('almdrydyl335@gmail.com'), 'almdrydyl335__at__gmail__dot__com');
  assert.equal(emailToAdminDocId('  Staff.One@IraqFresh.Com '), 'staff__dot__one__at__iraqfresh__dot__com');
  assert.match(emailToAdminDocId('user+tag@sub.domain.co'), /^[a-zA-Z0-9_-]+$/);
});

test('RBAC role permission matrix enforces owner, manager, editor, and viewer capabilities', () => {
  assert.equal(canManageAdmins('owner'), true);
  assert.equal(canManageAdmins('manager'), false);
  assert.equal(canManageAdmins('editor'), false);
  assert.equal(canManageAdmins('viewer'), false);

  assert.equal(canDeleteCatalogRole('owner'), true);
  assert.equal(canDeleteCatalogRole('manager'), true);
  assert.equal(canDeleteCatalogRole('editor'), false);
  assert.equal(canDeleteCatalogRole('viewer'), false);

  assert.equal(canEditCatalogRole('owner'), true);
  assert.equal(canEditCatalogRole('manager'), true);
  assert.equal(canEditCatalogRole('editor'), true);
  assert.equal(canEditCatalogRole('viewer'), false);
});

test('validateNewAdminInput blocks invalid emails and duplicate bootstrapped owners', () => {
  const valid = validateNewAdminInput({
    email: '  NewManager@Gmail.com ',
    displayName: 'أحمد مدير الفرع',
    role: 'manager',
  });
  assert.equal(valid.valid, true);
  assert.equal(valid.normalizedEmail, 'newmanager@gmail.com');
  assert.equal(valid.adminId, 'newmanager__at__gmail__dot__com');

  const duplicateOwner = validateNewAdminInput({
    email: 'almdrydyl335@gmail.com',
    displayName: 'Owner',
    role: 'owner',
  });
  assert.equal(duplicateOwner.valid, false);

  const badEmail = validateNewAdminInput({
    email: 'not-an-email',
    displayName: 'Test',
    role: 'editor',
  });
  assert.equal(badEmail.valid, false);
});
