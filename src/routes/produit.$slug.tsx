import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Minus, Plus, ShieldCheck, Truck } from "lucide-react";
import { fetchProductBySlug, fetchCategories, fetchProducts } from "@/lib/catalog";
import { fcfa } from "@/lib/format";
import { useCart } from "@/lib/cart";
import { ProductCard } from "@/components/site/ProductCard";
import { toast } from "sonner";

export const Route = createFileRoute("/produit/$slug")({
  head: ({ params }) => {
    const label = params.slug.replace(/-/g, " ");
    return {
      meta: [
        { title: `${label} — NOOR BUSINESS SERVICE` },
        { name: "description", content: `${label} en vente sur NOOR BUSINESS SERVICE. Livraison Dakar et régions, paiement Wave, Orange Money ou à la livraison.` },
        { property: "og:title", content: `${label} — NOOR BUSINESS SERVICE` },
        { property: "og:description", content: `Commandez ${label} sur NOOR BUSINESS SERVICE, livré partout au Sénégal.` },
      ],
    };
  },
  component: ProductPage,
});

function ProductPage() {
  const { slug } = Route.useParams();
  const { add } = useCart();
  const [qty, setQty] = useState(1);
  const [active, setActive] = useState(0);

  const { data: product, isLoading } = useQuery({
    queryKey: ["product", slug],
    queryFn: () => fetchProductBySlug(slug),
  });
  const { data: categories = [] } = useQuery({ queryKey: ["categories"], queryFn: fetchCategories });
  const { data: related = [] } = useQuery({
    queryKey: ["products", "related", product?.category_id],
    queryFn: () => fetchProducts({ categoryIds: [product!.category_id!], limit: 4 }),
    enabled: !!product?.category_id,
  });

  if (isLoading) return <div className="mx-auto max-w-7xl px-4 py-24 text-center text-muted-foreground">Chargement…</div>;
  if (!product) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-24 text-center">
        <h1 className="display text-4xl font-extrabold">Produit introuvable</h1>
        <Link to="/" className="mt-4 inline-block font-semibold text-ember">Retour à l'accueil</Link>
      </div>
    );
  }

  const category = categories.find((c) => c.id === product.category_id);
  const schema = category?.attribute_schema ?? [];
  const image = product.images[active] ?? product.images[0] ?? null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <nav className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
        <Link to="/" className="hover:text-ember">Accueil</Link>
        {category && (
          <>
            {" / "}
            <Link to="/categorie/$slug" params={{ slug: category.slug }} className="hover:text-ember">
              {category.name}
            </Link>
          </>
        )}
      </nav>

      <div className="mt-6 grid gap-10 lg:grid-cols-2">
        <div>
          <div className="aspect-square overflow-hidden rounded-2xl border-2 border-ink/10 bg-sand">
            {image ? (
              <img src={image} alt={product.name} className="size-full object-cover" />
            ) : (
              <span className="flex size-full items-center justify-center p-10 text-center font-display text-4xl font-extrabold tracking-tighter text-ink/15">
                {product.name}
              </span>
            )}
          </div>
          {product.images.length > 1 && (
            <div className="mt-3 flex gap-2">
              {product.images.map((img, i) => (
                <button
                  key={img}
                  type="button"
                  onClick={() => setActive(i)}
                  aria-label={`Image ${i + 1}`}
                  className={`size-20 overflow-hidden rounded-lg border-2 ${i === active ? "border-ink" : "border-ink/10"}`}
                >
                  <img src={img} alt="" className="size-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          {product.brand && (
            <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-ember">{product.brand}</p>
          )}
          <h1 className="display mt-2 text-[clamp(2rem,5vw,3.5rem)] font-extrabold leading-[0.95] tracking-tighter">
            {product.name}
          </h1>

          <div className="mt-5 flex items-end gap-3">
            <span className="display text-4xl font-extrabold">{fcfa(product.price)}</span>
            {product.compare_price && product.compare_price > product.price && (
              <span className="pb-1 text-lg text-muted-foreground line-through">{fcfa(product.compare_price)}</span>
            )}
          </div>

          <p className="mt-5 whitespace-pre-line text-muted-foreground">{product.description}</p>

          {schema.length > 0 && (
            <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-3 border-y-2 border-ink/10 py-5">
              {schema.map((f) => {
                const v = product.attributes?.[f.key];
                if (!v) return null;
                return (
                  <div key={f.key}>
                    <dt className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">{f.label}</dt>
                    <dd className="font-semibold">{v}</dd>
                  </div>
                );
              })}
            </dl>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="flex items-center rounded-full border-2 border-ink/15">
              <button type="button" aria-label="Diminuer" onClick={() => setQty((q) => Math.max(1, q - 1))} className="grid size-10 place-items-center">
                <Minus className="size-4" />
              </button>
              <span className="w-8 text-center font-mono font-bold">{qty}</span>
              <button type="button" aria-label="Augmenter" onClick={() => setQty((q) => Math.min(product.stock || 99, q + 1))} className="grid size-10 place-items-center">
                <Plus className="size-4" />
              </button>
            </div>
            <button
              type="button"
              disabled={product.stock === 0}
              onClick={() => {
                add(
                  { id: product.id, name: product.name, price: product.price, image, slug: product.slug, stock: product.stock },
                  qty,
                );
                toast.success("Ajouté au panier", { description: `${qty} × ${product.name}` });
              }}
              className="flex-1 rounded-full bg-ink px-8 py-3 font-semibold text-ink-foreground transition-colors hover:bg-ember hover:text-ember-foreground disabled:opacity-40"
            >
              {product.stock === 0 ? "Rupture de stock" : "Ajouter au panier"}
            </button>
            <a
              href={`https://wa.me/221771613907?text=${encodeURIComponent(`Bonjour NOOR BUSINESS SERVICE, je suis intéressé par : ${product.name}`)}`}
              className="rounded-full border-2 border-ink px-6 py-3 font-semibold hover:bg-ink hover:text-ink-foreground"
            >
              WhatsApp
            </a>
          </div>

          <div className="mt-6 space-y-2 text-sm text-muted-foreground">
            <p className="flex items-center gap-2"><Truck className="size-4 text-ember" /> {product.delivery_estimate}</p>
            <p className="flex items-center gap-2"><ShieldCheck className="size-4 text-ember" /> Retour sous 7 jours si non conforme</p>
            <p className="font-mono text-xs">Stock : {product.stock} unité(s)</p>
          </div>
        </div>
      </div>

      {related.filter((p) => p.id !== product.id).length > 0 && (
        <section className="mt-20">
          <h2 className="display border-b-2 border-ink pb-3 text-3xl font-extrabold tracking-tighter">
            Vous aimerez aussi
          </h2>
          <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {related.filter((p) => p.id !== product.id).map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
