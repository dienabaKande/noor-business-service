import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { frMessage } from "@/lib/errors";
import {
  LayoutDashboard,
  ClipboardList,
  Package,
  FolderTree,
  Truck,
  Store,
  LogOut,
  Menu,
  Users,
  ReceiptText,
  Download,
  ShieldAlert,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import {
  categoriesTable,
  fetchCategories,
  fetchProducts,
  fetchZones,
  orderItemsTable,
  ordersTable,
  productsTable,
  zonesTable,
  type AttributeField,
  type Category,
  type OrderItemRow,
  type OrderRow,
  type Product,
} from "@/lib/catalog";
import { fcfa, dateFr, ORDER_STATUS, PAY_STATUS, paymentLabel, orderStatusLabel, payStatusLabel } from "@/lib/format";
import {
  fetchCompanySettings,
  fetchRestrictedTerms,
  companyTable,
  restrictedTable,
  profilesTable,
  rolesTable,
  checkRestricted,
  vatBreakdown,
  type CompanySettings,
  type RestrictedTerm,
} from "@/lib/settings";
import { downloadCsv, downloadExcel, type Column } from "@/lib/export";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Back-office — PMD Sénégal" },
      { name: "description", content: "Gestion du catalogue, des catégories, des zones de livraison et des commandes PMD." },
      { property: "og:title", content: "Back-office — PMD" },
      { property: "og:description", content: "Administration de la marketplace PMD." },
    ],
  }),
  component: AdminPage,
});

const TABS = [
  { id: "dashboard", label: "Supervision", icon: LayoutDashboard, hint: "Revenus & ventes" },
  { id: "commandes", label: "Commandes", icon: ClipboardList, hint: "Suivi & statuts" },
  { id: "produits", label: "Produits", icon: Package, hint: "Catalogue & stock" },
  { id: "categories", label: "Catégories", icon: FolderTree, hint: "Arborescence" },
  { id: "livraison", label: "Livraison", icon: Truck, hint: "Zones & frais" },
  { id: "utilisateurs", label: "Utilisateurs", icon: Users, hint: "Comptes & rôles" },
  { id: "facturation", label: "Facturation", icon: ReceiptText, hint: "NINEA, TVA & produits interdits" },
] as const;
type Tab = (typeof TABS)[number]["id"];

