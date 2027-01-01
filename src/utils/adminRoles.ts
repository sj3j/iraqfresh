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
import {
  auth,
  BOOTSTRAPPED_OWNER_EMAILS,
  db,
  handleFirestoreError,
  OperationType,
} from '../firebase/config';

export type AdminRole = 'owner' | 'manager' | 'editor' | 'viewer';

export const ADMIN_TEAM_PATH = '/admin/team';

// Synchronized verbatim with firebase-blueprint.json & firestore.rules
export const ADMIN_EMAIL_MIN_LENGTH = 5;
export const ADMIN_EMAIL_MAX_LENGTH = 100;
export const ADMIN_DISPLAY_NAME_MAX_LENGTH = 60;
export const ADMIN_ID_MAX_LENGTH = 128;
export const ADMIN_EMAIL_PATTERN = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/;
export const ADMIN_ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

export interface AdminMemberRecord {
  adminId: string;
  email: string;
  displayName: string;
  role: AdminRole;
  isActive: boolean;
  addedBy: string;
  updatedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  isBootstrapped?: boolean;
}

export interface RoleDefinition {
  id: AdminRole;
  label_ar: string;
  label_en: string;
  summary_ar: string;
  permissions_ar: string[];
  badgeClass: string;
}

export const ADMIN_ROLES_ORDER: AdminRole[] = ['owner', 'manager', 'editor', 'viewer'];

export const ROLE_DEFINITIONS: Record<AdminRole, RoleDefinition> = {
  owner: {
    id: 'owner',
    label_ar: 'مالك',
    label_en: 'Owner',
    summary_ar: 'صلاحية كاملة تشمل إدارة فريق المسؤولين والأدوار والتحكم الكامل بالمنيو.',
    permissions_ar: [
      'إضافة وتعديل وحذف المسؤولين وتغيير أدوارهم',
      'إضافة وتعديل وحذف أصناف المنيو والأسعار',
      'رفع وتغيير وحذف صور بطاقات المنتجات',
    ],
    badgeClass: 'bg-[#A3E635]/15 text-[#A3E635] border-[#A3E635]/35',
  },
  manager: {
    id: 'manager',
    label_ar: 'مدير',
    label_en: 'Manager',
    summary_ar: 'تحكم كامل بأصناف المنيو والصور والأسعار بدون إدارة صلاحيات الفريق.',
    permissions_ar: [
      'إضافة وتعديل وحذف أصناف المنيو والأسعار',
      'إظهار وإخفاء المشروبات',
      'رفع وتغيير وحذف صور بطاقات المنتجات',
    ],
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
  },
  editor: {
    id: 'editor',
    label_ar: 'محرر',
    label_en: 'Editor',
    summary_ar: 'تحديث الأسعار وإضافة أصناف ورفع الصور بدون صلاحية حذف السجلات.',
    permissions_ar: [
      'إضافة وتعديل أصناف المنيو والأسعار والنكهات',
      'إظهار وإخفاء المشروبات ورفع صور جديدة',
      'لا يملك صلاحية حذف الأصناف أو الصور أو إدارة الفريق',
    ],
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
  },
  viewer: {
    id: 'viewer',
    label_ar: 'مشاهد',
    label_en: 'Viewer',
    summary_ar: 'صلاحية عرض فقط للوحة التحكم والإحصائيات وقائمة الأصناف المخفية.',
    permissions_ar: [
      'عرض لوحة التحكم وإحصائيات المنيو وتغطية الصور',
      'استعراض كافة الأصناف النشطة والمخفية',
      'بدون صلاحية تعديل أو إضافة أو حذف',
    ],
    badgeClass: 'bg-zinc-500/20 text-zinc-300 border-zinc-500/35',
  },
};

