// Synchronized verbatim with firebase-blueprint.json and firestore.rules
export const REGEX_VALID_ID = /^[a-zA-Z0-9_-]{1,128}$/;
export const REGEX_SKU = /^STK-[0-9]{4,8}$/;
export const REGEX_DATE_DMY = /^[0-9]{2}\/[0-9]{2}\/[0-9]{4}$/;
export const REGEX_ISO_DATE = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
export const REGEX_RECEIPT_NO = /^[A-Za-z0-9-/]{3,40}$/;

export const MAX_STORE_NAME_LEN = 120;
export const MAX_LOCATION_LEN = 120;
export const MAX_PRODUCT_NAME_LEN = 120;
export const MAX_UNIT_LABEL_LEN = 32;
export const MAX_SUPPLIER_NAME_LEN = 120;
export const MAX_PHONE_LEN = 32;
export const MAX_CONTACT_LEN = 80;
export const MAX_NOTE_LEN = 240;
export const MAX_VOID_REASON_LEN = 200;
export const MAX_USER_NAME_LEN = 80;
export const MAX_AUDIT_SUMMARY_LEN = 300;

export function clampStr(value: string, maxLen: number, fallback = ''): string {
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLen);
}