function AdminPage() {
  const { isStaff, loading, user, roles, signOut } = useAuth();
  const [tab, setTab] = useState<Tab>("dashboard");
  const [navOpen, setNavOpen] = useState(false);

  if (loading)
    return <div className="py-24 text-center text-ink-foreground/60">Chargement…</div>;

  if (!user || !isStaff) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center text-ink-foreground">
        <h1 className="display text-4xl font-extrabold tracking-tighter">Accès réservé</h1>
        <p className="mt-3 text-ink-foreground/60">
          {user ? "Ce compte client n'a pas d'accès équipe." : "Cet espace est réservé à l'équipe PMD."}
        </p>
        <Link
          to="/admin/login"
          className="mt-6 inline-block rounded-full bg-ember px-6 py-2.5 text-sm font-semibold text-ember-foreground"
        >
          Connexion équipe
        </Link>
        <Link to="/" className="mt-4 block text-sm text-ink-foreground/60 hover:text-ink-foreground">
          Retour à la boutique
        </Link>
      </div>
    );
  }

  const current = TABS.find((t) => t.id === tab)!;
  const role = roles.includes("admin") ? "Administrateur" : roles.includes("manager") ? "Manager" : "Support";

  const nav = (
    <nav className="flex flex-col gap-1">
      {TABS.map((t) => {
        const Icon = t.icon;
        const active = tab === t.id;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setTab(t.id);
              setNavOpen(false);
            }}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${
              active
                ? "bg-ember text-ember-foreground font-semibold"
                : "text-ink-foreground/65 hover:bg-white/5 hover:text-ink-foreground"
            }`}
          >
            <Icon className="size-4 shrink-0" strokeWidth={1.75} />
            <span className="flex-1">{t.label}</span>
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-ink text-ink-foreground">
      {/* Sidebar admin */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-white/10 px-4 py-6 lg:flex">
        <div className="px-2">
          <p className="display text-2xl font-extrabold tracking-tighter">PMD</p>
          <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.25em] text-ember">Back-office</p>
        </div>
        <div className="mt-8 flex-1">{nav}</div>
        <div className="border-t border-white/10 pt-4">
          <p className="truncate px-3 text-xs text-ink-foreground/60">{user.email}</p>
          <p className="mt-0.5 px-3 font-mono text-[10px] uppercase tracking-[0.2em] text-ember">{role}</p>
          <Link
            to="/"
            className="mt-3 flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-ink-foreground/70 hover:bg-white/5 hover:text-ink-foreground"
          >
            <Store className="size-4" strokeWidth={1.75} /> Voir la boutique
          </Link>
          <button
            type="button"
            onClick={() => signOut()}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-ink-foreground/70 hover:bg-white/5 hover:text-destructive"
          >
            <LogOut className="size-4" strokeWidth={1.75} /> Déconnexion
          </button>
        </div>
      </aside>

      {/* Zone de travail */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-white/10 bg-ink/90 px-4 py-4 backdrop-blur-xl lg:px-8">
          <button
            type="button"
            onClick={() => setNavOpen((v) => !v)}
            className="rounded-lg border border-white/15 p-2 lg:hidden"
            aria-label="Menu admin"
          >
            <Menu className="size-4" />
          </button>
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-ember">Espace administration</p>
            <h1 className="display truncate text-2xl font-extrabold tracking-tighter">{current.label}</h1>
          </div>
          <div className="ml-auto hidden items-center gap-3 sm:flex">
            <span className="rounded-full border border-ember/40 bg-ember/10 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.2em] text-ember">
              {role}
            </span>
            <Link to="/" className="text-sm text-ink-foreground/70 hover:text-ink-foreground lg:hidden">
              Boutique
            </Link>
          </div>
        </header>

        {navOpen && (
          <div className="border-b border-white/10 bg-ink px-4 py-3 lg:hidden">
            {nav}
            <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3 text-sm">
              <Link to="/" className="text-ink-foreground/70">Voir la boutique</Link>
              <button type="button" onClick={() => signOut()} className="text-destructive">
                Déconnexion
              </button>
            </div>
          </div>
        )}

        <main className="admin-surface flex-1 rounded-none bg-background px-4 py-8 text-foreground lg:m-4 lg:rounded-2xl lg:px-8">
          <p className="mb-6 font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
            {current.hint}
          </p>
          {tab === "dashboard" && <DashboardPanel />}
          {tab === "commandes" && <OrdersPanel />}
          {tab === "produits" && <ProductsPanel />}
          {tab === "categories" && <CategoriesPanel />}
          {tab === "livraison" && <ZonesPanel />}
          {tab === "utilisateurs" && <UsersPanel />}
          {tab === "facturation" && <BillingPanel />}
        </main>
      </div>
    </div>
  );
}

/* ---------- Dashboard ---------- */

function DashboardPanel() {
  const { data: orders = [] } = useQuery({
    queryKey: ["admin", "orders"],
    queryFn: async () => {
      const { data, error } = await ordersTable().select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as OrderRow[];
    },
  });
  const { data: items = [] } = useQuery({
    queryKey: ["admin", "order-items"],
    queryFn: async () => {
      const { data, error } = await orderItemsTable().select("*");
      if (error) throw error;
      return (data ?? []) as OrderItemRow[];
    },
  });
  const { data: products = [] } = useQuery({
    queryKey: ["admin", "products"],
    queryFn: () => fetchProducts({ includeInactive: true, limit: 300 }),
  });

  const valid = orders.filter((o) => o.status !== "cancelled" && o.status !== "returned");
  const revenue = valid.reduce((s, o) => s + o.total, 0);
  const paid = orders.filter((o) => o.pay_status === "paid").reduce((s, o) => s + o.total, 0);
  const avg = valid.length ? Math.round(revenue / valid.length) : 0;
  const pending = orders.filter((o) => o.status === "pending").length;
  const validIds = new Set(valid.map((o) => o.id));

  const byProduct = new Map<string, { name: string; qty: number; ca: number; image: string | null }>();
  for (const it of items) {
    if (!validIds.has(it.order_id)) continue;
    const cur = byProduct.get(it.product_name) ?? { name: it.product_name, qty: 0, ca: 0, image: it.image_url };
    cur.qty += it.quantity;
    cur.ca += it.quantity * it.unit_price;
    byProduct.set(it.product_name, cur);
  }
  const top = [...byProduct.values()].sort((a, b) => b.qty - a.qty).slice(0, 6);
  const maxQty = top[0]?.qty ?? 1;

  // 6 derniers mois
  const months: { label: string; total: number }[] = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const total = valid
      .filter((o) => {
        const od = new Date(o.created_at);
        return od.getFullYear() === d.getFullYear() && od.getMonth() === d.getMonth();
      })
      .reduce((s, o) => s + o.total, 0);
    months.push({ label: d.toLocaleDateString("fr-FR", { month: "short" }), total });
  }
  const maxMonth = Math.max(1, ...months.map((m) => m.total));

  const lowStock = products.filter((p) => p.is_active && p.stock <= 3).slice(0, 6);

  const orderColumns: Column<OrderRow>[] = [
    { header: "N° commande", value: (o) => o.order_number },
    { header: "Date", value: (o) => dateFr(o.created_at) },
    { header: "Client", value: (o) => o.customer_name },
    { header: "Téléphone", value: (o) => o.phone },
    { header: "Adresse", value: (o) => o.address },
    { header: "Zone", value: (o) => o.zone_label ?? "" },
    { header: "Statut", value: (o) => orderStatusLabel(o.status) },
    { header: "Paiement", value: (o) => paymentLabel(o.method) },
    { header: "État paiement", value: (o) => payStatusLabel(o.pay_status) },
    { header: "Sous-total (FCFA)", value: (o) => o.subtotal },
    { header: "Livraison (FCFA)", value: (o) => o.delivery_fee },
    { header: "Total (FCFA)", value: (o) => o.total },
  ];

  type SaleLine = { name: string; qty: number; ca: number };
  const salesRows: SaleLine[] = [...byProduct.values()]
    .map((t) => ({ name: t.name, qty: t.qty, ca: t.ca }))
    .sort((a, b) => b.ca - a.ca);
  const salesColumns: Column<SaleLine>[] = [
    { header: "Produit", value: (r) => r.name },
    { header: "Quantité vendue", value: (r) => r.qty },
    { header: "Chiffre d'affaires (FCFA)", value: (r) => r.ca },
  ];

  const stamp = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap gap-2">
        <ExportButton label="Commandes .csv" onClick={() => downloadCsv(`pmd-commandes-${stamp}`, orders, orderColumns)} />
        <ExportButton
          label="Commandes .xls"
          onClick={() => downloadExcel(`pmd-commandes-${stamp}`, "Commandes", orders, orderColumns)}
        />
        <ExportButton label="Ventes .csv" onClick={() => downloadCsv(`pmd-ventes-${stamp}`, salesRows, salesColumns)} />
        <ExportButton
          label="Ventes .xls"
          onClick={() => downloadExcel(`pmd-ventes-${stamp}`, "Ventes", salesRows, salesColumns)}
        />
      </div>

      <div className="grid gap-px overflow-hidden rounded-xl bg-ink/10 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="Chiffre d'affaires" value={fcfa(revenue)} hint={`${valid.length} commande(s)`} />
        <Kpi label="Encaissé" value={fcfa(paid)} hint="paiements confirmés" />
        <Kpi label="Panier moyen" value={fcfa(avg)} hint="par commande" />
        <Kpi label="À traiter" value={String(pending)} hint="commandes en attente" />
      </div>

      <section>
        <h2 className="font-mono text-[11px] uppercase tracking-[0.25em] text-ember">Revenus — 6 derniers mois</h2>
        <div className="mt-5 flex h-48 items-end gap-3 border-b border-ink/10 pb-2">
          {months.map((m) => (
            <div key={m.label} className="flex flex-1 flex-col items-center gap-2">
              <span className="font-mono text-[10px] text-muted-foreground">{m.total ? fcfa(m.total) : ""}</span>
              <div
                className="w-full rounded-t-md bg-ember/80 transition-all"
                style={{ height: `${Math.max(2, (m.total / maxMonth) * 100)}%` }}
              />
              <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">{m.label}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-10 lg:grid-cols-2">
        <section>
          <h2 className="font-mono text-[11px] uppercase tracking-[0.25em] text-ember">Meilleures ventes</h2>
          {top.length === 0 ? (
            <Empty text="Aucune vente pour l'instant." />
          ) : (
            <ul className="mt-4 space-y-4">
              {top.map((t, i) => (
                <li key={t.name} className="flex items-center gap-3">
                  <span className="font-mono text-xs text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
                  <div className="size-10 shrink-0 overflow-hidden rounded-md bg-sand">
                    {t.image && <img src={t.image} alt="" className="size-full object-cover" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{t.name}</p>
                    <div className="mt-1 h-1.5 w-full rounded-full bg-ink/10">
                      <div className="h-full rounded-full bg-ink" style={{ width: `${(t.qty / maxQty) * 100}%` }} />
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-xs font-semibold">{t.qty} vendus</p>
                    <p className="font-mono text-[10px] text-muted-foreground">{fcfa(t.ca)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h2 className="font-mono text-[11px] uppercase tracking-[0.25em] text-ember">Stock faible</h2>
          {lowStock.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">Tous les stocks sont confortables.</p>
          ) : (
            <ul className="mt-4 divide-y divide-ink/10">
              {lowStock.map((p) => (
                <li key={p.id} className="flex items-center justify-between py-2.5 text-sm">
                  <span className="truncate pr-3">{p.name}</span>
                  <span className={`font-mono text-xs ${p.stock === 0 ? "text-destructive" : "text-muted-foreground"}`}>
                    {p.stock === 0 ? "rupture" : `${p.stock} restant(s)`}
                  </span>
                </li>
              ))}
            </ul>
          )}

          <h2 className="mt-10 font-mono text-[11px] uppercase tracking-[0.25em] text-ember">Dernières commandes</h2>
          <ul className="mt-4 divide-y divide-ink/10">
            {orders.slice(0, 5).map((o) => (
              <li key={o.id} className="flex items-center justify-between py-2.5 text-sm">
                <span className="font-mono text-xs">{o.order_number}</span>
                <span className="text-xs text-muted-foreground">{dateFr(o.created_at)}</span>
                <span className="font-semibold">{fcfa(o.total)}</span>
              </li>
            ))}
          </ul>
          {orders.length === 0 && <p className="mt-2 text-sm text-muted-foreground">Aucune commande.</p>}
        </section>
      </div>
    </div>
  );
}

function ExportButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-2 rounded-full border-2 border-ink/15 bg-card px-4 py-2 text-sm font-semibold transition-colors hover:border-ember hover:text-ember"
    >
      <Download className="size-4" strokeWidth={1.75} /> {label}
    </button>
  );
}

function Kpi({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="bg-card p-5">
      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">{label}</p>
      <p className="display mt-2 text-3xl font-extrabold tracking-tighter">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

/* ---------- Commandes ---------- */

function OrdersPanel() {
  const qc = useQueryClient();
  const { data: orders = [] } = useQuery({
    queryKey: ["admin", "orders"],
    queryFn: async () => {
      const { data, error } = await ordersTable().select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as OrderRow[];
    },
  });
  const { data: items = [] } = useQuery({
    queryKey: ["admin", "order-items"],
    queryFn: async () => {
      const { data, error } = await orderItemsTable().select("*");
      if (error) throw error;
      return (data ?? []) as OrderItemRow[];
    },
  });

  const update = async (id: string, patch: Record<string, string>) => {
    const { error } = await ordersTable().update(patch).eq("id", id);
    if (error) { toast.error("Mise à jour impossible", { description: frMessage(error) }); return; }
    toast.success("Commande mise à jour");
    qc.invalidateQueries({ queryKey: ["admin", "orders"] });
  };

  if (!orders.length) return <Empty text="Aucune commande enregistrée." />;

  return (
    <ul className="space-y-4">
      {orders.map((o) => (
        <li key={o.id} className="rounded-xl border-2 border-ink/10 bg-card p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="font-mono text-sm font-bold">{o.order_number}</p>
              <p className="text-xs text-muted-foreground">{dateFr(o.created_at)} · {paymentLabel(o.method)}</p>
              <p className="mt-2 text-sm font-semibold">{o.customer_name} — {o.phone}</p>
              <p className="text-xs text-muted-foreground">{o.address} · {o.zone_label}</p>
            </div>
            <p className="display text-2xl font-extrabold">{fcfa(o.total)}</p>
          </div>

          <ul className="mt-3 border-t-2 border-ink/5 pt-3 text-sm text-muted-foreground">
            {items.filter((i) => i.order_id === o.id).map((i) => (
              <li key={i.id}>{i.quantity} × {i.product_name}</li>
            ))}
          </ul>

          <div className="mt-4 flex flex-wrap gap-3">
            <label className="text-xs">
              <span className="font-mono uppercase tracking-widest text-muted-foreground">Statut</span>
              <select
                value={o.status}
                onChange={(e) => update(o.id, { status: e.target.value })}
                className="mt-1 block rounded-lg border-2 border-ink/15 bg-card px-3 py-1.5 text-sm"
              >
                {Object.entries(ORDER_STATUS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </label>
            <label className="text-xs">
              <span className="font-mono uppercase tracking-widest text-muted-foreground">Paiement</span>
              <select
                value={o.pay_status}
                onChange={(e) => update(o.id, { pay_status: e.target.value })}
                className="mt-1 block rounded-lg border-2 border-ink/15 bg-card px-3 py-1.5 text-sm"
              >
                {Object.entries(PAY_STATUS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </label>
          </div>
        </li>
      ))}
    </ul>
  );
}

/* ---------- Produits ---------- */

const emptyProduct = {
  name: "",
  slug: "",
  description: "",
  price: 0,
  compare_price: 0,
  stock: 0,
  category_id: "",
  brand: "",
  images: "",
  delivery_estimate: "Livraison 24-72h",
  is_featured: false,
  is_active: true,
};

function ProductsPanel() {
  const qc = useQueryClient();
  const { data: products = [] } = useQuery({
    queryKey: ["admin", "products"],
    queryFn: () => fetchProducts({ includeInactive: true, limit: 200 }),
  });
  const { data: categories = [] } = useQuery({ queryKey: ["categories"], queryFn: fetchCategories });
  const { data: restricted = [] } = useQuery({ queryKey: ["restricted-terms"], queryFn: fetchRestrictedTerms });

  const [form, setForm] = useState({ ...emptyProduct });
  const [attrs, setAttrs] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<string | null>(null);

  const schema = categories.find((c) => c.id === form.category_id)?.attribute_schema ?? [];

  const reset = () => {
    setForm({ ...emptyProduct });
    setAttrs({});
    setEditing(null);
  };

  const audit = checkRestricted(`${form.name} ${form.description}`, restricted);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (audit.blocked.length) {
      toast.error("Produit interdit à la vente", {
        description: `${audit.blocked.map((t) => t.term).join(", ")} — ${audit.blocked[0]!.reason}`,
      });
      return;
    }
    const payload = {
      name: form.name,
      slug: form.slug || form.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
      description: form.description,
      price: Number(form.price),
      compare_price: Number(form.compare_price) || null,
      stock: Number(form.stock),
      category_id: form.category_id || null,
      brand: form.brand || null,
      images: form.images.split(/[\n,]/).map((s) => s.trim()).filter(Boolean),
      delivery_estimate: form.delivery_estimate,
      is_featured: form.is_featured,
      is_active: form.is_active,
      attributes: attrs,
    };
    const { error } = editing
      ? await productsTable().update(payload).eq("id", editing)
      : await productsTable().insert(payload);
    if (error) { toast.error("Enregistrement impossible", { description: frMessage(error) }); return; }
    toast.success(editing ? "Produit mis à jour" : "Produit créé");
    reset();
    qc.invalidateQueries({ queryKey: ["admin", "products"] });
    qc.invalidateQueries({ queryKey: ["products"] });
  };

  const edit = (p: Product) => {
    setEditing(p.id);
    setForm({
      name: p.name,
      slug: p.slug,
      description: p.description ?? "",
      price: p.price,
      compare_price: p.compare_price ?? 0,
      stock: p.stock,
      category_id: p.category_id ?? "",
      brand: p.brand ?? "",
      images: (p.images ?? []).join("\n"),
      delivery_estimate: p.delivery_estimate,
      is_featured: p.is_featured,
      is_active: p.is_active,
    });
    setAttrs(p.attributes ?? {});
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const remove = async (id: string) => {
    const { error } = await productsTable().delete().eq("id", id);
    if (error) { toast.error("Suppression impossible", { description: frMessage(error) }); return; }
    toast.success("Produit supprimé");
    qc.invalidateQueries({ queryKey: ["admin", "products"] });
    qc.invalidateQueries({ queryKey: ["products"] });
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[360px_1fr]">
      <form onSubmit={save} className="h-fit space-y-3 rounded-xl border-2 border-ink bg-card p-5">
        <h2 className="font-mono text-[11px] uppercase tracking-[0.25em] text-ember">
          {editing ? "Modifier le produit" : "Nouveau produit"}
        </h2>
        <Text label="Nom" value={form.name} onChange={(v) => setForm({ ...form, name: v })} required />
        <Text label="Slug (auto si vide)" value={form.slug} onChange={(v) => setForm({ ...form, slug: v })} />
        <label className="block">
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Catégorie</span>
          <select
            value={form.category_id}
            onChange={(e) => setForm({ ...form, category_id: e.target.value })}
            className="mt-1 w-full rounded-lg border-2 border-ink/15 bg-card px-3 py-2 text-sm"
          >
            <option value="">—</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </label>
        <Text label="Marque" value={form.brand} onChange={(v) => setForm({ ...form, brand: v })} />
        <Text label="Prix (FCFA)" type="number" value={String(form.price)} onChange={(v) => setForm({ ...form, price: Number(v) })} required />
        <Text label="Prix barré" type="number" value={String(form.compare_price)} onChange={(v) => setForm({ ...form, compare_price: Number(v) })} />
        <Text label="Stock" type="number" value={String(form.stock)} onChange={(v) => setForm({ ...form, stock: Number(v) })} />
        <Text label="Délai de livraison" value={form.delivery_estimate} onChange={(v) => setForm({ ...form, delivery_estimate: v })} />
        <label className="block">
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Description</span>
          <textarea
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            rows={3}
            className="mt-1 w-full rounded-lg border-2 border-ink/15 bg-card px-3 py-2 text-sm"
          />
        </label>
        <ImagesField value={form.images} onChange={(v) => setForm({ ...form, images: v })} />

        {(audit.blocked.length > 0 || audit.warned.length > 0) && (
          <div
            className={`flex gap-2 rounded-lg border-2 p-3 text-xs ${
              audit.blocked.length ? "border-destructive/40 bg-destructive/5" : "border-ember/40 bg-ember/5"
            }`}
          >
            <ShieldAlert className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
            <div>
              {audit.blocked.map((t) => (
                <p key={t.id} className="font-semibold text-destructive">
                  « {t.term} » — {t.reason}
                </p>
              ))}
              {audit.warned.map((t) => (
                <p key={t.id} className="text-foreground/80">
                  « {t.term} » — {t.reason} (catégorie réglementée)
                </p>
              ))}
            </div>
          </div>
        )}


        {schema.length > 0 && (
          <div className="space-y-2 rounded-lg bg-secondary p-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              Critères de la catégorie
            </p>
            {schema.map((f) => (
              <label key={f.key} className="block">
                <span className="text-xs font-semibold">{f.label}</span>
                {f.options?.length ? (
                  <select
                    value={attrs[f.key] ?? ""}
                    onChange={(e) => setAttrs({ ...attrs, [f.key]: e.target.value })}
                    className="mt-1 w-full rounded-lg border-2 border-ink/15 bg-card px-3 py-1.5 text-sm"
                  >
                    <option value="">—</option>
                    {f.options.map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                ) : (
                  <input
                    value={attrs[f.key] ?? ""}
                    onChange={(e) => setAttrs({ ...attrs, [f.key]: e.target.value })}
                    className="mt-1 w-full rounded-lg border-2 border-ink/15 bg-card px-3 py-1.5 text-sm"
                  />
                )}
              </label>
            ))}
          </div>
        )}

        <div className="flex gap-4 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={form.is_featured} onChange={(e) => setForm({ ...form, is_featured: e.target.checked })} />
            Coup de cœur
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
            Actif
          </label>
        </div>

        <div className="flex gap-2 pt-2">
          <button
            type="submit"
            disabled={audit.blocked.length > 0}
            className="flex-1 rounded-full bg-ink py-2.5 font-semibold text-ink-foreground disabled:cursor-not-allowed disabled:bg-ink/25"
          >
            {editing ? "Enregistrer" : "Créer"}
          </button>
          {editing && (
            <button type="button" onClick={reset} className="rounded-full border-2 border-ink/15 px-4 text-sm font-semibold">
              Annuler
            </button>
          )}
        </div>
      </form>

      <ul className="space-y-2">
        {products.map((p) => (
          <li key={p.id} className="flex items-center gap-3 rounded-xl border-2 border-ink/10 bg-card p-3">
            <div className="size-14 shrink-0 overflow-hidden rounded-lg bg-sand">
              {p.images?.[0] && <img src={p.images[0]} alt="" className="size-full object-cover" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{p.name}</p>
              <p className="font-mono text-xs text-muted-foreground">
                {fcfa(p.price)} · stock {p.stock} {p.is_active ? "" : "· inactif"}
              </p>
            </div>
            <button type="button" onClick={() => edit(p)} className="text-sm font-semibold text-ember">Éditer</button>
            <button type="button" onClick={() => remove(p.id)} className="text-sm text-muted-foreground hover:text-destructive">Suppr.</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------- Catégories ---------- */

function CategoriesPanel() {
  const qc = useQueryClient();
  const { data: categories = [] } = useQuery({ queryKey: ["categories"], queryFn: fetchCategories });
  const [form, setForm] = useState({
    name: "",
    slug: "",
    description: "",
    icon: "package",
    parent_id: "",
    sort_order: 0,
    is_active: true,
  });
  const [fields, setFields] = useState<AttributeField[]>([]);
  const [editing, setEditing] = useState<string | null>(null);

  const reset = () => {
    setForm({ name: "", slug: "", description: "", icon: "package", parent_id: "", sort_order: 0, is_active: true });
    setFields([]);
    setEditing(null);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: form.name,
      slug: form.slug || form.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
      description: form.description,
      icon: form.icon,
      parent_id: form.parent_id || null,
      sort_order: Number(form.sort_order),
      is_active: form.is_active,
      attribute_schema: fields.filter((f) => f.key && f.label),
    };
    const { error } = editing
      ? await categoriesTable().update(payload).eq("id", editing)
      : await categoriesTable().insert(payload);
    if (error) { toast.error("Enregistrement impossible", { description: frMessage(error) }); return; }
    toast.success(editing ? "Catégorie mise à jour" : "Catégorie créée");
    reset();
    qc.invalidateQueries({ queryKey: ["categories"] });
  };

  const edit = (c: Category) => {
    setEditing(c.id);
    setForm({
      name: c.name,
      slug: c.slug,
      description: c.description ?? "",
      icon: c.icon,
      parent_id: c.parent_id ?? "",
      sort_order: c.sort_order,
      is_active: c.is_active,
    });
    setFields(c.attribute_schema ?? []);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const remove = async (id: string) => {
    const { error } = await categoriesTable().delete().eq("id", id);
    if (error) { toast.error("Suppression impossible", { description: frMessage(error) }); return; }
    toast.success("Catégorie supprimée");
    qc.invalidateQueries({ queryKey: ["categories"] });
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[360px_1fr]">
      <form onSubmit={save} className="h-fit space-y-3 rounded-xl border-2 border-ink bg-card p-5">
        <h2 className="font-mono text-[11px] uppercase tracking-[0.25em] text-ember">
          {editing ? "Modifier la catégorie" : "Nouvelle catégorie"}
        </h2>
        <Text label="Nom" value={form.name} onChange={(v) => setForm({ ...form, name: v })} required />
        <Text label="Slug (auto si vide)" value={form.slug} onChange={(v) => setForm({ ...form, slug: v })} />
        <Text label="Description" value={form.description} onChange={(v) => setForm({ ...form, description: v })} />
        <label className="block">
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Icône</span>
          <select
            value={form.icon}
            onChange={(e) => setForm({ ...form, icon: e.target.value })}
            className="mt-1 w-full rounded-lg border-2 border-ink/15 bg-card px-3 py-2 text-sm"
          >
            {["package", "shirt", "smartphone", "sofa", "sparkles", "apple", "headphones", "footprints"].map((i) => (
              <option key={i} value={i}>{i}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Catégorie parente</span>
          <select
            value={form.parent_id}
            onChange={(e) => setForm({ ...form, parent_id: e.target.value })}
            className="mt-1 w-full rounded-lg border-2 border-ink/15 bg-card px-3 py-2 text-sm"
          >
            <option value="">Aucune (racine)</option>
            {categories.filter((c) => c.id !== editing).map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </label>
        <Text label="Ordre" type="number" value={String(form.sort_order)} onChange={(v) => setForm({ ...form, sort_order: Number(v) })} />

        <div className="space-y-2 rounded-lg bg-secondary p-3">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            Critères propres à cette catégorie
          </p>
          {fields.map((f, i) => (
            <div key={i} className="space-y-1 rounded-md bg-card p-2">
              <div className="flex gap-1">
                <input
                  placeholder="clé (ex: taille)"
                  value={f.key}
                  onChange={(e) => setFields(fields.map((x, j) => (j === i ? { ...x, key: e.target.value } : x)))}
                  className="w-full rounded border-2 border-ink/10 px-2 py-1 text-xs"
                />
                <input
                  placeholder="Libellé"
                  value={f.label}
                  onChange={(e) => setFields(fields.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
                  className="w-full rounded border-2 border-ink/10 px-2 py-1 text-xs"
                />
              </div>
              <input
                placeholder="Options séparées par des virgules"
                value={(f.options ?? []).join(", ")}
                onChange={(e) =>
                  setFields(
                    fields.map((x, j) =>
                      j === i ? { ...x, options: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) } : x,
                    ),
                  )
                }
                className="w-full rounded border-2 border-ink/10 px-2 py-1 text-xs"
              />
              <button type="button" onClick={() => setFields(fields.filter((_, j) => j !== i))} className="text-[11px] text-destructive">
                Retirer
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => setFields([...fields, { key: "", label: "", type: "select", options: [] }])}
            className="w-full rounded-full border-2 border-ink/15 py-1.5 text-xs font-semibold"
          >
            + Ajouter un critère
          </button>
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
          Active
        </label>

        <div className="flex gap-2 pt-2">
          <button type="submit" className="flex-1 rounded-full bg-ink py-2.5 font-semibold text-ink-foreground">
            {editing ? "Enregistrer" : "Créer"}
          </button>
          {editing && (
            <button type="button" onClick={reset} className="rounded-full border-2 border-ink/15 px-4 text-sm font-semibold">
              Annuler
            </button>
          )}
        </div>
      </form>

      <ul className="space-y-2">
        {categories.map((c) => (
          <li key={c.id} className="flex items-center gap-3 rounded-xl border-2 border-ink/10 bg-card p-3">
            <div className="min-w-0 flex-1">
              <p className="font-semibold">
                {c.parent_id ? "↳ " : ""}{c.name}
              </p>
              <p className="font-mono text-xs text-muted-foreground">
                /{c.slug} · {(c.attribute_schema ?? []).length} critère(s){c.is_active ? "" : " · inactive"}
              </p>
            </div>
            <button type="button" onClick={() => edit(c)} className="text-sm font-semibold text-ember">Éditer</button>
            <button type="button" onClick={() => remove(c.id)} className="text-sm text-muted-foreground hover:text-destructive">Suppr.</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------- Zones ---------- */

function ZonesPanel() {
  const qc = useQueryClient();
  const { data: zones = [] } = useQuery({ queryKey: ["zones"], queryFn: fetchZones });
  const [form, setForm] = useState({ name: "", region: "", fee: 0, delay_label: "" });

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await zonesTable().insert({ ...form, fee: Number(form.fee), is_active: true });
    if (error) { toast.error("Création impossible", { description: frMessage(error) }); return; }
    toast.success("Zone ajoutée");
    setForm({ name: "", region: "", fee: 0, delay_label: "" });
    qc.invalidateQueries({ queryKey: ["zones"] });
  };

  const update = async (id: string, patch: Record<string, unknown>) => {
    const { error } = await zonesTable().update(patch).eq("id", id);
    if (error) { toast.error("Mise à jour impossible", { description: frMessage(error) }); return; }
    qc.invalidateQueries({ queryKey: ["zones"] });
  };

  const remove = async (id: string) => {
    const { error } = await zonesTable().delete().eq("id", id);
    if (error) { toast.error("Suppression impossible", { description: frMessage(error) }); return; }
    qc.invalidateQueries({ queryKey: ["zones"] });
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[360px_1fr]">
      <form onSubmit={create} className="h-fit space-y-3 rounded-xl border-2 border-ink bg-card p-5">
        <h2 className="font-mono text-[11px] uppercase tracking-[0.25em] text-ember">Nouvelle zone</h2>
        <Text label="Nom" value={form.name} onChange={(v) => setForm({ ...form, name: v })} required />
        <Text label="Région" value={form.region} onChange={(v) => setForm({ ...form, region: v })} required />
        <Text label="Frais (FCFA)" type="number" value={String(form.fee)} onChange={(v) => setForm({ ...form, fee: Number(v) })} />
        <Text label="Délai" value={form.delay_label} onChange={(v) => setForm({ ...form, delay_label: v })} placeholder="24-48h" />
        <button type="submit" className="w-full rounded-full bg-ink py-2.5 font-semibold text-ink-foreground">Ajouter</button>
      </form>

      <ul className="space-y-2">
        {zones.map((z) => (
          <li key={z.id} className="flex flex-wrap items-center gap-3 rounded-xl border-2 border-ink/10 bg-card p-3">
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{z.name}</p>
              <p className="font-mono text-xs text-muted-foreground">{z.region} · {z.delay_label}</p>
            </div>
            <input
              type="number"
              defaultValue={z.fee}
              onBlur={(e) => update(z.id, { fee: Number(e.target.value) })}
              aria-label={`Frais ${z.name}`}
              className="w-28 rounded-lg border-2 border-ink/15 px-2 py-1 text-sm"
            />
            <button type="button" onClick={() => remove(z.id)} className="text-sm text-muted-foreground hover:text-destructive">Suppr.</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------- Images (upload + URL) ---------- */

function ImagesField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [busy, setBusy] = useState(false);
  const urls = value.split(/[\n,]/).map((s) => s.trim()).filter(Boolean);

  const setUrls = (list: string[]) => onChange(list.join("\n"));

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    try {
      const added: string[] = [];
      for (const file of Array.from(files)) {
        const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
        const path = `${crypto.randomUUID()}.${ext}`;
        const { error } = await supabase.storage.from("product-images").upload(path, file, {
          cacheControl: "31536000",
          upsert: false,
        });
        if (error) throw error;
        const { data, error: signErr } = await supabase.storage
          .from("product-images")
          .createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
        if (signErr || !data?.signedUrl) throw signErr ?? new Error("URL indisponible");
        added.push(data.signedUrl);
      }
      setUrls([...urls, ...added]);
      toast.success(`${added.length} image(s) ajoutée(s)`);
    } catch (err) {
      toast.error("Upload impossible", { description: frMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2">
      <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Images du produit</span>

      <div className="flex gap-2">
        <label
          className={`flex-1 cursor-pointer rounded-lg border-2 border-dashed border-ink/20 px-3 py-3 text-center text-xs font-semibold transition hover:border-ember ${
            busy ? "opacity-60" : ""
          }`}
        >
          {busy ? "Envoi en cours…" : "Téléverser une image"}
          <input
            type="file"
            accept="image/*"
            multiple
            disabled={busy}
            className="hidden"
            onChange={(e) => {
              void upload(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
      </div>

      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={2}
        placeholder="…ou collez une URL d'image par ligne"
        className="w-full rounded-lg border-2 border-ink/15 bg-card px-3 py-2 text-xs"
      />

      {urls.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {urls.map((u, i) => (
            <div key={`${u}-${i}`} className="relative size-16 overflow-hidden rounded-lg border border-ink/10 bg-sand">
              <img src={u} alt="" className="size-full object-cover" />
              <button
                type="button"
                aria-label="Retirer l'image"
                onClick={() => setUrls(urls.filter((_, idx) => idx !== i))}
                className="absolute right-0 top-0 bg-ink/80 px-1.5 text-xs text-ink-foreground"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------- utils ---------- */

function Empty({ text }: { text: string }) {
  return <p className="rounded-xl border-2 border-dashed border-ink/15 p-12 text-center text-muted-foreground">{text}</p>;
}

function Text({
  label,
  value,
  onChange,
  type = "text",
  required,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">{label}</span>
      <input
        type={type}
        value={value}
        required={required}
        placeholder={placeholder ?? ""}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded-lg border-2 border-ink/15 bg-card px-3 py-2 text-sm outline-none focus:border-ember"
      />
    </label>
  );
}

/* ---------- Utilisateurs & rôles ---------- */

const ROLE_LABELS: Record<string, string> = {
  admin: "Administrateur",
  manager: "Gestionnaire de stock",
  support: "Service client",
  customer: "Client",
};
const ROLE_ORDER = ["admin", "manager", "support", "customer"] as const;

type ProfileRow = { id: string; full_name: string | null; phone: string | null; email: string | null; created_at: string };
type RoleRow = { id: string; user_id: string; role: string };

function UsersPanel() {
  const qc = useQueryClient();
  const { isAdmin, user } = useAuth();
  const [q, setQ] = useState("");

  const profiles = useQuery({
    queryKey: ["admin", "profiles"],
    queryFn: async () => {
      const { data, error } = await profilesTable().select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as ProfileRow[];
    },
  });
  const rolesQ = useQuery({
    queryKey: ["admin", "user-roles"],
    queryFn: async () => {
      const { data, error } = await rolesTable().select("*");
      if (error) throw error;
      return (data ?? []) as RoleRow[];
    },
  });

  if (!isAdmin) {
    return <Empty text="La gestion des comptes et des rôles est réservée aux administrateurs." />;
  }
  if (profiles.error) {
    return <Empty text={frMessage(profiles.error)} />;
  }

  const roles = rolesQ.data ?? [];
  const list = (profiles.data ?? []).filter((p) => {
    const hay = `${p.full_name ?? ""} ${p.email ?? ""} ${p.phone ?? ""}`.toLowerCase();
    return hay.includes(q.toLowerCase());
  });

  const toggle = async (userId: string, role: string, has: boolean) => {
    if (userId === user?.id && role === "admin" && has) {
      toast.error("Action impossible", { description: "Vous ne pouvez pas retirer votre propre rôle administrateur." });
      return;
    }
    const { error } = has
      ? await rolesTable().delete().eq("user_id", userId).eq("role", role)
      : await rolesTable().insert({ user_id: userId, role });
    if (error) {
      toast.error("Mise à jour impossible", { description: frMessage(error) });
      return;
    }
    toast.success(has ? `Rôle ${ROLE_LABELS[role]} retiré` : `Rôle ${ROLE_LABELS[role]} accordé`);
    qc.invalidateQueries({ queryKey: ["admin", "user-roles"] });
  };

  const staffCount = new Set(roles.filter((r) => r.role !== "customer").map((r) => r.user_id)).size;

  return (
    <div className="space-y-6">
      <div className="grid gap-px overflow-hidden rounded-xl bg-ink/10 sm:grid-cols-3">
        <Kpi label="Comptes" value={String((profiles.data ?? []).length)} hint="clients & équipe" />
        <Kpi label="Membres d'équipe" value={String(staffCount)} hint="accès back-office" />
        <Kpi
          label="Administrateurs"
          value={String(roles.filter((r) => r.role === "admin").length)}
          hint="droits complets"
        />
      </div>

      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Rechercher un nom, un e-mail, un téléphone…"
        aria-label="Rechercher un utilisateur"
        className="w-full rounded-lg border-2 border-ink/15 bg-card px-4 py-2.5 text-sm outline-none focus:border-ember"
      />

      <ul className="space-y-2">
        {list.map((p) => {
          const mine = roles.filter((r) => r.user_id === p.id).map((r) => r.role);
          return (
            <li key={p.id} className="rounded-xl border-2 border-ink/10 bg-card p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold">{p.full_name || "Sans nom"}</p>
                  <p className="font-mono text-xs text-muted-foreground">
                    {p.email || "—"} {p.phone ? `· ${p.phone}` : ""}
                  </p>
                </div>
                <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                  inscrit le {dateFr(p.created_at)}
                </p>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {ROLE_ORDER.map((role) => {
                  const has = mine.includes(role);
                  return (
                    <button
                      key={role}
                      type="button"
                      onClick={() => toggle(p.id, role, has)}
                      className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                        has
                          ? "border-ink bg-ink text-ink-foreground"
                          : "border-ink/15 text-muted-foreground hover:border-ink/40"
                      }`}
                    >
                      {ROLE_LABELS[role]}
                    </button>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ul>
      {list.length === 0 && <Empty text="Aucun compte trouvé." />}
    </div>
  );
}

