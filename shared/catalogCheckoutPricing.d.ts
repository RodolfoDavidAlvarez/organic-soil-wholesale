export const CATALOG_CHECKOUT_PRODUCT_COLUMNS: string;

export class CheckoutPricingError extends Error {
  status: number;
  constructor(message: string, status?: number);
}

export type CatalogFormatPricing = {
  format: string;
  unitPrice: number;
  listUnitPrice: number;
  savingsPerUnit: number;
  discountPercent: number;
  unitsPerPallet: number | null;
  unit: string;
};

export function normalizeCatalogSizeOption(option: unknown): Record<string, any> | null;
export function normalizeCatalogProductRow<T extends Record<string, any>>(row: T): T;
export function supabaseCatalogProductLoader(client: { from: (table: string) => any }): (ids: number[]) => Promise<any[]>;
export function isCatalogCheckoutLine(item: Record<string, any>): boolean;
export function isCatalogProductPurchasable(row: Record<string, any> | null | undefined): boolean;
export function resolveCatalogFormatPricing(product: Record<string, any>, format: unknown): CatalogFormatPricing | null;
export function priceCatalogCheckoutItems<T extends Record<string, any>>(
  items: T[],
  options: {
    loadProducts: (ids: number[]) => Promise<any[]>;
    normalizeProduct?: (row: any) => any;
    warn?: (message: string) => void;
  },
): Promise<Array<T & Partial<CatalogFormatPricing> & { price?: number }>>;
