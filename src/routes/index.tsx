import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { fetchCategories, fetchProducts } from "@/lib/catalog";
import { ProductCard } from "@/components/site/ProductCard";

const HERO_IMAGE = "/__l5e/assets-v1/2be15e8b-a323-4bba-8c8e-a3919f064fe3/hero.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "PMD — Maraîcher sénégalais, du champ à votre table" },
      {
        name: "description",
        content:
          "Légumes, fruits, herbes et paniers maraîchers récoltés au Sénégal et livrés à Dakar. Paiement Wave, Orange Money ou à la livraison.",
      },
      { property: "og:title", content: "PMD — Le terroir sénégalais" },
      {
        property: "og:description",
        content: "Sélection maraîchère d'exception, livrée du champ à votre table à Dakar.",
      },
    ],
  }),
  component: Home,
});

function Home() {
  const { data: categories = [] } = useQuery({ queryKey: ["categories"], queryFn: fetchCategories });
  const { data: featured = [] } = useQuery({
    queryKey: ["products", "featured"],
    queryFn: () => fetchProducts({ featured: true, limit: 6 }),
  });
  const { data: latest = [] } = useQuery({
    queryKey: ["products", "latest"],
    queryFn: () => fetchProducts({ limit: 9 }),
  });

  const roots = categories.filter((c) => !c.parent_id && c.is_active);
  const grid = featured.length > 0 ? featured : latest;

  return (
    <div className="mx-auto max-w-6xl space-y-20 px-6 py-12 sm:px-12">
      {/* HERO */}
      <section className="grid items-center gap-12 lg:grid-cols-2">
        <div className="rise space-y-8">
          <h1 className="display text-[clamp(3.5rem,8vw,6rem)] leading-[0.9] tracking-tight text-ink">
            Le terroir
            <br />
            <em className="italic text-ember">sénégalais</em>
          </h1>
          <p className="max-w-md text-xl leading-relaxed text-foreground/90">
            Sélection maraîchère d'exception, cultivée avec soin et livrée du champ à votre table à
            Dakar.
          </p>
          <div className="flex flex-wrap gap-4">
            <Link
              to="/recherche"
              search={{ q: "" }}
              className="bg-ember px-8 py-4 font-medium text-ember-foreground transition-colors hover:bg-ink"
            >
              Découvrir la récolte
            </Link>
            <Link
              to="/categorie/$slug"
              params={{ slug: "paniers" }}
              className="border border-ember px-8 py-4 font-medium text-ember transition-colors hover:bg-sand"
            >
              Nos paniers
            </Link>
          </div>
        </div>
        <div className="relative aspect-4/5 overflow-hidden bg-sand">
          <img
            src={HERO_IMAGE}
            alt="Étal maraîcher au petit matin à Dakar"
            width={1200}
            height={1500}
            className="size-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0 bg-ink opacity-[0.08] mix-blend-overlay" />
        </div>
      </section>

      {/* CATEGORIES */}
      <nav className="flex flex-wrap justify-center gap-8 border-y border-border py-8">
        {roots.map((c) => (
          <Link
            key={c.id}
            to="/categorie/$slug"
            params={{ slug: c.slug }}
            className="display text-2xl text-ink opacity-60 transition-opacity hover:opacity-100"
            activeProps={{ className: "opacity-100" }}
          >
            {c.name}
          </Link>
        ))}
      </nav>

      {/* SELECTION */}
      <section className="grid gap-x-8 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
        {grid.map((p, i) => (
          <ProductCard key={p.id} product={p} index={i} />
        ))}
      </section>

      {latest.length > 0 && featured.length > 0 && (
        <section className="space-y-10">
          <div className="flex items-end justify-between border-b border-border pb-4">
            <h2 className="display text-4xl text-ink">Toute la récolte</h2>
            <Link
              to="/recherche"
              search={{ q: "" }}
              className="text-xs uppercase tracking-[0.2em] text-ember hover:text-ink"
            >
              Voir tout
            </Link>
          </div>
          <div className="grid gap-x-8 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
            {latest.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        </section>
      )}

      {/* CONFIANCE */}
      <div className="flex flex-col items-center gap-6 border-t border-border pt-12 text-foreground/60">
        <p className="text-[10px] uppercase tracking-[0.2em]">
          Livraison à Dakar • Récolte du matin • Paiement sécurisé
        </p>
        <div className="flex flex-wrap justify-center gap-8 text-[10px] font-semibold uppercase tracking-tight">
          <span>Wave</span>
          <span>Orange Money</span>
          <span>Free Money</span>
          <span>Cash à la livraison</span>
        </div>
      </div>
    </div>
  );
}
