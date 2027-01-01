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
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db, googleProvider } from '../firebase/config';
import {
  canDeleteCatalogRole,
  canEditCatalogRole,
  canManageAdmins,
  emailToAdminDocId,
  isAdminRole,
  isBootstrappedOwnerEmail,
  normalizeEmail,
  type AdminRole,
} from '../utils/adminRoles';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  role: AdminRole | null;
  isOwner: boolean;
  isBootstrappedOwner: boolean;
  canEditCatalog: boolean;
  canDeleteCatalog: boolean;
  checkingAdmin: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [role, setRole] = useState<AdminRole | null>(null);
  const [checkingAdmin, setCheckingAdmin] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError(null);

      if (!nextUser) {
        setRole(null);
        setCheckingAdmin(false);
        setAuthReady(true);
        return;
      }

      setCheckingAdmin(true);
      try {
        if (nextUser.emailVerified && nextUser.email) {
          const normalized = normalizeEmail(nextUser.email);
          if (isBootstrappedOwnerEmail(normalized)) {
            setRole('owner');
          } else {
            const adminDocId = emailToAdminDocId(normalized);
            const adminSnap = await getDoc(doc(db, 'admins', adminDocId));
            if (adminSnap.exists()) {
              const data = adminSnap.data();
              if (
                data?.isActive === true &&
                typeof data?.email === 'string' &&
                normalizeEmail(data.email) === normalized &&
                isAdminRole(data?.role)
              ) {
                setRole(data.role);
              } else {
                setRole(null);
              }
            } else {
              setRole(null);
            }
          }
        } else {
          setRole(null);
        }
      } catch {
        setRole(null);
      } finally {
        setCheckingAdmin(false);
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر إتمام تسجيل الدخول.';
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('تم إغلاق نافذة تسجيل الدخول قبل إتمام العملية.');
      } else if (msg.includes('popup-blocked')) {
        setAuthError('تم حظر النافذة المنبثقة من المتصفح. يرجى السماح بالنوافذ المنبثقة والمحاولة مجدداً.');
      } else {
        setAuthError('تعذر تسجيل الدخول بحساب Google. يرجى المحاولة مرة أخرى.');
      }
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
  }, []);

  const isAdmin = role !== null;
  const isOwner = canManageAdmins(role);
  const isBootstrappedOwner = isBootstrappedOwnerEmail(user?.email);
  const canEditCatalog = canEditCatalogRole(role);
  const canDeleteCatalog = canDeleteCatalogRole(role);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      authReady,
      isAdmin,
      role,
      isOwner,
      isBootstrappedOwner,
      canEditCatalog,
      canDeleteCatalog,
      checkingAdmin,
      authError,
      signInWithGoogle,
      signOutUser,
    }),
    [
      user,
      authReady,
      isAdmin,
      role,
      isOwner,
      isBootstrappedOwner,
      canEditCatalog,
      canDeleteCatalog,
      checkingAdmin,
      authError,
      signInWithGoogle,
      signOutUser,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
