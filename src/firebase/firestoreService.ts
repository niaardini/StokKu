import {
  doc,
  increment,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  SEED_AUDIT,
  SEED_PRODUCTS,
  SEED_STOCK_IN,
  SEED_STOCK_OUT,
  SEED_SUPPLIERS,
} from '../data/seed';
import {
  AuditEntry,
  Language,
  Product,
  StockInRecord,
  StockOutRecord,
  StoreSettings,
  Supplier,
} from '../types';
import { db } from './config';
import { handleFirestoreError, OperationType } from './errors';
import {
  clampStr,
  MAX_AUDIT_SUMMARY_LEN,
  MAX_CONTACT_LEN,
  MAX_LOCATION_LEN,
  MAX_NOTE_LEN,
  MAX_PHONE_LEN,
  MAX_PRODUCT_NAME_LEN,
  MAX_STORE_NAME_LEN,
  MAX_SUPPLIER_NAME_LEN,
  MAX_UNIT_LABEL_LEN,
  MAX_USER_NAME_LEN,
  MAX_VOID_REASON_LEN,
} from './validation';

export async function syncUserProfiles(params: {
  uid: string;
  displayName: string;
  email: string;
}): Promise<void> {
  const { uid, displayName, email } = params;
  const cleanName = clampStr(displayName, MAX_USER_NAME_LEN, 'Pengguna StokKu');
  const words = cleanName.split(/\s+/).filter(Boolean);
  const initials =
    words.length >= 2
      ? `${words[0][0]}${words[1][0]}`.toUpperCase()
      : cleanName.slice(0, 2).toUpperCase();

  const publicPath = `users/${uid}/public/profile`;
  const privatePath = `users/${uid}/private/info`;

  try {
    await setDoc(
      doc(db, 'users', uid, 'public', 'profile'),
      {
        uid,
        displayName: cleanName,
        initials,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, publicPath);
  }

  if (email) {
    try {
      await setDoc(
        doc(db, 'users', uid, 'private', 'info'),
        {
          uid,
          email: clampStr(email, 160),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, privatePath);
    }
  }
}

export async function initializeCloudStore(params: {
  uid: string;
  storeName: string;
  location: string;
  theme: 'light' | 'dark';
  lang: Language;
  withSampleData: boolean;
}): Promise<void> {
  const { uid, storeName, location, theme, lang, withSampleData } = params;
  const storePath = `stores/${uid}`;
  const batch = writeBatch(db);

  batch.set(doc(db, 'stores', uid), {
    ownerId: uid,
    storeName: clampStr(storeName, MAX_STORE_NAME_LEN, 'Kedai Runcit Berkat Jaya'),
    location: clampStr(location, MAX_LOCATION_LEN, 'Shah Alam, Selangor'),
    currency: 'RM',
    theme,
    lang,
    nextSiNum: withSampleData ? 22 : 1,
    nextSoNum: withSampleData ? 27 : 1,
    nextBilNum: withSampleData ? 17 : 1,
    seeded: withSampleData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  if (withSampleData) {
    for (const p of SEED_PRODUCTS) {
      batch.set(doc(db, 'stores', uid, 'products', p.id), {
        ownerId: uid,
        bil: Math.round(p.bil),
        sku: p.sku,
        category: p.category,
        name: clampStr(p.name, MAX_PRODUCT_NAME_LEN),
        unitPrice: Number(p.unitPrice.toFixed(2)),
        stock: Math.round(p.stock),
        unitLabel: clampStr(p.unitLabel, MAX_UNIT_LABEL_LEN, 'unit'),
        minStock: Math.round(p.minStock),
        active: p.active,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const s of SEED_SUPPLIERS) {
      batch.set(doc(db, 'stores', uid, 'suppliers', s.id), {
        ownerId: uid,
        name: clampStr(s.name, MAX_SUPPLIER_NAME_LEN),
        location: clampStr(s.location, MAX_LOCATION_LEN, 'Selangor'),
        phone: clampStr(s.phone, MAX_PHONE_LEN, '-'),
        contactPerson: clampStr(s.contactPerson, MAX_CONTACT_LEN, '-'),
        active: s.active,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const si of SEED_STOCK_IN) {
      const payload: Record<string, unknown> = {
        ownerId: uid,
        logId: si.logId,
        date: si.date,
        isoDate: si.isoDate,
        productId: si.productId,
        productSku: si.productSku,
        productName: clampStr(si.productName, MAX_PRODUCT_NAME_LEN),
        quantity: Math.round(si.quantity),
        unitCost: Number(si.unitCost.toFixed(2)),
        supplierId: si.supplierId,
        supplierName: clampStr(si.supplierName, MAX_SUPPLIER_NAME_LEN),
        receiptNo: si.receiptNo,
        recordedBy: clampStr(si.recordedBy, MAX_USER_NAME_LEN),
        status: si.status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (si.note) payload.note = clampStr(si.note, MAX_NOTE_LEN);
      if (si.voidReason) payload.voidReason = clampStr(si.voidReason, MAX_VOID_REASON_LEN);
      batch.set(doc(db, 'stores', uid, 'stockIn', si.id), payload);
    }

    for (const so of SEED_STOCK_OUT) {
      const payload: Record<string, unknown> = {
        ownerId: uid,
        logId: so.logId,
        date: so.date,
        isoDate: so.isoDate,
        productId: so.productId,
        productSku: so.productSku,
        productName: clampStr(so.productName, MAX_PRODUCT_NAME_LEN),
        quantity: Math.round(so.quantity),
        reason: so.reason,
        recordedBy: clampStr(so.recordedBy, MAX_USER_NAME_LEN),
        status: so.status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (so.note) payload.note = clampStr(so.note, MAX_NOTE_LEN);
      if (so.voidReason) payload.voidReason = clampStr(so.voidReason, MAX_VOID_REASON_LEN);
      batch.set(doc(db, 'stores', uid, 'stockOut', so.id), payload);
    }

    for (const aud of SEED_AUDIT) {
      batch.set(doc(db, 'stores', uid, 'auditLogs', aud.id), {
        ownerId: uid,
        timestamp: aud.timestamp,
        user: clampStr(aud.user, MAX_USER_NAME_LEN),
        action: aud.action,
        targetId: aud.targetId,
        summary: clampStr(aud.summary, MAX_AUDIT_SUMMARY_LEN),
        createdAt: serverTimestamp(),
      });
    }
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, storePath);
  }
}

export async function commitStockInBatch(params: {
  uid: string;
  nextSiNum: number;
  records: StockInRecord[];
  qtyByProduct: Map<string, number>;
  audit: AuditEntry;
}): Promise<void> {
  const { uid, nextSiNum, records, qtyByProduct, audit } = params;
  const batch = writeBatch(db);

  batch.update(doc(db, 'stores', uid), {
    nextSiNum: Math.round(nextSiNum),
    updatedAt: serverTimestamp(),
  });

  for (const [productId, addQty] of qtyByProduct.entries()) {
    batch.update(doc(db, 'stores', uid, 'products', productId), {
      stock: increment(Math.round(addQty)),
      updatedAt: serverTimestamp(),
    });
  }

  for (const rec of records) {
    const payload: Record<string, unknown> = {
      ownerId: uid,
      logId: rec.logId,
      date: rec.date,
      isoDate: rec.isoDate,
      productId: rec.productId,
      productSku: rec.productSku,
      productName: clampStr(rec.productName, MAX_PRODUCT_NAME_LEN),
      quantity: Math.round(rec.quantity),
      unitCost: Number(rec.unitCost.toFixed(2)),
      supplierId: rec.supplierId,
      supplierName: clampStr(rec.supplierName, MAX_SUPPLIER_NAME_LEN),
      receiptNo: rec.receiptNo,
      recordedBy: clampStr(rec.recordedBy, MAX_USER_NAME_LEN),
      status: rec.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (rec.note) payload.note = clampStr(rec.note, MAX_NOTE_LEN);
    batch.set(doc(db, 'stores', uid, 'stockIn', rec.id), payload);
  }

  batch.set(doc(db, 'stores', uid, 'auditLogs', audit.id), {
    ownerId: uid,
    timestamp: audit.timestamp,
    user: clampStr(audit.user, MAX_USER_NAME_LEN),
    action: audit.action,
    targetId: audit.targetId,
    summary: clampStr(audit.summary, MAX_AUDIT_SUMMARY_LEN),
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `stores/${uid}/stockIn`);
  }
}

export async function commitStockOutBatch(params: {
  uid: string;
  nextSoNum: number;
  record: StockOutRecord;
  audit: AuditEntry;
}): Promise<void> {
  const { uid, nextSoNum, record, audit } = params;
  const batch = writeBatch(db);

  batch.update(doc(db, 'stores', uid), {
    nextSoNum: Math.round(nextSoNum),
    updatedAt: serverTimestamp(),
  });

  batch.update(doc(db, 'stores', uid, 'products', record.productId), {
    stock: increment(-Math.round(record.quantity)),
    updatedAt: serverTimestamp(),
  });

  const payload: Record<string, unknown> = {
    ownerId: uid,
    logId: record.logId,
    date: record.date,
    isoDate: record.isoDate,
    productId: record.productId,
    productSku: record.productSku,
    productName: clampStr(record.productName, MAX_PRODUCT_NAME_LEN),
    quantity: Math.round(record.quantity),
    reason: record.reason,
    recordedBy: clampStr(record.recordedBy, MAX_USER_NAME_LEN),
    status: record.status,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (record.note) payload.note = clampStr(record.note, MAX_NOTE_LEN);
  batch.set(doc(db, 'stores', uid, 'stockOut', record.id), payload);

  batch.set(doc(db, 'stores', uid, 'auditLogs', audit.id), {
    ownerId: uid,
    timestamp: audit.timestamp,
    user: clampStr(audit.user, MAX_USER_NAME_LEN),
    action: audit.action,
    targetId: audit.targetId,
    summary: clampStr(audit.summary, MAX_AUDIT_SUMMARY_LEN),
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `stores/${uid}/stockOut`);
  }
}

export async function commitVoidRecordBatch(params: {
  uid: string;
  kind: 'stockIn' | 'stockOut';
  recordId: string;
  productId: string;
  stockDelta: number;
  voidReason: string;
  audit: AuditEntry;
}): Promise<void> {
  const { uid, kind, recordId, productId, stockDelta, voidReason, audit } = params;
  const batch = writeBatch(db);

  batch.update(doc(db, 'stores', uid, kind, recordId), {
    status: 'Batal',
    voidReason: clampStr(voidReason, MAX_VOID_REASON_LEN, 'Dibatalkan oleh pengguna'),
    updatedAt: serverTimestamp(),
  });

  batch.update(doc(db, 'stores', uid, 'products', productId), {
    stock: increment(Math.round(stockDelta)),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'stores', uid, 'auditLogs', audit.id), {
    ownerId: uid,
    timestamp: audit.timestamp,
    user: clampStr(audit.user, MAX_USER_NAME_LEN),
    action: audit.action,
    targetId: audit.targetId,
    summary: clampStr(audit.summary, MAX_AUDIT_SUMMARY_LEN),
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `stores/${uid}/${kind}/${recordId}`);
  }
}

export async function commitAddProductBatch(params: {
  uid: string;
  nextBilNum: number;
  product: Product;
  audit: AuditEntry;
}): Promise<void> {
  const { uid, nextBilNum, product, audit } = params;
  const batch = writeBatch(db);

  batch.update(doc(db, 'stores', uid), {
    nextBilNum: Math.round(nextBilNum),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'stores', uid, 'products', product.id), {
    ownerId: uid,
    bil: Math.round(product.bil),
    sku: product.sku,
    category: product.category,
    name: clampStr(product.name, MAX_PRODUCT_NAME_LEN),
    unitPrice: Number(product.unitPrice.toFixed(2)),
    stock: Math.round(product.stock),
    unitLabel: clampStr(product.unitLabel, MAX_UNIT_LABEL_LEN, 'unit'),
    minStock: Math.round(product.minStock),
    active: product.active,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'stores', uid, 'auditLogs', audit.id), {
    ownerId: uid,
    timestamp: audit.timestamp,
    user: clampStr(audit.user, MAX_USER_NAME_LEN),
    action: audit.action,
    targetId: audit.targetId,
    summary: clampStr(audit.summary, MAX_AUDIT_SUMMARY_LEN),
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `stores/${uid}/products/${product.id}`);
  }
}

export async function commitUpdateProductBatch(params: {
  uid: string;
  product: Product;
  audit: AuditEntry;
}): Promise<void> {
  const { uid, product, audit } = params;
  const batch = writeBatch(db);

  batch.update(doc(db, 'stores', uid, 'products', product.id), {
    name: clampStr(product.name, MAX_PRODUCT_NAME_LEN),
    category: product.category,
    unitPrice: Number(product.unitPrice.toFixed(2)),
    unitLabel: clampStr(product.unitLabel, MAX_UNIT_LABEL_LEN, 'unit'),
    minStock: Math.round(product.minStock),
    active: product.active,
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'stores', uid, 'auditLogs', audit.id), {
    ownerId: uid,
    timestamp: audit.timestamp,
    user: clampStr(audit.user, MAX_USER_NAME_LEN),
    action: audit.action,
    targetId: audit.targetId,
    summary: clampStr(audit.summary, MAX_AUDIT_SUMMARY_LEN),
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `stores/${uid}/products/${product.id}`);
  }
}

export async function commitAddSupplierBatch(params: {
  uid: string;
  supplier: Supplier;
  audit: AuditEntry;
}): Promise<void> {
  const { uid, supplier, audit } = params;
  const batch = writeBatch(db);

  batch.set(doc(db, 'stores', uid, 'suppliers', supplier.id), {
    ownerId: uid,
    name: clampStr(supplier.name, MAX_SUPPLIER_NAME_LEN),
    location: clampStr(supplier.location, MAX_LOCATION_LEN, 'Selangor'),
    phone: clampStr(supplier.phone, MAX_PHONE_LEN, '-'),
    contactPerson: clampStr(supplier.contactPerson, MAX_CONTACT_LEN, '-'),
    active: supplier.active,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'stores', uid, 'auditLogs', audit.id), {
    ownerId: uid,
    timestamp: audit.timestamp,
    user: clampStr(audit.user, MAX_USER_NAME_LEN),
    action: audit.action,
    targetId: audit.targetId,
    summary: clampStr(audit.summary, MAX_AUDIT_SUMMARY_LEN),
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `stores/${uid}/suppliers/${supplier.id}`);
  }
}

export async function commitToggleSupplier(uid: string, supplierId: string, active: boolean): Promise<void> {
  const path = `stores/${uid}/suppliers/${supplierId}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'stores', uid, 'suppliers', supplierId), {
      active,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function commitStorePreferences(
  uid: string,
  settings: StoreSettings,
  lang: Language
): Promise<void> {
  const path = `stores/${uid}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'stores', uid), {
      storeName: clampStr(settings.storeName, MAX_STORE_NAME_LEN, 'Kedai Runcit Berkat Jaya'),
      location: clampStr(settings.location, MAX_LOCATION_LEN, 'Shah Alam, Selangor'),
      theme: settings.theme,
      lang,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
