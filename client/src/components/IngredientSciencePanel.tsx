import { Link } from "wouter";
import { Card } from "@/components/ui/card";
import { getBlendScience, groupIngredientsByRole } from "@shared/soilScienceCatalog.js";

export function IngredientSciencePanel({
  slug,
  name,
}: {
  slug?: string | null;
  name?: string | null;
}) {
  const blend = getBlendScience(slug) || getBlendScience(name);
  if (!blend) return null;
  const groups = groupIngredientsByRole(blend.ingredients);

  return (
    <Card className="overflow-hidden rounded-2xl border border-[#264027]/12 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#b38a58]">
            Why every ingredient is in the mix
          </p>
          <h2 className="mt-1 text-base font-semibold sm:text-lg">Nutrients, structure, and biology</h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">{blend.use}</p>
        </div>
        <Link
          href="/soil-science"
          className="inline-flex min-h-11 items-center text-sm font-semibold text-primary underline-offset-4 hover:underline"
        >
          Full soil science
        </Link>
      </div>
      <div className="grid gap-3 lg:grid-cols-3">
        {groups.map((group) => (
          <section key={group.id} className="rounded-xl border border-[#264027]/10 bg-[#f7f6f1] p-3.5">
            <h3 className="text-sm font-bold text-[#183a23]">{group.label}</h3>
            <p className="mt-1 text-xs leading-5 text-stone-600">{group.summary}</p>
            <ul className="mt-3 space-y-3">
              {group.items.length === 0 ? (
                <li className="text-sm text-stone-500">No primary ingredients in this group.</li>
              ) : (
                group.items.map((item) => (
                  <li key={item.name}>
                    <p className="text-sm font-semibold text-[#264027]">{item.name}</p>
                    <p className="mt-1 text-sm leading-5 text-stone-600">{item.benefits}</p>
                    {item.secondary.length > 0 && (
                      <p className="mt-1 text-xs text-stone-500">
                        Also supports {item.secondary.join(" and ")}.
                      </p>
                    )}
                  </li>
                ))
              )}
            </ul>
          </section>
        ))}
      </div>
    </Card>
  );
}
