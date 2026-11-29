import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { descendantIds, fetchCategories, fetchProducts } from "@/lib/catalog";
import { ProductCard } from "@/components/site/ProductCard";
import { fcfa } from "@/lib/format";

export const Route = createFileRoute("/categorie/$slug")({
  head: ({ params }) => {
    const label = params.slug.replace(/-/g, " ");
    return {
      meta: [
        { title: `${label} — NOOR BUSINESS SERVICE` },
        {
          name: "description",
          content: `Récolte ${label} du terroir sénégalais : sélection maraîchère livrée à Dakar, paiement Wave, Orange Money ou à la livraison.`,
        },
        { property: "og:title", content: `${label} — NOOR BUSINESS SERVICE` },
        { property: "og:description", content: `Sélection ${label} livrée du champ à votre table.` },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: CategoryPage,
});

function CategoryPage() {
  const { slug } = Route.useParams();
  const { data: categories = [], isLoading: loadingCats } = useQuery({
    queryKey: ["categories"],
    queryFn: fetchCategories,
  });

  const category = categories.find((c) => c.slug === slug);
  const ids = category ? descendantIds(categories, category.id) : [];
  const children = categories.filter((c) => c.parent_id === category?.id);

  const { data: products = [], isLoading: loadingProducts } = useQuery({
    queryKey: ["products", "cat", ids],
    queryFn: () => fetchProducts({ categoryIds: ids }),
    enabled: ids.length > 0,
  });

  const [filters, setFilters] = useState<Record<string, string>>({});
  const [sort, setSort] = useState("recent");
  const [maxPrice, setMaxPrice] = useState<number | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);

  const priceCeiling = useMemo(
    () => products.reduce((m, p) => Math.max(m, p.price), 0),
    [products],
  );

  const visible = useMemo(() => {
    let list = products.filter((p) =>
      Object.entries(filters).every(([k, v]) => !v || p.attributes?.[k] === v),
    );
    if (maxPrice != null) list = list.filter((p) => p.price <= maxPrice);
    if (sort === "price-asc") list = [...list].sort((a, b) => a.price - b.price);
    if (sort === "price-desc") list = [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [products, filters, sort, maxPrice]);

  if (!loadingCats && !category) throw notFound();

  const schema = category?.attribute_schema ?? [];
  const activeFilters = Object.entries(filters).filter(([, v]) => !!v);
  const hasAny = activeFilters.length > 0 || maxPrice != null || sort !== "recent";

  const reset = () => {
    setFilters({});
    setMaxPrice(null);
    setSort("recent");
  };

  const filterRail = (
    <div className="space-y-9">
      <div>
        <h2 className="text-xs font-semibold uppercase tracking-[0.22em] text-ember">Trier</h2>
        <div className="mt-3 flex flex-col">
          {[
            { v: "recent", l: "Récolte récente" },
            { v: "price-asc", l: "Prix croissant" },
            { v: "price-desc", l: "Prix décroissant" },
          ].map((o) => (
            <button
              key={o.v}
              type="button"
              onClick={() => setSort(o.v)}
              aria-pressed={sort === o.v}
              className={`sweep border-b border-ink/10 py-3 text-left text-base transition-colors ${
                sort === o.v ? "font-medium text-ink" : "text-foreground/70 hover:text-ink"
              }`}
            >
              {o.l}
            </button>
          ))}
        </div>
      </div>

      {priceCeiling > 0 && (
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-[0.22em] text-ember">
            Prix maximum
          </h2>
          <input
            type="range"
            min={0}
            max={priceCeiling}
            step={500}
            value={maxPrice ?? priceCeiling}
            onChange={(e) => setMaxPrice(Number(e.target.value))}
            aria-label="Prix maximum"
            className="mt-4 w-full accent-[var(--ember)]"
          />
          <p className="display mt-2 text-3xl text-ink">{fcfa(maxPrice ?? priceCeiling)}</p>
        </div>
      )}

      {schema.map((field) => (
        <div key={field.key}>
          <h2 className="text-xs font-semibold uppercase tracking-[0.22em] text-ember">
            {field.label}
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {(field.options ?? []).map((opt) => {
              const active = filters[field.key] === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilters((f) => ({ ...f, [field.key]: active ? "" : opt }))}
                  className={`rounded-full border px-4 py-2 text-sm font-medium transition-all duration-300 ${
                    active
                      ? "border-ink bg-ink text-ink-foreground"
                      : "border-ink/20 text-foreground/75 hover:-translate-y-0.5 hover:border-ink hover:text-ink"
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {hasAny && (
        <button
          type="button"
          onClick={reset}
          className="text-sm font-medium uppercase tracking-[0.14em] text-ember underline underline-offset-4"
        >
          Réinitialiser
        </button>
      )}
    </div>
  );

  return (
    <div className="pb-24">
      {/* En-tête éditorial */}
      <header className="relative overflow-hidden bg-sand">
        {category?.image_url && (
          <img
            src={category.image_url}
            alt=""
            aria-hidden
            className="absolute inset-0 size-full scale-105 object-cover opacity-25"
          />
        )}
        <div className="grain pointer-events-none absolute inset-0" />
        <div className="relative mx-auto max-w-6xl px-6 py-16 sm:px-12 sm:py-24">
          <nav className="rise text-xs font-medium uppercase tracking-[0.22em] text-foreground/70">
            <Link to="/" className="hover:text-ember">
              Accueil
            </Link>
            <span className="px-2">/</span>
            <span className="text-ink">{category?.name}</span>
          </nav>

          <h1
            className="rise display mt-6 text-[clamp(3rem,9vw,6.5rem)] leading-[0.88] tracking-tight text-ink"
            style={{ animationDelay: "60ms" }}
          >
            {category?.name}
          </h1>

          {category?.description && (
            <p
              className="rise mt-6 max-w-2xl text-xl leading-relaxed text-foreground/80"
              style={{ animationDelay: "120ms" }}
            >
              {category.description}
            </p>
          )}

          {children.length > 0 && (
            <div className="rise mt-8 flex flex-wrap gap-2" style={{ animationDelay: "180ms" }}>
              {children.map((c) => (
                <Link
                  key={c.id}
                  to="/categorie/$slug"
                  params={{ slug: c.slug }}
                  className="rounded-full border border-ink/20 bg-background/70 px-5 py-2 text-sm font-medium tracking-wide text-ink backdrop-blur transition-all hover:-translate-y-0.5 hover:border-ink hover:bg-ink hover:text-ink-foreground"
                >
                  {c.name}
                </Link>
              ))}
            </div>
          )}
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-6 sm:px-12">
        {/* Barre de contrôle */}
        <div className="sticky top-[72px] z-20 -mx-6 flex items-center justify-between gap-4 border-b border-ink/10 bg-background/85 px-6 py-4 backdrop-blur-xl sm:-mx-12 sm:px-12">
          <p className="text-sm font-medium uppercase tracking-[0.18em] text-foreground/70">
            {loadingProducts
              ? "Récolte en cours…"
              : `${visible.length} référence${visible.length > 1 ? "s" : ""}`}
          </p>
          <div className="flex items-center gap-3">
            {activeFilters.length > 0 && (
              <div className="hidden gap-2 sm:flex">
                {activeFilters.map(([k, v]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setFilters((f) => ({ ...f, [k]: "" }))}
                    className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-1.5 text-sm font-medium text-ink-foreground"
                  >
                    {v}
                    <X className="size-3.5" />
                  </button>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={() => setPanelOpen(true)}
              className="inline-flex items-center gap-2 rounded-full border border-ink/20 px-4 py-2 text-sm font-medium uppercase tracking-[0.14em] text-ink transition-colors hover:border-ink lg:hidden"
            >
              <SlidersHorizontal className="size-4" /> Filtrer
            </button>
          </div>
        </div>

        <div className="grid gap-14 pt-12 lg:grid-cols-[250px_1fr]">
          <aside className="hidden lg:block">
            <div className="sticky top-40">{filterRail}</div>
          </aside>

          <div>
            {loadingProducts ? (
              <div className="grid grid-cols-2 gap-x-6 gap-y-14 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="shimmer aspect-4/5 bg-sand" />
                ))}
              </div>
            ) : visible.length === 0 ? (
              <div className="border-y border-ink/10 py-24 text-center">
                <p className="display text-4xl text-ink">Rien à récolter ici</p>
                <p className="mt-4 text-base text-foreground/70">
                  Aucun produit ne correspond à ces critères.
                </p>
                {hasAny && (
                  <button
                    type="button"
                    onClick={reset}
                    className="mt-6 border-b border-ember pb-1 text-sm font-medium uppercase tracking-[0.14em] text-ember"
                  >
                    Réinitialiser les filtres
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-x-6 gap-y-14 lg:grid-cols-3">
                {visible.map((p, i) => (
                  <ProductCard key={p.id} product={p} index={i} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Panneau filtres mobile */}
      {panelOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Fermer les filtres"
            onClick={() => setPanelOpen(false)}
            className="absolute inset-0 bg-ink/40 backdrop-blur-sm"
          />
          <div className="slide-up absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto bg-background px-6 pb-10 pt-6">
            <div className="mb-6 flex items-center justify-between">
              <span className="display text-3xl text-ink">Filtrer</span>
              <button type="button" onClick={() => setPanelOpen(false)} aria-label="Fermer">
                <X className="size-5" />
              </button>
            </div>
            {filterRail}
            <button
              type="button"
              onClick={() => setPanelOpen(false)}
              className="mt-8 w-full rounded-full bg-ember py-4 text-sm font-semibold uppercase tracking-[0.16em] text-ember-foreground"
            >
              Voir {visible.length} produit{visible.length > 1 ? "s" : ""}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
