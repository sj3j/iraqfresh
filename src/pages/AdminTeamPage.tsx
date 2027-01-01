import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Crown,
  Loader2,
  RefreshCw,
  Shield,
  ShieldAlert,
  Trash2,
  UserCheck,
  UserPlus,
  UserX,
  Users,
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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold text-[#A3E635] mb-1">
            <Crown className="w-3.5 h-3.5" aria-hidden="true" />
            <span>صلاحية المالك (Owner)</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            إدارة المسؤولين والأدوار
          </h1>
          <p className="text-sm text-[#A1A1AA] mt-1">
            أضف أعضاء الفريق بحسابات Google الخاصة بهم وحدد دور كل مسؤول وصلاحياته في لوحة المنيو.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchMembers}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#1B1B20] hover:bg-[#23232A] border border-white/[0.08] text-sm font-semibold text-[#E4E4E7] transition-colors cursor-pointer disabled:opacity-50 shrink-0"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>تحديث القائمة</span>
        </button>
      </div>

      {/* Inline Feedback Toast */}
      {feedback && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-medium border ${
            feedback.type === 'success'
              ? 'bg-[#A3E635]/10 border-[#A3E635]/30 text-[#D9F99D]'
              : 'bg-red-500/10 border-red-500/30 text-red-300'
          }`}
        >
          <span className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-[#A3E635]" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
            )}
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

      {/* Main Layout: Add Admin Form + Team List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Add Admin Form (5 cols) */}
        <section className="lg:col-span-5 rounded-2xl bg-[#1B1B20] border border-white/[0.08] p-5 sm:p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#A3E635]/15 border border-[#A3E635]/30 flex items-center justify-center text-[#A3E635]">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">إضافة مسؤول جديد</h2>
              <p className="text-xs text-[#A1A1AA]">
                بمجرد الإضافة يمكنه تسجيل الدخول بحساب Google عبر الرابط السري
              </p>
            </div>
          </div>

          <form onSubmit={handleAddAdmin} className="space-y-4">
            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl bg-red-500/10 border border-red-500/30 px-3.5 py-2.5 text-xs font-medium text-red-300"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
                <span>{formError}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="admin-email" className="block text-xs font-bold text-[#D4D4D8]">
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
                className="w-full h-11 px-3.5 rounded-xl bg-[#121215] border border-white/[0.09] text-sm text-white placeholder:text-[#71717A] focus:outline-none focus:border-[#A3E635]/60 font-latin"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="admin-name" className="block text-xs font-bold text-[#D4D4D8]">
                الاسم أو المسمى الوظيفي (اختياري)
              </label>
              <input
                id="admin-name"
                type="text"
                maxLength={ADMIN_DISPLAY_NAME_MAX_LENGTH}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="مثال: أحمد — مدير الفرع"
                className="w-full h-11 px-3.5 rounded-xl bg-[#121215] border border-white/[0.09] text-sm text-white placeholder:text-[#71717A] focus:outline-none focus:border-[#A3E635]/60"
              />
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-bold text-[#D4D4D8]">الدور والصلاحيات</span>
              <div className="grid grid-cols-1 gap-2">
                {ADMIN_ROLES_ORDER.map((roleId) => {
                  const def = ROLE_DEFINITIONS[roleId];
                  const selected = roleInput === roleId;
                  return (
                    <button
                      key={roleId}
                      type="button"
                      onClick={() => setRoleInput(roleId)}
                      className={`w-full text-right rounded-xl border p-3 transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#A3E635]/10 border-[#A3E635]/60'
                          : 'bg-[#121215] border-white/[0.07] hover:border-white/[0.16]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-white flex items-center gap-2">
                          <span>{def.label_ar}</span>
                          <span
                            dir="ltr"
                            className="font-latin text-[11px] font-semibold text-[#71717A]"
                          >
                            {def.label_en}
                          </span>
                        </span>
                        <span
                          className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                            selected
                              ? 'border-[#A3E635] bg-[#A3E635]'
                              : 'border-white/25 bg-transparent'
                          }`}
                        >
                          {selected && <span className="w-1.5 h-1.5 rounded-full bg-[#121215]" />}
                        </span>
                      </div>
                      <p className="text-xs text-[#A1A1AA] mt-1 leading-relaxed">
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
              className="w-full h-11 rounded-xl bg-[#A3E635] hover:bg-[#BEF264] text-[#0D1A12] text-sm font-extrabold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>جارٍ الإضافة...</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>إضافة المسؤول</span>
                </>
              )}
            </button>
          </form>
        </section>

        {/* Team List & Role Matrix (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Active Team Directory */}
          <section className="rounded-2xl bg-[#1B1B20] border border-white/[0.08] overflow-hidden">
            <div className="px-5 py-4 border-b border-white/[0.07] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Users className="w-4 h-4 text-[#A3E635]" />
                <h2 className="text-base font-bold text-white">أعضاء فريق الإدارة</h2>
              </div>
              <span className="text-xs font-semibold text-[#A1A1AA] tabular-nums">
                {activeTeamCount} حساب نشط
              </span>
            </div>

            {loadError && (
              <div className="m-4 rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-xs text-red-300">
                {loadError}
              </div>
            )}

            <div className="divide-y divide-white/[0.06]">
              {/* Primary Bootstrapped Owners */}
              {BOOTSTRAPPED_OWNER_EMAILS.map((ownerEmail) => {
                const isSelf = currentUserEmail === ownerEmail;
                return (
                  <div
                    key={ownerEmail}
                    className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#A3E635]/[0.03]"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Crown className="w-4 h-4 text-[#A3E635] shrink-0" />
                        <span
                          dir="ltr"
                          className="font-latin text-sm font-bold text-white truncate"
                        >
                          {ownerEmail}
                        </span>
                        {isSelf && (
                          <span className="px-2 py-0.5 rounded-md bg-white/[0.08] text-[11px] font-semibold text-zinc-200">
                            أنت
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#A1A1AA] mt-1">
                        مالك أساسي محمي — صلاحية كاملة غير قابلة للحذف
                      </p>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold shrink-0 self-start sm:self-center ${ROLE_DEFINITIONS.owner.badgeClass}`}
                    >
                      <span>مالك</span>
                      <span dir="ltr" className="font-latin text-[10px] opacity-80">
                        Owner
                      </span>
                    </span>
                  </div>
                );
              })}

              {/* Firestore Managed Admins */}
              {loading ? (
                <div className="px-5 py-10 flex items-center justify-center gap-2 text-sm text-[#A1A1AA]">
                  <Loader2 className="w-4 h-4 animate-spin text-[#A3E635]" />
                  <span>جارٍ تحميل قائمة المسؤولين...</span>
                </div>
              ) : members.length === 0 ? (
                <div className="px-5 py-8 text-center">
                  <Shield className="w-8 h-8 text-zinc-600 mx-auto" />
                  <p className="text-sm font-semibold text-zinc-300 mt-2">
                    لم تتم إضافة مسؤولين إضافيين بعد
                  </p>
                  <p className="text-xs text-zinc-500 mt-1">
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
                      className={`px-5 py-4 flex flex-col gap-3 transition-colors ${
                        member.isActive ? '' : 'bg-amber-500/[0.03] opacity-80'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              dir="ltr"
                              className="font-latin text-sm font-bold text-white truncate"
                            >
                              {member.email}
                            </span>
                            {isSelf && (
                              <span className="px-2 py-0.5 rounded-md bg-white/[0.08] text-[11px] font-semibold text-zinc-200">
                                حسابك الحالي
                              </span>
                            )}
                            {!member.isActive && (
                              <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 text-[11px] font-bold">
                                موقوف
                              </span>
                            )}
                          </div>
                          {member.displayName && (
                            <p className="text-xs text-[#A1A1AA] mt-0.5">{member.displayName}</p>
                          )}
                        </div>

                        {/* Controls */}
                        {isSelf ? (
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold shrink-0 self-start sm:self-center ${roleDef.badgeClass}`}
                          >
                            <span>{roleDef.label_ar}</span>
                            <span dir="ltr" className="font-latin text-[10px] opacity-80">
                              {roleDef.label_en}
                            </span>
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
                              className="h-9 px-2.5 rounded-lg bg-[#121215] border border-white/[0.1] text-xs font-bold text-white focus:outline-none focus:border-[#A3E635]/60 cursor-pointer disabled:opacity-50"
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
                              className={`inline-flex items-center gap-1 h-9 px-2.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                                member.isActive
                                  ? 'bg-white/[0.04] hover:bg-amber-500/15 border-white/[0.08] text-zinc-300 hover:text-amber-300'
                                  : 'bg-[#A3E635]/15 hover:bg-[#A3E635]/25 border-[#A3E635]/35 text-[#A3E635]'
                              }`}
                              title={member.isActive ? 'إيقاف الحساب مؤقتاً' : 'إعادة تفعيل الحساب'}
                            >
                              {isBusy ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : member.isActive ? (
                                <>
                                  <UserX className="w-3.5 h-3.5" />
                                  <span>إيقاف</span>
                                </>
                              ) : (
                                <>
                                  <UserCheck className="w-3.5 h-3.5" />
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
                                  className="h-9 px-2.5 rounded-lg bg-red-500 hover:bg-red-600 text-white text-xs font-bold cursor-pointer"
                                >
                                  تأكيد الحذف
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="h-9 px-2 rounded-lg bg-white/[0.08] text-xs text-white cursor-pointer"
                                >
                                  إلغاء
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setConfirmDeleteId(member.adminId)}
                                className="h-9 w-9 inline-flex items-center justify-center rounded-lg bg-white/[0.04] hover:bg-red-500/15 border border-white/[0.08] text-zinc-400 hover:text-red-300 transition-colors cursor-pointer disabled:opacity-50"
                                title="حذف المسؤول"
                                aria-label={`حذف ${member.email}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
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

          {/* Roles Permissions Reference */}
          <section className="rounded-2xl bg-[#1B1B20] border border-white/[0.08] p-5 space-y-3">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-[#A3E635]" />
              <h2 className="text-sm font-bold text-white">دليل الأدوار والصلاحيات</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ADMIN_ROLES_ORDER.map((r) => {
                const def = ROLE_DEFINITIONS[r];
                return (
                  <div
                    key={r}
                    className="rounded-xl bg-[#121215] border border-white/[0.06] p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-xs font-bold ${def.badgeClass}`}
                      >
                        <span>{def.label_ar}</span>
                        <span dir="ltr" className="font-latin text-[10px]">
                          {def.label_en}
                        </span>
                      </span>
                    </div>
                    <ul className="space-y-1 text-xs text-[#A1A1AA] list-disc list-inside">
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
