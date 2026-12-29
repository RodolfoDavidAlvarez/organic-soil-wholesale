export const PROJECT_TYPES: Array<{ id: string; label: string; audience: string }>;
export function calculateApplication(input?: Record<string, unknown>): {
  productName: string;
  productSlug: string;
  rateLabel: string;
  rateSource: string;
  quantity: { pounds: number; cubicYards: number; tons: number; bags: number };
  cta: string;
  notes: string[];
};
