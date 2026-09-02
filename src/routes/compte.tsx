import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { ordersTable, orderItemsTable, type OrderRow, type OrderItemRow } from "@/lib/catalog";
import { fcfa, frDate, orderStatusLabel, payStatusLabel } from "@/lib/format";
import { ArrowUpRight, LogOut, Package, ShieldCheck } from "lucide-react";

export const Route = createFileRoute("/compte")({
  head: () => ({
    meta: [
      { title: "Mon compte — PMD Sénégal" },
      { name: "description", content: "Suivez vos commandes PMD, leur statut de paiement et de livraison." },
      { property: "og:title", content: "Mon compte — PMD" },
      { property: "og:description", content: "Espace client PMD : historique et suivi de commandes." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AccountPage,
});

function AccountPage() {
  const { user, isStaff, signOut, loading } = useAuth();

  const { data: orders = [] } = useQuery({
    queryKey: ["orders", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await ordersTable()
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as OrderRow[];
    },
  });

  const { data: items = [] } = useQuery({
    queryKey: ["order-items", user?.id, orders.length],
    enabled: orders.length > 0,
    queryFn: async () => {
      const { data, error } = await orderItemsTable()
        .select("*")
        .in("order_id", orders.map((o) => o.id));
      if (error) throw error;
      return (data ?? []) as OrderItemRow[];
    },
  });

  if (loading) return <div className="py-24 text-center text-muted-foreground">Chargement…</div>;

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="display text-4xl tracking-tight">Espace client</h1>
        <p className="mt-3 text-muted-foreground">Connectez-vous pour voir vos commandes.</p>
        <Link to="/auth" className="mt-6 inline-block rounded-full bg-ink px-6 py-2.5 text-sm font-medium text-ink-foreground">
          Se connecter
        </Link>
      </div>
    );
  }

  const spent = orders.reduce((s, o) => s + Number(o.total), 0);
  const active = orders.filter((o) => !["delivered", "cancelled"].includes(o.status)).length;
  const initials = (user.email ?? "?").slice(0, 2).toUpperCase();

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      {/* Identity band */}
      <header className="relative overflow-hidden rounded-3xl bg-ink px-6 py-10 text-ink-foreground sm:px-10">
        <div className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-ink-foreground/5 blur-2xl" />
        <div className="relative flex flex-wrap items-center gap-6">
          <div className="grid size-16 shrink-0 place-items-center rounded-2xl border border-ink-foreground/20 font-mono text-lg tracking-widest">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-ink-foreground/50">Espace client</p>
            <h1 className="display mt-1 truncate text-[clamp(1.9rem,5vw,3rem)] leading-none tracking-tight">
              {user.email}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            {isStaff && (
              <Link
                to="/admin"
                className="inline-flex items-center gap-2 rounded-full border border-ink-foreground/25 px-4 py-2 text-xs uppercase tracking-widest transition-colors hover:bg-ink-foreground hover:text-ink"
              >
                <ShieldCheck className="size-3.5" strokeWidth={1.5} /> Back-office
              </Link>
            )}
            <button
              type="button"
              onClick={() => signOut()}
              className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs uppercase tracking-widest text-ink-foreground/60 transition-colors hover:text-ink-foreground"
            >
              <LogOut className="size-3.5" strokeWidth={1.5} /> Déconnexion
            </button>
          </div>
        </div>

        <dl className="relative mt-10 grid grid-cols-3 gap-px overflow-hidden rounded-2xl bg-ink-foreground/10">
          {[
            { k: "Commandes", v: String(orders.length) },
            { k: "En cours", v: String(active) },
            { k: "Total dépensé", v: fcfa(spent) },
          ].map((s) => (
            <div key={s.k} className="bg-ink px-4 py-5 text-center">
              <dt className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-foreground/45">{s.k}</dt>
              <dd className="display mt-2 text-xl sm:text-2xl">{s.v}</dd>
            </div>
          ))}
        </dl>
      </header>

      <div className="mt-14 flex items-baseline justify-between border-b border-ink/10 pb-3">
        <h2 className="display text-2xl tracking-tight">Mes commandes</h2>
        <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
          {orders.length} au total
        </span>
      </div>

      {orders.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-dashed border-ink/15 px-6 py-16 text-center">
          <Package className="mx-auto size-8 text-muted-foreground" strokeWidth={1.2} />
          <p className="mt-4 text-muted-foreground">Aucune commande pour le moment.</p>
          <Link to="/" className="mt-6 inline-block rounded-full bg-ink px-6 py-2.5 text-sm font-medium text-ink-foreground">
            Découvrir les rayons
          </Link>
        </div>
      ) : (
        <ul className="mt-8 space-y-5">
          {orders.map((o, i) => (
            <li
              key={o.id}
              className="rise group rounded-3xl border border-ink/10 bg-card p-6 transition-all duration-300 hover:-translate-y-0.5 hover:border-ink/25 hover:shadow-[0_18px_40px_-28px_rgba(0,0,0,0.5)]"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-mono text-sm tracking-wider">{o.order_number}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{frDate(o.created_at)}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-ink/15 px-3 py-1 text-[11px] uppercase tracking-widest">
                    {orderStatusLabel(o.status)}
                  </span>
                  <span className="rounded-full bg-ember/12 px-3 py-1 text-[11px] uppercase tracking-widest text-ember">
                    {payStatusLabel(o.pay_status)}
                  </span>
                </div>
                <p className="display text-2xl leading-none">{fcfa(o.total)}</p>
              </div>

              <ul className="mt-5 space-y-1.5 border-t border-ink/8 pt-4 text-sm text-muted-foreground">
                {items
                  .filter((it) => it.order_id === o.id)
                  .map((it) => (
                    <li key={it.id} className="flex justify-between gap-3">
                      <span>
                        <span className="font-mono text-xs">{it.quantity}×</span> {it.product_name}
                      </span>
                      <span className="tabular-nums">{fcfa(it.unit_price * it.quantity)}</span>
                    </li>
                  ))}
              </ul>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-muted-foreground">
                  {o.address} · {o.zone_label}
                </p>
                <Link
                  to="/commande/$number"
                  params={{ number: o.order_number }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-ink px-5 py-2 text-xs font-medium text-ink-foreground transition-colors hover:bg-ember hover:text-ember-foreground"
                >
                  Suivi & reçu
                  <ArrowUpRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5" strokeWidth={2} />
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