/* ---------- Facturation & produits interdits ---------- */

function BillingPanel() {
  const qc = useQueryClient();
  const { isAdmin } = useAuth();
  const { data: company } = useQuery({ queryKey: ["company-settings"], queryFn: fetchCompanySettings });
  const { data: terms = [] } = useQuery({ queryKey: ["restricted-terms"], queryFn: fetchRestrictedTerms });
  const [draft, setDraft] = useState<CompanySettings | null>(null);
  const [term, setTerm] = useState({ term: "", reason: "", level: "interdit" as RestrictedTerm["level"] });

  const c = draft ?? company;
  if (!c) return <Empty text="Chargement des réglages…" />;

  const patch = (v: Partial<CompanySettings>) => setDraft({ ...c, ...v });

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const { id, ...values } = c;
    const { error } = id
      ? await companyTable().update(values).eq("id", id)
      : await companyTable().insert(values);
    if (error) {
      toast.error("Enregistrement impossible", { description: frMessage(error) });
      return;
    }
    toast.success("Informations de facturation enregistrées");
    setDraft(null);
    qc.invalidateQueries({ queryKey: ["company-settings"] });
  };

  const addTerm = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await restrictedTable().insert({ ...term, is_active: true });
    if (error) {
      toast.error("Ajout impossible", { description: frMessage(error) });
      return;
    }
    toast.success("Terme ajouté à la liste");
    setTerm({ term: "", reason: "", level: "interdit" });
    qc.invalidateQueries({ queryKey: ["restricted-terms"] });
  };

  const removeTerm = async (id: string) => {
    const { error } = await restrictedTable().delete().eq("id", id);
    if (error) {
      toast.error("Suppression impossible", { description: frMessage(error) });
      return;
    }
    qc.invalidateQueries({ queryKey: ["restricted-terms"] });
  };

  const sample = vatBreakdown(10000, c);

  return (
    <div className="grid gap-8 lg:grid-cols-[380px_1fr]">
      <form onSubmit={save} className="h-fit space-y-3 rounded-xl border-2 border-ink bg-card p-5">
        <h2 className="font-mono text-[11px] uppercase tracking-[0.25em] text-ember">Informations légales</h2>
        <Text label="Raison sociale" value={c.legal_name} onChange={(v) => patch({ legal_name: v })} required />
        <Text label="NINEA" value={c.ninea} onChange={(v) => patch({ ninea: v })} placeholder="0000000 2A2" />
        <Text label="Registre de commerce (RC)" value={c.rccm} onChange={(v) => patch({ rccm: v })} />
        <Text label="Adresse" value={c.address} onChange={(v) => patch({ address: v })} />
        <Text label="Téléphone" value={c.phone} onChange={(v) => patch({ phone: v })} />
        <Text label="E-mail" value={c.email} onChange={(v) => patch({ email: v })} />
        <Text label="Site web" value={c.website} onChange={(v) => patch({ website: v })} />
        <Text label="Préfixe de facture" value={c.invoice_prefix} onChange={(v) => patch({ invoice_prefix: v })} />
        <Text
          label="Taux de TVA (%)"
          type="number"
          value={String(c.vat_rate)}
          onChange={(v) => patch({ vat_rate: Number(v) })}
        />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={c.vat_enabled} onChange={(e) => patch({ vat_enabled: e.target.checked })} />
          Appliquer la TVA sur les factures
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={c.prices_include_vat}
            onChange={(e) => patch({ prices_include_vat: e.target.checked })}
          />
          Les prix affichés sont TTC
        </label>
        <label className="block">
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Mention de bas de facture</span>
          <textarea
            value={c.footer_note}
            onChange={(e) => patch({ footer_note: e.target.value })}
            rows={2}
            className="mt-1 w-full rounded-lg border-2 border-ink/15 bg-card px-3 py-2 text-sm"
          />
        </label>

        <div className="rounded-lg bg-secondary p-3 text-xs">
          <p className="font-mono uppercase tracking-[0.2em] text-muted-foreground">Aperçu sur 10 000 FCFA</p>
          <p className="mt-1">
            HT {fcfa(sample.ht)} · TVA {fcfa(sample.vat)} · TTC {fcfa(sample.ttc)}
          </p>
        </div>

        <button
          type="submit"
          disabled={!isAdmin}
          className="w-full rounded-full bg-ink py-2.5 font-semibold text-ink-foreground disabled:bg-ink/25"
        >
          {isAdmin ? "Enregistrer" : "Réservé aux administrateurs"}
        </button>
      </form>

      <div className="space-y-6">
        <div className="rounded-xl border-2 border-ink/10 bg-card p-5">
          <h2 className="font-mono text-[11px] uppercase tracking-[0.25em] text-ember">
            Catégories interdites / réglementées
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Un produit dont le nom ou la description contient un terme <strong>interdit</strong> ne peut pas être créé.
            Les termes <strong>réglementés</strong> déclenchent un avertissement.
          </p>

          <form onSubmit={addTerm} className="mt-4 flex flex-wrap items-end gap-2">
            <div className="min-w-40 flex-1">
              <Text label="Terme" value={term.term} onChange={(v) => setTerm({ ...term, term: v })} required />
            </div>
            <div className="min-w-48 flex-[2]">
              <Text label="Motif" value={term.reason} onChange={(v) => setTerm({ ...term, reason: v })} />
            </div>
            <label className="block">
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Niveau</span>
              <select
                value={term.level}
                onChange={(e) => setTerm({ ...term, level: e.target.value as RestrictedTerm["level"] })}
                className="mt-1 rounded-lg border-2 border-ink/15 bg-card px-3 py-2 text-sm"
              >
                <option value="interdit">Interdit</option>
                <option value="reglemente">Réglementé</option>
              </select>
            </label>
            <button type="submit" className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-ink-foreground">
              Ajouter
            </button>
          </form>

          <ul className="mt-5 divide-y divide-ink/10">
            {terms.map((t) => (
              <li key={t.id} className="flex items-center gap-3 py-2.5 text-sm">
                <span
                  className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest ${
                    t.level === "interdit" ? "bg-destructive/10 text-destructive" : "bg-ember/10 text-ember"
                  }`}
                >
                  {t.level === "interdit" ? "interdit" : "réglementé"}
                </span>
                <span className="font-semibold">{t.term}</span>
                <span className="min-w-0 flex-1 truncate text-muted-foreground">{t.reason}</span>
                <button
                  type="button"
                  onClick={() => removeTerm(t.id)}
                  className="text-muted-foreground hover:text-destructive"
                >
                  Suppr.
                </button>
              </li>
            ))}
          </ul>
          {terms.length === 0 && <Empty text="Aucun terme enregistré." />}
        </div>
      </div>
    </div>
  );
}
