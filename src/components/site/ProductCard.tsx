import { Link } from "@tanstack/react-router";
import { ShoppingBag } from "lucide-react";
import { fcfa } from "@/lib/format";
import { useCart } from "@/lib/cart";
import type { Product } from "@/lib/catalog";
import { SmartImage } from "@/components/site/SmartImage";
import { toast } from "sonner";

export function ProductCard({ product, index = 0 }: { product: Product; index?: number }) {
  const { add } = useCart();
  const image = product.images[0] ?? null;
  const attrs = (product.attributes ?? {}) as Record<string, unknown>;
  const rawUnit = attrs["conditionnement"] ?? attrs["poids"] ?? attrs["calibre"];
  const unit = typeof rawUnit === "string" ? rawUnit : null;

  return (
    <article className="rise group" style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}>
      <Link
        to="/produit/$slug"
        params={{ slug: product.slug }}
        className="relative mb-6 block overflow-hidden bg-sand"
      >
        {image ? (
          <SmartImage
            src={image}
            alt={product.name}
            ratio="4 / 5"
            priority={index < 2}
            className="group-hover:scale-105"
          />
        ) : (
          <span className="display flex aspect-4/5 size-full items-center justify-center px-6 text-center text-3xl text-ink/20">
            {product.name}
          </span>
        )}
        <span className="absolute right-4 top-4 rounded-full bg-background/95 px-3 py-1.5 text-xs font-semibold text-ink shadow-sm">
          {product.stock > 0 ? "Disponible" : "Épuisé"}
        </span>
      </Link>

      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div>
          <h3 className="display text-xl leading-tight text-ink sm:text-2xl">
            <Link to="/produit/$slug" params={{ slug: product.slug }} className="hover:text-ember">
              {product.name}
            </Link>
          </h3>
          <p className="mt-1.5 text-base font-medium text-foreground/70">
            {product.brand ?? "NOOR"}
            {unit ? ` • ${unit}` : ""}
          </p>
        </div>
        <span className="display shrink-0 text-xl text-ink sm:text-2xl">{fcfa(product.price)}</span>
      </div>

      <button
        type="button"
        disabled={product.stock === 0}
        onClick={() => {
          add(
            {
              id: product.id,
              name: product.name,
              price: product.price,
              image,
              slug: product.slug,
              stock: product.stock,
            },
            1,
          );
          toast.success("Ajouté au panier", { description: product.name });
        }}
        className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-semibold tracking-tight text-ink-foreground transition-colors hover:bg-ember hover:text-background disabled:cursor-not-allowed disabled:bg-ink/20 disabled:text-ink/50"
      >
        <ShoppingBag className="size-4" strokeWidth={2} />
        {product.stock === 0 ? "Rupture de stock" : "Ajouter au panier"}
      </button>
    </article>
  );
}