export function isAdminRole(value: unknown): value is AdminRole {
  return value === 'owner' || value === 'manager' || value === 'editor' || value === 'viewer';
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function emailToAdminDocId(email: string): string {
  return normalizeEmail(email)
    .replace(/@/g, '__at__')
    .replace(/\./g, '__dot__')
    .replace(/[^a-z0-9_-]/g, '_');
}

export function isBootstrappedOwnerEmail(email?: string | null): boolean {
  if (!email) return false;
  const lower = normalizeEmail(email);
  return (BOOTSTRAPPED_OWNER_EMAILS as readonly string[]).includes(lower);
}

export function canManageAdmins(role: AdminRole | null): boolean {
  return role === 'owner';
}

export function canEditCatalogRole(role: AdminRole | null): boolean {
  return role === 'owner' || role === 'manager' || role === 'editor';
}

export function canDeleteCatalogRole(role: AdminRole | null): boolean {
  return role === 'owner' || role === 'manager';
}

export function validateNewAdminInput(input: {
  email: string;
  displayName: string;
  role: AdminRole;
}): {
  valid: boolean;
  error?: string;
  normalizedEmail: string;
  adminId: string;
  cleanDisplayName: string;
} {
  const normalizedEmail = normalizeEmail(input.email);
  const cleanDisplayName = input.displayName.trim();
  const adminId = emailToAdminDocId(normalizedEmail);

  if (
    normalizedEmail.length < ADMIN_EMAIL_MIN_LENGTH ||
    normalizedEmail.length > ADMIN_EMAIL_MAX_LENGTH ||
    !ADMIN_EMAIL_PATTERN.test(normalizedEmail)
  ) {
    return {
      valid: false,
      error: 'يرجى إدخال بريد إلكتروني صحيح (مثال: name@gmail.com).',
      normalizedEmail,
      adminId,
      cleanDisplayName,
    };
  }

  if (adminId.length < 5 || adminId.length > ADMIN_ID_MAX_LENGTH || !ADMIN_ID_PATTERN.test(adminId)) {
    return {
      valid: false,
      error: 'صيغة البريد الإلكتروني غير صالحة أو طويلة جداً.',
      normalizedEmail,
      adminId,
      cleanDisplayName,
    };
  }

  if (isBootstrappedOwnerEmail(normalizedEmail)) {
    return {
      valid: false,
      error: 'هذا البريد مضاف بالفعل كمالك أساسي محمي للنظام.',
      normalizedEmail,
      adminId,
      cleanDisplayName,
    };
  }

  if (cleanDisplayName.length > ADMIN_DISPLAY_NAME_MAX_LENGTH) {
    return {
      valid: false,
      error: `الاسم التعريفي يجب ألا يتجاوز ${ADMIN_DISPLAY_NAME_MAX_LENGTH} حرفاً.`,
      normalizedEmail,
      adminId,
      cleanDisplayName,
    };
  }

  if (!isAdminRole(input.role)) {
    return {
      valid: false,
      error: 'يرجى اختيار دور صحيح للمسؤول.',
      normalizedEmail,
      adminId,
      cleanDisplayName,
    };
  }

  return {
    valid: true,
    normalizedEmail,
    adminId,
    cleanDisplayName,
  };
}

function requireCurrentUid(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('يجب تسجيل الدخول كمالك لتنفيذ هذا الإجراء.');
  }
  return uid;
}

export async function listAdminRecords(): Promise<AdminMemberRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'admins'), limit(100)));
    const items: AdminMemberRecord[] = [];
    for (const d of snap.docs) {
      const data = d.data();
      if (typeof data.email === 'string' && isAdminRole(data.role)) {
        items.push({
          adminId: d.id,
          email: data.email,
          displayName: typeof data.displayName === 'string' ? data.displayName : '',
          role: data.role,
          isActive: data.isActive !== false,
          addedBy: typeof data.addedBy === 'string' ? data.addedBy : '',
          updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : '',
          createdAt: data.createdAt,
          updatedAt: data.updatedAt,
          isBootstrapped: false,
        });
      }
    }
    return items.sort((a, b) => {
      const rankDiff = ADMIN_ROLES_ORDER.indexOf(a.role) - ADMIN_ROLES_ORDER.indexOf(b.role);
      if (rankDiff !== 0) return rankDiff;
      return a.email.localeCompare(b.email);
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'admins');
  }
}

export async function addAdminRecord(input: {
  email: string;
  displayName: string;
  role: AdminRole;
}): Promise<void> {
  const uid = requireCurrentUid();
  const check = validateNewAdminInput(input);
  if (!check.valid) {
    throw new Error(check.error || 'البيانات المدخلة غير صالحة.');
  }

  const targetPath = `admins/${check.adminId}`;
  const targetRef = doc(db, 'admins', check.adminId);

  let existsAlready = false;
  try {
    const existing = await getDoc(targetRef);
    existsAlready = existing.exists();
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, targetPath);
  }

  if (existsAlready) {
    throw new Error('هذا البريد الإلكتروني مضاف مسبقاً في قائمة المسؤولين.');
  }

  try {
    await setDoc(targetRef, {
      adminId: check.adminId,
      email: check.normalizedEmail,
      displayName: check.cleanDisplayName,
      role: input.role,
      isActive: true,
      addedBy: uid,
      updatedBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, targetPath);
  }
}

export async function updateAdminRecord(
  adminId: string,
  updates: {
    displayName: string;
    role: AdminRole;
    isActive: boolean;
  }
): Promise<void> {
  const uid = requireCurrentUid();
  const cleanDisplayName = updates.displayName.trim().slice(0, ADMIN_DISPLAY_NAME_MAX_LENGTH);

  if (!isAdminRole(updates.role)) {
    throw new Error('الدور المحدد غير صالح.');
  }

  const targetPath = `admins/${adminId}`;
  const targetRef = doc(db, 'admins', adminId);

  try {
    await updateDoc(targetRef, {
      displayName: cleanDisplayName,
      role: updates.role,
      isActive: updates.isActive,
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, targetPath);
  }
}

export async function deleteAdminRecord(adminId: string): Promise<void> {
  requireCurrentUid();
  const targetPath = `admins/${adminId}`;
  try {
    await deleteDoc(doc(db, 'admins', adminId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, targetPath);
  }
}
