export function sanitizeProductCopy<T>(product: T): T;
export function applyConfirmedProductCopy<T>(product: T): T;
export function isOpenConflictProduct(product: { id?: number } | null | undefined): boolean;
export const CONFIRMED_PRODUCT_OVERLAYS: Record<number, Record<string, unknown>>;
export const CONFIRMED_COPY_NOTES: {
  locked: string[];
  openConflictStayDataDriven: string[];
};
