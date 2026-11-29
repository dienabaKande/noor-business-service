import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { fetchCategories, fetchProducts, descendantIds, type Product } from "@/lib/catalog";
import { ProductCard } from "@/components/site/ProductCard";
import { fcfa } from "@/lib/format";

type SearchParams = { q: string; cat?: string; sort?: string; min?: number; max?: number };

const SORTS = [
  { value: "recent", label: "Nouveautés" },
  { value: "price-asc", label: "Prix croissant" },
  { value: "price-desc", label: "Prix décroissant" },
  { value: "name", label: "A → Z" },
  { value: "rating", label: "Mieux notés" },
] as const;

export const Route = createFileRoute("/recherche")({
  validateSearch: (search: Record<string, unknown>): SearchParams => ({
    q: typeof search['q'] === "string" ? search['q'] : "",
    cat: typeof search['cat'] === "string" ? search['cat'] : "",
    sort: typeof search['sort'] === "string" ? search['sort'] : "recent",
    min: Number(search['min']) || 0,
    max: Number(search['max']) || 0,
  }),
  head: () => ({
    meta: [
      { title: "Recherche — NOOR BUSINESS SERVICE" },
      {
        name: "description",
        content:
          "Recherchez légumes, fruits, herbes et paniers NOOR BUSINESS SERVICE par rayon, prix, variété, origine et mode de culture.",
      },
      { property: "og:title", content: "Recherche — NOOR BUSINESS SERVICE" },
      { property: "og:description", content: "Trouvez vos produits sur NOOR BUSINESS SERVICE, livrés à Dakar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SearchPage,
});

function SearchPage() {
  const { q, cat = "", sort = "recent", min = 0, max = 0 } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [term, setTerm] = useState(q);
  const [attrs, setAttrs] = useState<Record<string, string>>({});
  const [panel, setPanel] = useState(false);

  const { data: categories = [] } = useQuery({ queryKey: ["categories"], queryFn: fetchCategories });
  const { data: all = [], isFetching } = useQuery({
    queryKey: ["products", "search", q],
    queryFn: () => fetchProducts({ limit: 200, ...(q ? { search: q } : {}) }),
  });

  const roots = categories.filter((c) => !c.parent_id && c.is_active);
  const activeCat = categories.find((c) => c.slug === cat) ?? null;
  const catIds = activeCat ? descendantIds(categories, activeCat.id) : null;

  // Critères disponibles : schéma de la catégorie choisie, sinon union des schémas
  const schema = useMemo(() => {
    const source = activeCat ? [activeCat] : categories.filter((c) => c.is_active);
    const map = new Map<string, { key: string; label: string; options: Set<string> }>();
    for (const c of source) {
      for (const f of c.attribute_schema ?? []) {
        const entry = map.get(f.key) ?? { key: f.key, label: f.label, options: new Set<string>() };
        (f.options ?? []).forEach((o) => entry.options.add(o));
        map.set(f.key, entry);
      }
    }
    // enrichir avec les valeurs réellement présentes dans le catalogue
    for (const p of all) {
      for (const [k, v] of Object.entries(p.attributes ?? {})) {
        if (!v) continue;
        const entry = map.get(k);
        if (entry) entry.options.add(String(v));
      }
    }
    return [...map.values()]
      .map((e) => ({ key: e.key, label: e.label, options: [...e.options].sort() }))
      .filter((e) => e.options.length > 0);
  }, [activeCat, categories, all]);

  const results = useMemo(() => {
    let list: Product[] = all;
    if (catIds) list = list.filter((p) => p.category_id && catIds.includes(p.category_id));
    if (min) list = list.filter((p) => p.price >= min);
    if (max) list = list.filter((p) => p.price <= max);
    for (const [k, v] of Object.entries(attrs)) {
      if (!v) continue;
      list = list.filter((p) => String((p.attributes ?? {})[k] ?? "") === v);
    }
    const sorted = [...list];
    if (sort === "price-asc") sorted.sort((a, b) => a.price - b.price);
    else if (sort === "price-desc") sorted.sort((a, b) => b.price - a.price);
    else if (sort === "name") sorted.sort((a, b) => a.name.localeCompare(b.name, "fr"));
    else if (sort === "rating") sorted.sort((a, b) => b.rating - a.rating);
    return sorted;
  }, [all, catIds, min, max, attrs, sort]);

  const priceBounds = useMemo(() => {
    const prices = all.map((p) => p.price);
    return { lo: prices.length ? Math.min(...prices) : 0, hi: prices.length ? Math.max(...prices) : 0 };
  }, [all]);

  const set = (patch: Partial<SearchParams>) =>
    navigate({ search: (prev) => ({ ...prev, ...patch }), replace: true });

  const chips = [
    ...(activeCat ? [{ label: activeCat.name, clear: () => set({ cat: "" }) }] : []),
    ...(min ? [{ label: `≥ ${fcfa(min)}`, clear: () => set({ min: 0 }) }] : []),
    ...(max ? [{ label: `≤ ${fcfa(max)}`, clear: () => set({ max: 0 }) }] : []),
    ...Object.entries(attrs)
      .filter(([, v]) => v)
      .map(([k, v]) => ({
        label: v,
        clear: () => setAttrs((a) => ({ ...a, [k]: "" })),
      })),
  ];

  const filters = (
    <div className="space-y-8">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-muted-foreground">Rayon</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <FilterChip active={!cat} onClick={() => set({ cat: "" })} label="Tous" />
          {roots.map((c) => (
            <FilterChip key={c.id} active={cat === c.slug} onClick={() => set({ cat: c.slug })} label={c.name} />
          ))}
        </div>
      </div>

      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-muted-foreground">Prix (FCFA)</p>
        <div className="mt-3 flex items-center gap-2">
          <input
            type="number"
            inputMode="numeric"
            value={min || ""}
            placeholder={String(priceBounds.lo)}
            aria-label="Prix minimum"
            onChange={(e) => set({ min: Number(e.target.value) || 0 })}
            className="w-full rounded-lg border border-ink/15 bg-card px-3 py-2 text-sm outline-none focus:border-ember"
          />
          <span className="text-muted-foreground">—</span>
          <input
            type="number"
            inputMode="numeric"
            value={max || ""}
            placeholder={String(priceBounds.hi)}
            aria-label="Prix maximum"
            onChange={(e) => set({ max: Number(e.target.value) || 0 })}
            className="w-full rounded-lg border border-ink/15 bg-card px-3 py-2 text-sm outline-none focus:border-ember"
          />
        </div>
      </div>

      {schema.map((f) => (
        <div key={f.key}>
          <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-muted-foreground">{f.label}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <FilterChip
              active={!attrs[f.key]}
              onClick={() => setAttrs((a) => ({ ...a, [f.key]: "" }))}
              label="Tous"
            />
            {f.options.map((o) => (
              <FilterChip
                key={o}
                active={attrs[f.key] === o}
                onClick={() => setAttrs((a) => ({ ...a, [f.key]: a[f.key] === o ? "" : o }))}
                label={o}
              />
            ))}
          </div>
        </div>
      ))}

      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-muted-foreground">Trier par</p>
        <select
          value={sort}
          onChange={(e) => set({ sort: e.target.value })}
          aria-label="Trier les résultats"
          className="mt-3 w-full rounded-lg border border-ink/15 bg-card px-3 py-2 text-sm outline-none focus:border-ember"
        >
          {SORTS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="display text-[clamp(2.2rem,6vw,4rem)] leading-none tracking-tight">Recherche</h1>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          set({ q: term });
        }}
        className="mt-6 flex items-center gap-2 border-b border-ink/20 py-3 focus-within:border-ember"
      >
        <Search className="size-5 shrink-0 text-muted-foreground" strokeWidth={1.5} />
        <input
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder="Tomates, mangues, panier…"
          aria-label="Recherche produit"
          enterKeyHint="search"
          className="w-full bg-transparent text-lg outline-none"
        />
        <button type="submit" className="rounded-full bg-ink px-5 py-2 text-sm font-semibold text-ink-foreground">
          Chercher
        </button>
      </form>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setPanel(true)}
          className="inline-flex items-center gap-2 rounded-full border border-ink/20 px-4 py-2 text-sm font-semibold lg:hidden"
        >
          <SlidersHorizontal className="size-4" strokeWidth={1.75} /> Filtres
          {chips.length > 0 && <span className="rounded-full bg-ember px-2 text-xs text-ember-foreground">{chips.length}</span>}
        </button>
        <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
          {isFetching ? "Recherche…" : `${results.length} résultat(s)`}
        </p>
        {chips.map((c, i) => (
          <button
            key={`${c.label}-${i}`}
            type="button"
            onClick={c.clear}
            className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1 text-xs font-medium text-ink-foreground"
          >
            {c.label} <X className="size-3" />
          </button>
        ))}
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-[240px_1fr]">
        <aside className="sticky top-[88px] hidden h-fit lg:block">{filters}</aside>

        <div>
          {results.length === 0 && !isFetching ? (
            <p className="rounded-xl border border-dashed border-ink/20 p-16 text-center text-muted-foreground">
              Aucun produit ne correspond à ces critères.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-x-6 gap-y-12 lg:grid-cols-3">
              {results.map((p, i) => (
                <ProductCard key={p.id} product={p} index={i} />
              ))}
            </div>
          )}
        </div>
      </div>

      {panel && (
        <div className="fixed inset-0 z-50 flex items-end bg-ink/40 lg:hidden" onClick={() => setPanel(false)}>
          <div
            className="slide-up max-h-[85vh] w-full overflow-y-auto rounded-t-3xl bg-background p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-6 flex items-center justify-between">
              <p className="display text-2xl">Filtres</p>
              <button type="button" onClick={() => setPanel(false)} aria-label="Fermer">
                <X className="size-5" />
              </button>
            </div>
            {filters}
            <button
              type="button"
              onClick={() => setPanel(false)}
              className="mt-8 w-full rounded-full bg-ink py-3 font-semibold text-ink-foreground"
            >
              Voir {results.length} résultat(s)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function FilterChip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
        active ? "border-ink bg-ink text-ink-foreground" : "border-ink/15 text-foreground/70 hover:border-ink/40"
      }`}
    >
      {label}
    </button>
  );
}
