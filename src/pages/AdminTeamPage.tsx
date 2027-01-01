import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Crown,
  Loader2,
  RefreshCw,
  Shield,
  Trash2,
  UserCheck,
  UserPlus,
  UserX,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BOOTSTRAPPED_OWNER_EMAILS } from '../firebase/config';
import {
  addAdminRecord,
  ADMIN_DISPLAY_NAME_MAX_LENGTH,
  ADMIN_EMAIL_MAX_LENGTH,
  ADMIN_ROLES_ORDER,
  deleteAdminRecord,
  listAdminRecords,
  normalizeEmail,
  ROLE_DEFINITIONS,
  updateAdminRecord,
  validateNewAdminInput,
  type AdminMemberRecord,
  type AdminRole,
} from '../utils/adminRoles';
import { ADMIN_DASHBOARD_PATH } from '../utils/catalog';

export function AdminTeamPage() {
  const { user, isOwner } = useAuth();

  const [members, setMembers] = useState<AdminMemberRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Add admin form state
  const [emailInput, setEmailInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [roleInput, setRoleInput] = useState<AdminRole>('editor');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Per-row action state
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const showFeedback = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 4000);
  };

  const fetchMembers = useCallback(async () => {
    if (!isOwner) return;
    setLoading(true);
    setLoadError(null);
    try {
      const list = await listAdminRecords();
      setMembers(list);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر تحميل قائمة المسؤولين.';
      setLoadError(msg);
    } finally {
      setLoading(false);
    }
  }, [isOwner]);

  useEffect(() => {
    void fetchMembers();
  }, [fetchMembers]);

  if (!isOwner) {
    return <Navigate to={ADMIN_DASHBOARD_PATH} replace />;
  }

  const currentUserEmail = user?.email ? normalizeEmail(user.email) : '';

  const handleAddAdmin = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const validation = validateNewAdminInput({
      email: emailInput,
      displayName: nameInput,
      role: roleInput,
    });
    if (!validation.valid) {
      setFormError(validation.error || 'يرجى التحقق من البيانات المدخلة.');
      return;
    }

    setSubmitting(true);
    try {
      await addAdminRecord({
        email: validation.normalizedEmail,
        displayName: validation.cleanDisplayName,
        role: roleInput,
      });
      setEmailInput('');
      setNameInput('');
      setRoleInput('editor');
      showFeedback(
        'success',
        `تمت إضافة ${validation.normalizedEmail} بدور "${ROLE_DEFINITIONS[roleInput].label_ar}" بنجاح.`
      );
      await fetchMembers();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر إضافة المسؤول.';
      setFormError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRoleChange = async (member: AdminMemberRecord, nextRole: AdminRole) => {
    if (member.role === nextRole) return;
    setBusyId(member.adminId);
    try {
      await updateAdminRecord(member.adminId, {
        displayName: member.displayName,
        role: nextRole,
        isActive: member.isActive,
      });
      setMembers((prev) =>
        prev.map((m) => (m.adminId === member.adminId ? { ...m, role: nextRole } : m))
      );
      showFeedback(
        'success',
        `تم تحديث دور ${member.email} إلى "${ROLE_DEFINITIONS[nextRole].label_ar}".`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر تحديث الدور.';
      showFeedback('error', msg);
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleActive = async (member: AdminMemberRecord) => {
    const nextActive = !member.isActive;
    setBusyId(member.adminId);
    try {
      await updateAdminRecord(member.adminId, {
        displayName: member.displayName,
        role: member.role,
        isActive: nextActive,
      });
      setMembers((prev) =>
        prev.map((m) => (m.adminId === member.adminId ? { ...m, isActive: nextActive } : m))
      );
      showFeedback(
        'success',
        nextActive
          ? `تم إعادة تفعيل صلاحية ${member.email}.`
          : `تم إيقاف صلاحية ${member.email} مؤقتاً.`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر تغيير حالة الحساب.';
      showFeedback('error', msg);
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteAdmin = async (member: AdminMemberRecord) => {
    setBusyId(member.adminId);
    setConfirmDeleteId(null);
    try {
      await deleteAdminRecord(member.adminId);
      setMembers((prev) => prev.filter((m) => m.adminId !== member.adminId));
      showFeedback('success', `تمت إزالة ${member.email} من قائمة المسؤولين.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر حذف المسؤول.';
      showFeedback('error', msg);
    } finally {
      setBusyId(null);
    }
  };

  const activeTeamCount =
    BOOTSTRAPPED_OWNER_EMAILS.length + members.filter((m) => m.isActive).length;

  return (
    <div className="space-y-8" data-testid="admin-team-page">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold text-fresh">صلاحية المالك · Owner</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            إدارة المسؤولين والأدوار
          </h1>
          <p className="mt-1 text-sm text-muted">
            أضف أعضاء الفريق بحسابات Google الخاصة بهم وحدد دور كل مسؤول وصلاحياته في لوحة المنيو.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchMembers}
          disabled={loading}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-[13px] border border-line bg-white px-4 text-sm font-bold text-fresh whitespace-nowrap transition-colors hover:border-fresh disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>تحديث القائمة</span>
        </button>
      </div>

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
            {feedback.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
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

      {/* Main Layout: Add Admin Form + Team Directory */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Add Admin Form (5 cols) */}
        <section className="space-y-5 rounded-[20px] border border-line bg-white p-5 sm:p-6 lg:col-span-5">
          <div>
            <h2 className="text-base font-extrabold text-ink">إضافة مسؤول جديد</h2>
            <p className="mt-0.5 text-xs text-muted">
              بمجرد الإضافة يمكنه تسجيل الدخول بحساب Google عبر الرابط السري
            </p>
          </div>

          <form onSubmit={handleAddAdmin} className="space-y-4">
            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-berry/25 bg-berry/[0.06] px-3.5 py-2.5 text-xs font-semibold text-berry"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="admin-email" className="block text-xs font-bold text-ink">
                البريد الإلكتروني (حساب Google)
              </label>
              <input
                id="admin-email"
                type="email"
                dir="ltr"
                required
                maxLength={ADMIN_EMAIL_MAX_LENGTH}
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="staff@gmail.com"
                className="font-latin h-11 w-full rounded-[13px] border border-line bg-cream px-3.5 text-sm text-ink placeholder:text-muted focus:border-fresh focus:bg-white"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="admin-name" className="block text-xs font-bold text-ink">
                الاسم أو المسمى الوظيفي (اختياري)
              </label>
              <input
                id="admin-name"
                type="text"
                maxLength={ADMIN_DISPLAY_NAME_MAX_LENGTH}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="مثال: أحمد — مدير الفرع"
                className="h-11 w-full rounded-[13px] border border-line bg-cream px-3.5 text-sm text-ink placeholder:text-muted focus:border-fresh focus:bg-white"
              />
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-bold text-ink">الدور والصلاحيات</span>
              <div className="grid grid-cols-1 gap-2">
                {ADMIN_ROLES_ORDER.map((roleId) => {
                  const def = ROLE_DEFINITIONS[roleId];
                  const selected = roleInput === roleId;
                  return (
                    <button
                      key={roleId}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setRoleInput(roleId)}
                      className={`w-full rounded-[13px] border p-3 text-right transition-colors ${
                        selected
                          ? 'border-fresh bg-ice inset-ring-1 inset-ring-fresh'
                          : 'border-line bg-white hover:border-fresh'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2 text-sm font-extrabold text-ink">
                          <span>{def.label_ar}</span>
                          <span
                            dir="ltr"
                            className="font-latin text-xs font-semibold text-muted"
                          >
                            {def.label_en}
                          </span>
                        </span>
                        {selected && (
                          <Check className="h-4 w-4 text-fresh shrink-0" aria-hidden="true" />
                        )}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-muted">
                        {def.summary_ar}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-[14px] bg-fresh text-sm font-extrabold text-white transition-colors hover:bg-ink disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>جارٍ الإضافة...</span>
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  <span>إضافة المسؤول</span>
                </>
              )}
            </button>
          </form>
        </section>

        {/* Team Directory & Roles Reference (7 cols) */}
        <div className="space-y-6 lg:col-span-7">
          {/* Active Team Directory */}
          <section className="overflow-hidden rounded-[20px] border border-line bg-white">
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
              <h2 className="text-base font-extrabold text-ink">أعضاء فريق الإدارة</h2>
              <span className="text-xs font-bold text-fresh tabular-nums">
                {activeTeamCount} حساب نشط
              </span>
            </div>

            {loadError && (
              <div
                role="alert"
                className="m-4 rounded-xl border border-berry/25 bg-berry/[0.06] px-4 py-3 text-xs font-semibold text-berry"
              >
                {loadError}
              </div>
            )}

            <div className="divide-y divide-line">
              {/* Primary Bootstrapped Owners */}
              {BOOTSTRAPPED_OWNER_EMAILS.map((ownerEmail) => {
                const isSelf = currentUserEmail === ownerEmail;
                return (
                  <div
                    key={ownerEmail}
                    className="flex flex-col justify-between gap-3 bg-ice/45 px-5 py-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Crown className="h-4 w-4 shrink-0 text-fresh" aria-hidden="true" />
                        <span
                          dir="ltr"
                          className="font-latin truncate text-sm font-bold text-ink"
                        >
                          {ownerEmail}
                        </span>
                        {isSelf && (
                          <span className="text-xs font-bold text-fresh">· أنت</span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-muted">
                        مالك أساسي محمي · صلاحية كاملة غير قابلة للحذف
                      </p>
                    </div>

                    <span className="self-start text-xs font-extrabold text-fresh whitespace-nowrap sm:self-center">
                      مالك · Owner
                    </span>
                  </div>
                );
              })}

              {/* Firestore Managed Admins */}
              {loading ? (
                <div className="flex items-center justify-center gap-2 px-5 py-10 text-sm font-semibold text-muted">
                  <Loader2 className="h-4 w-4 animate-spin text-fresh" aria-hidden="true" />
                  <span>جارٍ تحميل قائمة المسؤولين...</span>
                </div>
              ) : members.length === 0 ? (
                <div className="px-5 py-10 text-center">
                  <Shield className="mx-auto h-8 w-8 text-edge" aria-hidden="true" />
                  <p className="mt-2 text-sm font-bold text-ink">
                    لم تتم إضافة مسؤولين إضافيين بعد
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    استخدم النموذج المجاور لإضافة مدير أو محرر أو مشاهد جديد عبر بريده الإلكتروني.
                  </p>
                </div>
              ) : (
                members.map((member) => {
                  const isSelf = currentUserEmail === normalizeEmail(member.email);
                  const isBusy = busyId === member.adminId;
                  const confirmingDelete = confirmDeleteId === member.adminId;
                  const roleDef = ROLE_DEFINITIONS[member.role];

                  return (
                    <div
                      key={member.adminId}
                      className={`flex flex-col gap-3 px-5 py-4 transition-colors ${
                        member.isActive ? '' : 'bg-amber-50/50'
                      }`}
                    >
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              dir="ltr"
                              className="font-latin truncate text-sm font-bold text-ink"
                            >
                              {member.email}
                            </span>
                            {isSelf && (
                              <span className="text-xs font-bold text-fresh">· حسابك الحالي</span>
                            )}
                            {!member.isActive && (
                              <span className="text-xs font-bold text-amber-800">· موقوف</span>
                            )}
                          </div>
                          {member.displayName && (
                            <p className="mt-0.5 text-xs text-muted">{member.displayName}</p>
                          )}
                        </div>

                        {/* Controls */}
                        {isSelf ? (
                          <span className="self-start text-xs font-extrabold text-fresh whitespace-nowrap sm:self-center">
                            {roleDef.label_ar} · {roleDef.label_en}
                          </span>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <label className="sr-only" htmlFor={`role-${member.adminId}`}>
                              تغيير دور {member.email}
                            </label>
                            <select
                              id={`role-${member.adminId}`}
                              disabled={isBusy}
                              value={member.role}
                              onChange={(e) =>
                                handleRoleChange(member, e.target.value as AdminRole)
                              }
                              className="h-10 rounded-[11px] border border-line bg-cream px-2.5 text-xs font-bold text-ink focus:border-fresh focus:bg-white disabled:opacity-50"
                            >
                              {ADMIN_ROLES_ORDER.map((r) => (
                                <option key={r} value={r}>
                                  {ROLE_DEFINITIONS[r].label_ar} ({ROLE_DEFINITIONS[r].label_en})
                                </option>
                              ))}
                            </select>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleToggleActive(member)}
                              className={`inline-flex h-10 items-center gap-1 rounded-[11px] border px-3 text-xs font-bold transition-colors disabled:opacity-50 ${
                                member.isActive
                                  ? 'border-line bg-white text-muted hover:border-amber-400 hover:text-amber-800'
                                  : 'border-fresh bg-ice text-fresh hover:bg-fresh hover:text-white'
                              }`}
                              title={member.isActive ? 'إيقاف الحساب مؤقتاً' : 'إعادة تفعيل الحساب'}
                            >
                              {isBusy ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                              ) : member.isActive ? (
                                <>
                                  <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>إيقاف</span>
                                </>
                              ) : (
                                <>
                                  <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>تفعيل</span>
                                </>
                              )}
                            </button>

                            {confirmingDelete ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleDeleteAdmin(member)}
                                  className="h-10 rounded-[11px] bg-berry px-3 text-xs font-bold text-white"
                                >
                                  تأكيد الحذف
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="h-10 rounded-[11px] border border-line bg-white px-2.5 text-xs font-bold text-muted"
                                >
                                  إلغاء
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setConfirmDeleteId(member.adminId)}
                                className="grid h-10 w-10 place-items-center rounded-[11px] border border-line bg-white text-muted transition-colors hover:border-berry/40 hover:bg-berry/[0.08] hover:text-berry disabled:opacity-50"
                                title="حذف المسؤول"
                                aria-label={`حذف ${member.email}`}
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {/* Roles Permissions Reference (clean hairline divider table, zero nested cards) */}
          <section className="overflow-hidden rounded-[20px] border border-line bg-white">
            <div className="border-b border-line px-5 py-4">
              <h2 className="text-sm font-extrabold text-ink">دليل الأدوار والصلاحيات</h2>
            </div>
            <div className="divide-y divide-line sm:grid sm:grid-cols-2 sm:divide-y-0">
              {ADMIN_ROLES_ORDER.map((r, index) => {
                const def = ROLE_DEFINITIONS[r];
                return (
                  <div
                    key={r}
                    className={`space-y-2 p-4 ${
                      index >= 2 ? 'sm:border-t sm:border-line' : ''
                    } ${index % 2 === 1 ? 'sm:border-r sm:border-line' : ''}`}
                  >
                    <p className="text-xs font-extrabold text-fresh">
                      {def.label_ar}{' '}
                      <span dir="ltr" className="font-latin font-semibold text-muted">
                        · {def.label_en}
                      </span>
                    </p>
                    <ul className="list-inside list-disc space-y-1 text-xs leading-relaxed text-muted">
                      {def.permissions_ar.map((perm) => (
                        <li key={perm}>{perm}</li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
