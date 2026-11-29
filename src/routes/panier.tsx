import { createFileRoute, Link } from "@tanstack/react-router";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useCart } from "@/lib/cart";
import { fcfa } from "@/lib/format";

export const Route = createFileRoute("/panier")({
  head: () => ({
    meta: [
      { title: "Mon panier — NOOR BUSINESS SERVICE" },
      { name: "description", content: "Vérifiez vos articles avant de commander sur NOOR BUSINESS SERVICE, livraison Dakar et régions." },
      { property: "og:title", content: "Mon panier — NOOR BUSINESS SERVICE" },
      { property: "og:description", content: "Votre sélection NOOR BUSINESS SERVICE prête à être commandée." },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const { lines, subtotal, setQuantity, remove } = useCart();

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="display border-b-2 border-ink pb-3 text-[clamp(2.2rem,6vw,4rem)] font-extrabold leading-none tracking-tighter">
        Panier
      </h1>

      {lines.length === 0 ? (
        <div className="mt-10 rounded-2xl border-2 border-dashed border-ink/15 p-16 text-center">
          <p className="text-muted-foreground">Votre panier est vide.</p>
          <Link to="/" className="mt-4 inline-block rounded-full bg-ink px-6 py-2.5 font-semibold text-ink-foreground">
            Découvrir le catalogue
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_320px]">
          <ul className="space-y-3">
            {lines.map((l) => (
              <li key={l.id} className="flex gap-4 rounded-xl border-2 border-ink/10 bg-card p-3">
                <Link to="/produit/$slug" params={{ slug: l.slug }} className="size-24 shrink-0 overflow-hidden rounded-lg bg-sand">
                  {l.image && <img src={l.image} alt={l.name} className="size-full object-cover" />}
                </Link>
                <div className="flex flex-1 flex-col">
                  <Link to="/produit/$slug" params={{ slug: l.slug }} className="font-semibold hover:text-ember">
                    {l.name}
                  </Link>
                  <p className="font-mono text-sm text-muted-foreground">{fcfa(l.price)}</p>
                  <div className="mt-auto flex items-center gap-3">
                    <div className="flex items-center rounded-full border-2 border-ink/15">
                      <button type="button" aria-label="Diminuer" onClick={() => setQuantity(l.id, l.quantity - 1)} className="grid size-8 place-items-center">
                        <Minus className="size-3.5" />
                      </button>
                      <span className="w-7 text-center font-mono text-sm font-bold">{l.quantity}</span>
                      <button type="button" aria-label="Augmenter" onClick={() => setQuantity(l.id, Math.min(l.quantity + 1, Math.max(1, l.stock)))} className="grid size-8 place-items-center">
                        <Plus className="size-3.5" />
                      </button>
                    </div>
                    <button type="button" onClick={() => remove(l.id)} aria-label="Supprimer" className="text-muted-foreground hover:text-destructive">
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>
                <p className="display self-center text-lg font-extrabold">{fcfa(l.price * l.quantity)}</p>
              </li>
            ))}
          </ul>

          <aside className="h-fit rounded-2xl border-2 border-ink bg-card p-6">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.25em] text-ember">Récapitulatif</h2>
            <div className="mt-4 flex justify-between text-sm">
              <span className="text-muted-foreground">Sous-total</span>
              <span className="font-semibold">{fcfa(subtotal)}</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">Frais de livraison calculés à l'étape suivante.</p>
            <Link
              to="/commander"
              className="mt-6 block rounded-full bg-ink py-3 text-center font-semibold text-ink-foreground transition-colors hover:bg-ember hover:text-ember-foreground"
            >
              Commander
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
