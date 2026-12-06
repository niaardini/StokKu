export type Language = 'ms' | 'en';

export type NavPage =
  | 'dashboard'
  | 'catalog'
  | 'stock-in'
  | 'stock-out'
  | 'search'
  | 'suppliers'
  | 'audit'
  | 'users'
  | 'settings';

export type ProductCategory =
  | 'Barangan Dapur'
  | 'Minuman'
  | 'Makanan Segera'
  | 'Barangan Pembersihan'
  | 'Alat Tulis'
  | 'Elektrik';

export type StockStatus = 'Cukup' | 'Rendah' | 'Habis';

export type RecordStatus = 'Aktif' | 'Batal';

export type StockOutReason =
  | 'Jualan'
  | 'Rosak'
  | 'Guna Sendiri'
  | 'Pulangan ke Pembekal'
  | 'Lain-lain';

export interface Product {
  id: string;
  bil: number;
  sku: string;
  category: ProductCategory;
  name: string;
  unitPrice: number;
  stock: number;
  unitLabel: string;
  minStock: number;
  active: boolean;
}

export interface Supplier {
  id: string;
  name: string;
  location: string;
  phone: string;
  contactPerson: string;
  active: boolean;
}

export interface StockInRecord {
  id: string;
  logId: string;
  date: string; // DD/MM/YYYY
  isoDate: string; // YYYY-MM-DD
  productId: string;
  productSku: string;
  productName: string;
  quantity: number;
  unitCost: number;
  supplierId: string;
  supplierName: string;
  receiptNo: string;
  note?: string;
  recordedBy: string;
  status: RecordStatus;
  voidReason?: string;
}

export interface StockOutRecord {
  id: string;
  logId: string;
  date: string; // DD/MM/YYYY
  isoDate: string; // YYYY-MM-DD
  productId: string;
  productSku: string;
  productName: string;
  quantity: number;
  reason: StockOutReason;
  note?: string;
  recordedBy: string;
  status: RecordStatus;
  voidReason?: string;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  user: string;
  action: 'STOK_MASUK' | 'STOK_KELUAR' | 'BATAL_REKOD' | 'PRODUK' | 'PEMBEKAL' | 'SISTEM';
  targetId: string;
  summary: string;
}

export interface UserProfile {
  id: string;
  initials: string;
  name: string;
  roleMs: string;
  roleEn: string;
  email: string;
  active: boolean;
}

export interface StoreSettings {
  storeName: string;
  location: string;
  currency: string;
  theme: 'light' | 'dark';
  defaultPageSize: number;
}
