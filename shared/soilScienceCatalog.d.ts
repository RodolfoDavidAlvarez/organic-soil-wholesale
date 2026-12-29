export const INGREDIENT_ROLES: Array<{ id: string; label: string; summary: string }>;
export const BLEND_SCIENCE: Array<{
  slug: string;
  name: string;
  use: string;
  ingredients: Array<{ name: string; primary: string; secondary: string[]; benefits: string }>;
}>;
export const WOOD_FIBER_COMPARISON: Array<{ material: string; processing: string; contribution: string }>;
export const CONVENTIONAL_VS_SSW: Array<{ role: string; conventional: string; ssw: string }>;
export function getBlendScience(slugOrName?: string | null): (typeof BLEND_SCIENCE)[number] | null;
export function groupIngredientsByRole(
  ingredients?: Array<{ name: string; primary: string; secondary: string[]; benefits: string }>,
): Array<{ id: string; label: string; summary: string; items: Array<{ name: string; primary: string; secondary: string[]; benefits: string }> }>;
