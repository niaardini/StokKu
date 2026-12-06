import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  SEED_AUDIT,
  SEED_PRODUCTS,
  SEED_SETTINGS,
  SEED_STOCK_IN,
  SEED_STOCK_OUT,
  SEED_SUPPLIERS,
  SEED_USERS,
} from '../data/seed';
import { auth, db, googleProvider } from '../firebase/config';
import { handleFirestoreError, OperationType } from '../firebase/errors';
import {
  commitAddProductBatch,
  commitAddSupplierBatch,
  commitStockInBatch,
  commitStockOutBatch,
  commitStorePreferences,
  commitToggleSupplier,
  commitUpdateProductBatch,
  commitVoidRecordBatch,
  initializeCloudStore,
  syncUserProfiles,
} from '../firebase/firestoreService';
import {
  AuditEntry,
  Language,
  NavPage,
  Product,
  ProductCategory,
  StockInRecord,
  StockOutReason,
  StockOutRecord,
  StockStatus,
  StoreSettings,
  Supplier,
  UserProfile,
} from '../types';

const STORAGE_KEY = 'stokku_app_state_v1';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'warning';
  text: string;
}

export interface StockInLineInput {
  productId: string;
  quantity: number;
  unitCost: number;
}

export interface StockInSubmission {
  date: string; // DD/MM/YYYY
  supplierId: string;
  receiptNo: string;
  note?: string;
  lines: StockInLineInput[];
}

export interface StockOutSubmission {
  productId: string;
  quantity: number;
  date: string; // DD/MM/YYYY
  reason: StockOutReason;
  note?: string;
}

interface PersistedState {
  products: Product[];
  suppliers: Supplier[];
  stockInRecords: StockInRecord[];
  stockOutRecords: StockOutRecord[];
  auditLogs: AuditEntry[];
  users: UserProfile[];
  currentUserId: string;
  settings: StoreSettings;
  lang: Language;
  nextSiNum: number;
  nextSoNum: number;
}

function getInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (parsed.products && parsed.suppliers && parsed.stockInRecords && parsed.stockOutRecords) {
        return {
          products: parsed.products,
          suppliers: parsed.suppliers,
          stockInRecords: parsed.stockInRecords,
          stockOutRecords: parsed.stockOutRecords,
          auditLogs: parsed.auditLogs ?? SEED_AUDIT,
          users: parsed.users ?? SEED_USERS,
          currentUserId: parsed.currentUserId ?? SEED_USERS[0].id,
          settings: parsed.settings ?? SEED_SETTINGS,
          lang: parsed.lang ?? 'ms',
          nextSiNum: parsed.nextSiNum ?? 22,
          nextSoNum: parsed.nextSoNum ?? 27,
        };
      }
    }
  } catch {
    // fallback to seed
  }
  return {
    products: SEED_PRODUCTS,
    suppliers: SEED_SUPPLIERS,
    stockInRecords: SEED_STOCK_IN,
    stockOutRecords: SEED_STOCK_OUT,
    auditLogs: SEED_AUDIT,
    users: SEED_USERS,
    currentUserId: SEED_USERS[0].id,
    settings: SEED_SETTINGS,
    lang: 'ms',
    nextSiNum: 22,
    nextSoNum: 27,
  };
}

export function getStockStatus(product: Product): StockStatus {
  if (product.stock <= 0) return 'Habis';
  if (product.stock < product.minStock) return 'Rendah';
  return 'Cukup';
}

export function formatRM(value: number): string {
  return (
    'RM ' +
    value.toLocaleString('en-MY', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}

export function parseDMYtoISO(dmy: string): string | null {
  const match = dmy.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return null;
  const dd = Number(match[1]);
  const mm = Number(match[2]);
  const yyyy = Number(match[3]);
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return null;
  const d = new Date(yyyy, mm - 1, dd);
  if (d.getFullYear() !== yyyy || d.getMonth() !== mm - 1 || d.getDate() !== dd) return null;
  return `${yyyy}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
}

export function nowTimestampMYT(): string {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `05/12/2026 ${hh}:${min}`;
}

interface CloudMeta {
  storeName: string;
  location: string;
  theme: 'light' | 'dark';
  lang: Language;
  nextSiNum: number;
  nextSoNum: number;
  nextBilNum: number;
  seeded: boolean;
}

interface StokKuContextValue {
  products: Product[];
  suppliers: Supplier[];
  stockInRecords: StockInRecord[];
  stockOutRecords: StockOutRecord[];
  auditLogs: AuditEntry[];
  users: UserProfile[];
  currentUser: UserProfile;
  settings: StoreSettings;
  lang: Language;
  activePage: NavPage;
  preselectedProductId: string | null;
  toasts: ToastMessage[];
  // Firebase state
  authReady: boolean;
  firebaseUser: User | null;
  cloudStoreExists: boolean | null;
  cloudBusy: boolean;
  isCloudSynced: boolean;
  signInWithGoogle: () => Promise<void>;
  signOutFirebase: () => Promise<void>;
  setupCloudWorkspace: (withSampleData: boolean) => Promise<void>;
  // App actions
  setActivePage: (page: NavPage, preselectProductId?: string | null) => void;
  toggleLanguage: () => void;
  dismissToast: (id: string) => void;
  showToast: (type: ToastMessage['type'], text: string) => void;
  recordStockIn: (input: StockInSubmission) => { ok: boolean; error?: string };
  recordStockOut: (input: StockOutSubmission) => { ok: boolean; error?: string };
  voidStockIn: (recordId: string, reason: string) => { ok: boolean; error?: string };
  voidStockOut: (recordId: string, reason: string) => { ok: boolean; error?: string };
  addProduct: (input: {
    name: string;
    category: ProductCategory;
    unitPrice: number;
    stock: number;
    unitLabel: string;
    minStock: number;
  }) => Product;
  updateProduct: (id: string, updates: Partial<Product>) => void;
  addSupplier: (input: { name: string; location: string; phone: string; contactPerson: string }) => Supplier;
  toggleSupplierActive: (id: string) => void;
  switchUser: (userId: string) => void;
  updateSettings: (updates: Partial<StoreSettings>) => void;
  resetDemoData: () => void;
}

const StokKuContext = createContext<StokKuContextValue | null>(null);

export const StokKuProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [localState, setLocalState] = useState<PersistedState>(getInitialState);
  const [activePage, setActivePageState] = useState<NavPage>('dashboard');
  const [preselectedProductId, setPreselectedProductId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Firebase Auth & Cloud Store State
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [cloudStoreExists, setCloudStoreExists] = useState<boolean | null>(null);
  const [cloudMeta, setCloudMeta] = useState<CloudMeta | null>(null);
  const [cloudBusy, setCloudBusy] = useState(false);

  const [cloudProducts, setCloudProducts] = useState<Product[]>([]);
  const [cloudSuppliers, setCloudSuppliers] = useState<Supplier[]>([]);
  const [cloudStockIn, setCloudStockIn] = useState<StockInRecord[]>([]);
  const [cloudStockOut, setCloudStockOut] = useState<StockOutRecord[]>([]);
  const [cloudAudit, setCloudAudit] = useState<AuditEntry[]>([]);

  const isCloudSynced = Boolean(authReady && firebaseUser && cloudStoreExists);

  // Persist local state fallback
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(localState));
    } catch {
      // ignore storage quota errors
    }
  }, [localState]);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        void syncUserProfiles({
          uid: user.uid,
          displayName: user.displayName || user.email?.split('@')[0] || 'Pengguna StokKu',
          email: user.email || '',
        }).catch((err) => {
          console.error('Profile sync error:', err);
        });
      } else {
        setCloudStoreExists(null);
        setCloudMeta(null);
        setCloudProducts([]);
        setCloudSuppliers([]);
        setCloudStockIn([]);
        setCloudStockOut([]);
        setCloudAudit([]);
      }
    });
    return unsub;
  }, []);

  // Listen to root store doc ONLY when authReady && firebaseUser
  const uid = firebaseUser?.uid ?? null;
  useEffect(() => {
    if (!authReady || !uid) return;
    const storePath = `stores/${uid}`;
    const unsubscribe = onSnapshot(
      doc(db, 'stores', uid),
      (snap) => {
        if (!snap.exists()) {
          setCloudStoreExists(false);
          setCloudMeta(null);
          return;
        }
        const d = snap.data();
        setCloudStoreExists(true);
        setCloudMeta({
          storeName: String(d.storeName ?? 'Kedai Runcit Berkat Jaya'),
          location: String(d.location ?? 'Shah Alam, Selangor'),
          theme: d.theme === 'dark' ? 'dark' : 'light',
          lang: d.lang === 'en' ? 'en' : 'ms',
          nextSiNum: Number(d.nextSiNum ?? 1),
          nextSoNum: Number(d.nextSoNum ?? 1),
          nextBilNum: Number(d.nextBilNum ?? 1),
          seeded: Boolean(d.seeded),
        });
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, storePath);
      }
    );
    return unsubscribe;
  }, [authReady, uid]);

  // Attach subcollection onSnapshot listeners ONLY when authReady && uid && cloudStoreExists
  useEffect(() => {
    if (!authReady || !uid || cloudStoreExists !== true) return;

    const prodPath = `stores/${uid}/products`;
    const unsubProducts = onSnapshot(
      query(collection(db, 'stores', uid, 'products'), where('ownerId', '==', uid), limit(100)),
      (snap) => {
        const list: Product[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            bil: Number(d.bil ?? 1),
            sku: String(d.sku ?? ''),
            category: d.category as ProductCategory,
            name: String(d.name ?? ''),
            unitPrice: Number(d.unitPrice ?? 0),
            stock: Number(d.stock ?? 0),
            unitLabel: String(d.unitLabel ?? 'unit'),
            minStock: Number(d.minStock ?? 0),
            active: Boolean(d.active ?? true),
          };
        });
        list.sort((a, b) => a.bil - b.bil);
        setCloudProducts(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, prodPath);
      }
    );

    const supPath = `stores/${uid}/suppliers`;
    const unsubSuppliers = onSnapshot(
      query(collection(db, 'stores', uid, 'suppliers'), where('ownerId', '==', uid), limit(50)),
      (snap) => {
        const list: Supplier[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            name: String(d.name ?? ''),
            location: String(d.location ?? ''),
            phone: String(d.phone ?? '-'),
            contactPerson: String(d.contactPerson ?? '-'),
            active: Boolean(d.active ?? true),
          };
        });
        list.sort((a, b) => a.name.localeCompare(b.name));
        setCloudSuppliers(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, supPath);
      }
    );

    const siPath = `stores/${uid}/stockIn`;
    const unsubStockIn = onSnapshot(
      query(collection(db, 'stores', uid, 'stockIn'), where('ownerId', '==', uid), limit(100)),
      (snap) => {
        const list: StockInRecord[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            logId: String(d.logId ?? ''),
            date: String(d.date ?? ''),
            isoDate: String(d.isoDate ?? ''),
            productId: String(d.productId ?? ''),
            productSku: String(d.productSku ?? ''),
            productName: String(d.productName ?? ''),
            quantity: Number(d.quantity ?? 0),
            unitCost: Number(d.unitCost ?? 0),
            supplierId: String(d.supplierId ?? ''),
            supplierName: String(d.supplierName ?? ''),
            receiptNo: String(d.receiptNo ?? ''),
            note: d.note ? String(d.note) : undefined,
            recordedBy: String(d.recordedBy ?? ''),
            status: d.status === 'Batal' ? 'Batal' : 'Aktif',
            voidReason: d.voidReason ? String(d.voidReason) : undefined,
          };
        });
        list.sort((a, b) => b.isoDate.localeCompare(a.isoDate) || b.logId.localeCompare(a.logId));
        setCloudStockIn(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, siPath);
      }
    );

    const soPath = `stores/${uid}/stockOut`;
    const unsubStockOut = onSnapshot(
      query(collection(db, 'stores', uid, 'stockOut'), where('ownerId', '==', uid), limit(100)),
      (snap) => {
        const list: StockOutRecord[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            logId: String(d.logId ?? ''),
            date: String(d.date ?? ''),
            isoDate: String(d.isoDate ?? ''),
            productId: String(d.productId ?? ''),
            productSku: String(d.productSku ?? ''),
            productName: String(d.productName ?? ''),
            quantity: Number(d.quantity ?? 0),
            reason: d.reason as StockOutReason,
            note: d.note ? String(d.note) : undefined,
            recordedBy: String(d.recordedBy ?? ''),
            status: d.status === 'Batal' ? 'Batal' : 'Aktif',
            voidReason: d.voidReason ? String(d.voidReason) : undefined,
          };
        });
        list.sort((a, b) => b.isoDate.localeCompare(a.isoDate) || b.logId.localeCompare(a.logId));
        setCloudStockOut(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, soPath);
      }
    );

    const audPath = `stores/${uid}/auditLogs`;
    const unsubAudit = onSnapshot(
      query(collection(db, 'stores', uid, 'auditLogs'), where('ownerId', '==', uid), limit(50)),
      (snap) => {
        const list: AuditEntry[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            timestamp: String(d.timestamp ?? ''),
            user: String(d.user ?? ''),
            action: d.action as AuditEntry['action'],
            targetId: String(d.targetId ?? ''),
            summary: String(d.summary ?? ''),
          };
        });
        list.sort((a, b) => b.timestamp.localeCompare(a.timestamp) || b.id.localeCompare(a.id));
        setCloudAudit(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, audPath);
      }
    );

    return () => {
      unsubProducts();
      unsubSuppliers();
      unsubStockIn();
      unsubStockOut();
      unsubAudit();
    };
  }, [authReady, uid, cloudStoreExists]);

  // Active resolved state (Cloud when authenticated & initialized, Local fallback otherwise)
  const products = isCloudSynced ? cloudProducts : localState.products;
  const suppliers = isCloudSynced ? cloudSuppliers : localState.suppliers;
  const stockInRecords = isCloudSynced ? cloudStockIn : localState.stockInRecords;
  const stockOutRecords = isCloudSynced ? cloudStockOut : localState.stockOutRecords;
  const auditLogs = isCloudSynced ? cloudAudit : localState.auditLogs;
  const lang = isCloudSynced && cloudMeta ? cloudMeta.lang : localState.lang;
  const settings: StoreSettings = useMemo(() => {
    if (isCloudSynced && cloudMeta) {
      return {
        storeName: cloudMeta.storeName,
        location: cloudMeta.location,
        currency: 'RM',
        theme: cloudMeta.theme,
        defaultPageSize: 50,
      };
    }
    return localState.settings;
  }, [isCloudSynced, cloudMeta, localState.settings]);

  // Sync HTML theme & lang classes
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.lang = lang;
  }, [settings.theme, lang]);

  const currentUser = useMemo(() => {
    if (firebaseUser) {
      const name = firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Pengguna';
      const words = name.split(/\s+/).filter(Boolean);
      const initials =
        words.length >= 2
          ? `${words[0][0]}${words[1][0]}`.toUpperCase()
          : name.slice(0, 2).toUpperCase();
      return {
        id: firebaseUser.uid,
        initials,
        name,
        roleMs: 'Akaun Google (Firebase)',
        roleEn: 'Google Account (Firebase)',
        email: firebaseUser.email || '',
        active: true,
      };
    }
    return localState.users.find((u) => u.id === localState.currentUserId) ?? localState.users[0];
  }, [firebaseUser, localState.users, localState.currentUserId]);

  const showToast = (type: ToastMessage['type'], text: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const setActivePage = (page: NavPage, preselectId: string | null = null) => {
    setPreselectedProductId(preselectId);
    setActivePageState(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const signInWithGoogle = async () => {
    setCloudBusy(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (cred.user && !cred.user.emailVerified) {
        showToast(
          'warning',
          lang === 'ms'
            ? 'Akaun berjaya log masuk, tetapi e-mel belum disahkan untuk menulis ke Firestore.'
            : 'Signed in, but your email is not verified for Firestore writes.'
        );
      } else {
        showToast(
          'success',
          lang === 'ms' ? 'Berjaya log masuk dengan Google.' : 'Signed in with Google.'
        );
      }
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: string }).code ?? '')
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        showToast(
          'warning',
          lang === 'ms' ? 'Log masuk Google dibatalkan.' : 'Google sign-in was cancelled.'
        );
      } else if (code === 'auth/popup-blocked') {
        showToast(
          'error',
          lang === 'ms'
            ? 'Tetingkap log masuk disekat oleh pelayar. Sila benarkan pop-up dan cuba lagi.'
            : 'Sign-in popup was blocked by your browser. Please allow popups and try again.'
        );
      } else if (code === 'auth/unauthorized-domain') {
        showToast(
          'error',
          lang === 'ms'
            ? 'Domain aplikasi ini belum dibenarkan dalam tetapan Firebase Authentication.'
            : 'This app domain is not authorized in Firebase Authentication settings.'
        );
      } else {
        const msg = error instanceof Error ? error.message : String(error);
        showToast('error', msg);
      }
    } finally {
      setCloudBusy(false);
    }
  };

  const signOutFirebase = async () => {
    setCloudBusy(true);
    try {
      await signOut(auth);
      showToast(
        'warning',
        lang === 'ms' ? 'Telah log keluar daripada Firebase.' : 'Signed out from Firebase.'
      );
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      showToast('error', msg);
    } finally {
      setCloudBusy(false);
    }
  };

  const setupCloudWorkspace = async (withSampleData: boolean) => {
    if (!firebaseUser) return;
    setCloudBusy(true);
    try {
      await initializeCloudStore({
        uid: firebaseUser.uid,
        storeName: localState.settings.storeName,
        location: localState.settings.location,
        theme: localState.settings.theme,
        lang: localState.lang,
        withSampleData,
      });
      showToast(
        'success',
        lang === 'ms'
          ? withSampleData
            ? 'Pangkalan data Firestore berjaya disediakan dengan 16 SKU contoh.'
            : 'Ruang kerja kedai Firestore berjaya dicipta.'
          : withSampleData
          ? 'Firestore database initialized with 16 sample SKUs.'
          : 'Firestore store workspace created.'
      );
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      showToast('error', msg);
    } finally {
      setCloudBusy(false);
    }
  };

  const toggleLanguage = () => {
    const nextLang: Language = lang === 'ms' ? 'en' : 'ms';
    if (isCloudSynced && firebaseUser) {
      void commitStorePreferences(firebaseUser.uid, settings, nextLang);
    } else {
      setLocalState((prev) => ({
        ...prev,
        lang: nextLang,
      }));
    }
  };

  const recordStockIn = (input: StockInSubmission): { ok: boolean; error?: string } => {
    const isoDate = parseDMYtoISO(input.date);
    if (!isoDate) {
      return {
        ok: false,
        error:
          lang === 'ms'
            ? 'Format tarikh tidak sah. Sila guna format DD/MM/YYYY.'
            : 'Invalid date format. Please use DD/MM/YYYY.',
      };
    }

    const receiptClean = input.receiptNo.trim();
    if (!/^[A-Za-z0-9-/]{3,40}$/.test(receiptClean)) {
      return {
        ok: false,
        error:
          lang === 'ms'
            ? 'No. Resit mestilah 3–40 aksara (huruf, nombor, -, /).'
            : 'Receipt No. must be 3–40 characters (letters, numbers, -, /).',
      };
    }

    const supplier = suppliers.find((s) => s.id === input.supplierId);
    if (!supplier) {
      return {
        ok: false,
        error: lang === 'ms' ? 'Sila pilih pembekal yang sah.' : 'Please select a valid supplier.',
      };
    }

    if (input.lines.length === 0) {
      return {
        ok: false,
        error:
          lang === 'ms'
            ? 'Sila masukkan sekurang-kurangnya satu baris barang.'
            : 'Please add at least one line item.',
      };
    }

    for (const line of input.lines) {
      if (!Number.isInteger(line.quantity) || line.quantity <= 0) {
        return {
          ok: false,
          error:
            lang === 'ms'
              ? 'Kuantiti Masuk mestilah nombor bulat positif (> 0).'
              : 'Stock-In quantity must be a positive whole number (> 0).',
        };
      }
      if (Number.isNaN(line.unitCost) || line.unitCost < 0) {
        return {
          ok: false,
          error: lang === 'ms' ? 'Kos Seunit tidak sah.' : 'Invalid unit cost.',
        };
      }
    }

    const newRecords: StockInRecord[] = [];
    const qtyByProduct = new Map<string, number>();
    let seq = isCloudSynced && cloudMeta ? cloudMeta.nextSiNum : localState.nextSiNum;
    const generatedIds: string[] = [];

    for (const line of input.lines) {
      const prod = products.find((p) => p.id === line.productId);
      if (!prod) continue;
      const logId = `SI-${String(seq).padStart(4, '0')}`;
      seq += 1;
      generatedIds.push(logId);
      qtyByProduct.set(prod.id, (qtyByProduct.get(prod.id) ?? 0) + line.quantity);
      newRecords.push({
        id: `si-${Date.now()}-${seq}`,
        logId,
        date: input.date.trim(),
        isoDate,
        productId: prod.id,
        productSku: prod.sku,
        productName: prod.name,
        quantity: line.quantity,
        unitCost: line.unitCost,
        supplierId: supplier.id,
        supplierName: supplier.name,
        receiptNo: receiptClean.toUpperCase(),
        note: input.note?.trim() || undefined,
        recordedBy: currentUser.name,
        status: 'Aktif',
      });
    }

    const totalUnits = input.lines.reduce((sum, l) => sum + l.quantity, 0);
    const audit: AuditEntry = {
      id: `aud-${Date.now()}`,
      timestamp: nowTimestampMYT(),
      user: currentUser.name,
      action: 'STOK_MASUK',
      targetId: generatedIds.join(' / '),
      summary: `Tambah ${totalUnits} unit (${newRecords.length} baris) · Resit ${receiptClean.toUpperCase()} · ${supplier.name}`,
    };

    if (isCloudSynced && firebaseUser) {
      void commitStockInBatch({
        uid: firebaseUser.uid,
        nextSiNum: seq,
        records: newRecords,
        qtyByProduct,
        audit,
      }).catch((err) => {
        showToast('error', err instanceof Error ? err.message : String(err));
      });
    } else {
      setLocalState((prev) => ({
        ...prev,
        products: prev.products.map((p) => {
          const addQty = qtyByProduct.get(p.id);
          return addQty ? { ...p, stock: p.stock + addQty } : p;
        }),
        stockInRecords: [...newRecords.reverse(), ...prev.stockInRecords],
        auditLogs: [audit, ...prev.auditLogs],
        nextSiNum: seq,
      }));
    }

    showToast(
      'success',
      lang === 'ms'
        ? `Stok Masuk disimpan (${generatedIds.join(', ')}) · +${totalUnits} unit dikemas kini.`
        : `Stock-In saved (${generatedIds.join(', ')}) · +${totalUnits} units updated.`
    );
    return { ok: true };
  };

  const recordStockOut = (input: StockOutSubmission): { ok: boolean; error?: string } => {
    const isoDate = parseDMYtoISO(input.date);
    if (!isoDate) {
      return {
        ok: false,
        error:
          lang === 'ms'
            ? 'Format tarikh tidak sah. Sila guna format DD/MM/YYYY.'
            : 'Invalid date format. Please use DD/MM/YYYY.',
      };
    }

    const prod = products.find((p) => p.id === input.productId);
    if (!prod) {
      return {
        ok: false,
        error: lang === 'ms' ? 'Barang tidak dijumpai.' : 'Product not found.',
      };
    }

    if (!Number.isInteger(input.quantity) || input.quantity <= 0) {
      return {
        ok: false,
        error:
          lang === 'ms'
            ? 'Kuantiti Keluar mestilah nombor bulat positif (> 0).'
            : 'Stock-Out quantity must be a positive whole number (> 0).',
      };
    }

    if (input.quantity > prod.stock) {
      return {
        ok: false,
        error:
          lang === 'ms'
            ? `Stok tidak mencukupi! Baki semasa ${prod.name} ialah ${prod.stock} ${prod.unitLabel}.`
            : `Insufficient stock! Current balance for ${prod.name} is ${prod.stock} ${prod.unitLabel}.`,
      };
    }

    const currentSoNum = isCloudSynced && cloudMeta ? cloudMeta.nextSoNum : localState.nextSoNum;
    const logId = `SO-${String(currentSoNum).padStart(4, '0')}`;
    const newRecord: StockOutRecord = {
      id: `so-${Date.now()}`,
      logId,
      date: input.date.trim(),
      isoDate,
      productId: prod.id,
      productSku: prod.sku,
      productName: prod.name,
      quantity: input.quantity,
      reason: input.reason,
      note: input.note?.trim() || undefined,
      recordedBy: currentUser.name,
      status: 'Aktif',
    };

    const audit: AuditEntry = {
      id: `aud-${Date.now()}`,
      timestamp: nowTimestampMYT(),
      user: currentUser.name,
      action: 'STOK_KELUAR',
      targetId: logId,
      summary: `Keluarkan ${input.quantity} ${prod.unitLabel} ${prod.name} (Sebab: ${input.reason})`,
    };

    if (isCloudSynced && firebaseUser) {
      void commitStockOutBatch({
        uid: firebaseUser.uid,
        nextSoNum: currentSoNum + 1,
        record: newRecord,
        audit,
      }).catch((err) => {
        showToast('error', err instanceof Error ? err.message : String(err));
      });
    } else {
      setLocalState((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === prod.id ? { ...p, stock: p.stock - input.quantity } : p
        ),
        stockOutRecords: [newRecord, ...prev.stockOutRecords],
        auditLogs: [audit, ...prev.auditLogs],
        nextSoNum: prev.nextSoNum + 1,
      }));
    }

    showToast(
      'success',
      lang === 'ms'
        ? `Stok Keluar ${logId} disimpan · −${input.quantity} ${prod.unitLabel} ${prod.name}.`
        : `Stock-Out ${logId} saved · −${input.quantity} ${prod.unitLabel} ${prod.name}.`
    );
    return { ok: true };
  };

  const voidStockIn = (recordId: string, reason: string): { ok: boolean; error?: string } => {
    const rec = stockInRecords.find((r) => r.id === recordId);
    if (!rec || rec.status === 'Batal') {
      return { ok: false, error: 'Rekod tidak sah atau sudah dibatalkan.' };
    }
    const prod = products.find((p) => p.id === rec.productId);
    if (prod && prod.stock < rec.quantity) {
      return {
        ok: false,
        error:
          lang === 'ms'
            ? `Tidak boleh membatalkan ${rec.logId}: stok semasa (${prod.stock}) kurang daripada kuantiti masuk (${rec.quantity}).`
            : `Cannot void ${rec.logId}: current stock (${prod.stock}) is less than stock-in quantity (${rec.quantity}).`,
      };
    }

    const cleanReason = reason.trim() || 'Dibatalkan oleh pengguna';
    const audit: AuditEntry = {
      id: `aud-${Date.now()}`,
      timestamp: nowTimestampMYT(),
      user: currentUser.name,
      action: 'BATAL_REKOD',
      targetId: rec.logId,
      summary: `Batalkan rekod ${rec.logId} (${rec.productName}, ${rec.quantity} unit) · ${cleanReason}`,
    };

    if (isCloudSynced && firebaseUser) {
      void commitVoidRecordBatch({
        uid: firebaseUser.uid,
        kind: 'stockIn',
        recordId,
        productId: rec.productId,
        stockDelta: -rec.quantity,
        voidReason: cleanReason,
        audit,
      }).catch((err) => {
        showToast('error', err instanceof Error ? err.message : String(err));
      });
    } else {
      setLocalState((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === rec.productId ? { ...p, stock: Math.max(0, p.stock - rec.quantity) } : p
        ),
        stockInRecords: prev.stockInRecords.map((r) =>
          r.id === recordId ? { ...r, status: 'Batal', voidReason: cleanReason } : r
        ),
        auditLogs: [audit, ...prev.auditLogs],
      }));
    }

    showToast(
      'warning',
      lang === 'ms'
        ? `Rekod ${rec.logId} telah dibatalkan dan stok dilaraskan.`
        : `Record ${rec.logId} voided and stock adjusted.`
    );
    return { ok: true };
  };

  const voidStockOut = (recordId: string, reason: string): { ok: boolean; error?: string } => {
    const rec = stockOutRecords.find((r) => r.id === recordId);
    if (!rec || rec.status === 'Batal') {
      return { ok: false, error: 'Rekod tidak sah atau sudah dibatalkan.' };
    }

    const cleanReason = reason.trim() || 'Dibatalkan oleh pengguna';
    const audit: AuditEntry = {
      id: `aud-${Date.now()}`,
      timestamp: nowTimestampMYT(),
      user: currentUser.name,
      action: 'BATAL_REKOD',
      targetId: rec.logId,
      summary: `Batalkan rekod ${rec.logId} (${rec.productName}, +${rec.quantity} dipulangkan) · ${cleanReason}`,
    };

    if (isCloudSynced && firebaseUser) {
      void commitVoidRecordBatch({
        uid: firebaseUser.uid,
        kind: 'stockOut',
        recordId,
        productId: rec.productId,
        stockDelta: rec.quantity,
        voidReason: cleanReason,
        audit,
      }).catch((err) => {
        showToast('error', err instanceof Error ? err.message : String(err));
      });
    } else {
      setLocalState((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === rec.productId ? { ...p, stock: p.stock + rec.quantity } : p
        ),
        stockOutRecords: prev.stockOutRecords.map((r) =>
          r.id === recordId ? { ...r, status: 'Batal', voidReason: cleanReason } : r
        ),
        auditLogs: [audit, ...prev.auditLogs],
      }));
    }

    showToast(
      'warning',
      lang === 'ms'
        ? `Rekod ${rec.logId} dibatalkan dan ${rec.quantity} unit dipulangkan ke stok.`
        : `Record ${rec.logId} voided and ${rec.quantity} units restored to stock.`
    );
    return { ok: true };
  };

  const addProduct = (input: {
    name: string;
    category: ProductCategory;
    unitPrice: number;
    stock: number;
    unitLabel: string;
    minStock: number;
  }): Product => {
    const nextBil = products.reduce((max, p) => Math.max(max, p.bil), 0) + 1;
    const sku = `STK-${String(nextBil).padStart(4, '0')}`;
    const created: Product = {
      id: `prod-${Date.now()}`,
      bil: nextBil,
      sku,
      category: input.category,
      name: input.name.trim(),
      unitPrice: Number(input.unitPrice.toFixed(2)),
      stock: Math.max(0, Math.floor(input.stock)),
      unitLabel: input.unitLabel.trim() || 'unit',
      minStock: Math.max(0, Math.floor(input.minStock)),
      active: true,
    };

    const audit: AuditEntry = {
      id: `aud-${Date.now()}`,
      timestamp: nowTimestampMYT(),
      user: currentUser.name,
      action: 'PRODUK',
      targetId: sku,
      summary: `Tambah barang baharu: ${created.name} (${formatRM(created.unitPrice)}, stok awal ${created.stock} ${created.unitLabel})`,
    };

    if (isCloudSynced && firebaseUser) {
      void commitAddProductBatch({
        uid: firebaseUser.uid,
        nextBilNum: nextBil + 1,
        product: created,
        audit,
      }).catch((err) => {
        showToast('error', err instanceof Error ? err.message : String(err));
      });
    } else {
      setLocalState((prev) => ({
        ...prev,
        products: [...prev.products, created],
        auditLogs: [audit, ...prev.auditLogs],
      }));
    }

    showToast(
      'success',
      lang === 'ms'
        ? `Barang baharu ${created.name} (${sku}) ditambah.`
        : `New product ${created.name} (${sku}) added.`
    );
    return created;
  };

  const updateProduct = (id: string, updates: Partial<Product>) => {
    const target = products.find((p) => p.id === id);
    if (!target) return;
    const merged: Product = { ...target, ...updates };

    const audit: AuditEntry = {
      id: `aud-${Date.now()}`,
      timestamp: nowTimestampMYT(),
      user: currentUser.name,
      action: 'PRODUK',
      targetId: target.sku,
      summary: `Kemas kini maklumat barang: ${merged.name}`,
    };

    if (isCloudSynced && firebaseUser) {
      void commitUpdateProductBatch({
        uid: firebaseUser.uid,
        product: merged,
        audit,
      }).catch((err) => {
        showToast('error', err instanceof Error ? err.message : String(err));
      });
    } else {
      setLocalState((prev) => ({
        ...prev,
        products: prev.products.map((p) => (p.id === id ? merged : p)),
        auditLogs: [audit, ...prev.auditLogs],
      }));
    }

    showToast(
      'success',
      lang === 'ms' ? `Maklumat ${merged.name} dikemas kini.` : `Updated ${merged.name}.`
    );
  };

  const addSupplier = (input: {
    name: string;
    location: string;
    phone: string;
    contactPerson: string;
  }): Supplier => {
    const created: Supplier = {
      id: `sup-${Date.now()}`,
      name: input.name.trim(),
      location: input.location.trim() || 'Selangor',
      phone: input.phone.trim() || '-',
      contactPerson: input.contactPerson.trim() || '-',
      active: true,
    };
    const audit: AuditEntry = {
      id: `aud-${Date.now()}`,
      timestamp: nowTimestampMYT(),
      user: currentUser.name,
      action: 'PEMBEKAL',
      targetId: created.id,
      summary: `Daftar pembekal baharu: ${created.name} (${created.location})`,
    };

    if (isCloudSynced && firebaseUser) {
      void commitAddSupplierBatch({
        uid: firebaseUser.uid,
        supplier: created,
        audit,
      }).catch((err) => {
        showToast('error', err instanceof Error ? err.message : String(err));
      });
    } else {
      setLocalState((prev) => ({
        ...prev,
        suppliers: [...prev.suppliers, created],
        auditLogs: [audit, ...prev.auditLogs],
      }));
    }

    showToast(
      'success',
      lang === 'ms' ? `Pembekal ${created.name} berjaya ditambah.` : `Supplier ${created.name} added.`
    );
    return created;
  };

  const toggleSupplierActive = (id: string) => {
    const target = suppliers.find((s) => s.id === id);
    if (!target) return;
    if (isCloudSynced && firebaseUser) {
      void commitToggleSupplier(firebaseUser.uid, id, !target.active).catch((err) => {
        showToast('error', err instanceof Error ? err.message : String(err));
      });
    } else {
      setLocalState((prev) => ({
        ...prev,
        suppliers: prev.suppliers.map((s) => (s.id === id ? { ...s, active: !s.active } : s)),
      }));
    }
  };

  const switchUser = (userId: string) => {
    const target = localState.users.find((u) => u.id === userId);
    if (!target) return;
    setLocalState((prev) => ({
      ...prev,
      currentUserId: userId,
    }));
    showToast(
      'success',
      lang === 'ms'
        ? `Pengguna aktif ditukar kepada ${target.name}.`
        : `Active user switched to ${target.name}.`
    );
  };

  const updateSettings = (updates: Partial<StoreSettings>) => {
    const nextSettings: StoreSettings = { ...settings, ...updates };
    if (isCloudSynced && firebaseUser) {
      void commitStorePreferences(firebaseUser.uid, nextSettings, lang).catch((err) => {
        showToast('error', err instanceof Error ? err.message : String(err));
      });
    } else {
      setLocalState((prev) => ({
        ...prev,
        settings: nextSettings,
      }));
    }
  };

  const resetDemoData = () => {
    const fresh: PersistedState = {
      products: SEED_PRODUCTS,
      suppliers: SEED_SUPPLIERS,
      stockInRecords: SEED_STOCK_IN,
      stockOutRecords: SEED_STOCK_OUT,
      auditLogs: SEED_AUDIT,
      users: SEED_USERS,
      currentUserId: SEED_USERS[0].id,
      settings: SEED_SETTINGS,
      lang: localState.lang,
      nextSiNum: 22,
      nextSoNum: 27,
    };
    setLocalState(fresh);
    showToast(
      'success',
      lang === 'ms'
        ? 'Data demo tempatan StokKu telah ditetapkan semula.'
        : 'StokKu local demo data has been reset.'
    );
  };

  return (
    <StokKuContext.Provider
      value={{
        products,
        suppliers,
        stockInRecords,
        stockOutRecords,
        auditLogs,
        users: localState.users,
        currentUser,
        settings,
        lang,
        activePage,
        preselectedProductId,
        toasts,
        authReady,
        firebaseUser,
        cloudStoreExists,
        cloudBusy,
        isCloudSynced,
        signInWithGoogle,
        signOutFirebase,
        setupCloudWorkspace,
        setActivePage,
        toggleLanguage,
        dismissToast,
        showToast,
        recordStockIn,
        recordStockOut,
        voidStockIn,
        voidStockOut,
        addProduct,
        updateProduct,
        addSupplier,
        toggleSupplierActive,
        switchUser,
        updateSettings,
        resetDemoData,
      }}
    >
      {children}
    </StokKuContext.Provider>
  );
};

export function useStokKu() {
  const ctx = useContext(StokKuContext);
  if (!ctx) throw new Error('useStokKu must be used inside StokKuProvider');
  return ctx;
}
