import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Check, Download, Printer, FileText, Truck, PackageCheck, ClipboardList, Sprout } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { orderItemsTable, type OrderRow, type OrderItemRow } from "@/lib/catalog";
import { fcfa, dateFr, orderStatusLabel, payStatusLabel, paymentLabel } from "@/lib/format";
import { downloadReceipt, printReceipt } from "@/lib/receipt";
import { downloadInvoiceHtml, exportInvoicePdf } from "@/lib/invoice";
import { fetchCompanySettings } from "@/lib/settings";
import { toast } from "sonner";

export const Route = createFileRoute("/commande/$number")({
  head: () => ({
    meta: [
      { title: "Suivi de commande — NOOR BUSINESS SERVICE" },
      { name: "description", content: "Suivez l'avancement de votre commande NOOR BUSINESS SERVICE et téléchargez votre reçu." },
      { property: "og:title", content: "Suivi de commande — NOOR BUSINESS SERVICE" },
      { property: "og:description", content: "Statut de préparation, livraison et reçu téléchargeable." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TrackingPage,
});

const STEPS = [
  { id: "pending", label: "Commande reçue", icon: ClipboardList, hint: "Nous avons bien enregistré votre panier" },
  { id: "preparing", label: "En préparation", icon: Sprout, hint: "Récolte et mise en cagette" },
  { id: "delivering", label: "En livraison", icon: Truck, hint: "Le livreur est en route" },
  { id: "delivered", label: "Livrée", icon: PackageCheck, hint: "Commande remise" },
];

const ORDER_FLOW = ["pending", "preparing", "shipped", "delivering", "delivered"];

function TrackingPage() {
  const { number } = Route.useParams();
  // Suivi sans compte : on demande le téléphone utilisé à la commande.
  // On le retient pour cette session (sessionStorage) pour éviter de le
  // redemander juste après avoir passé la commande.
  const storageKey = `track_phone_${number}`;
  const [phone, setPhone] = useState(() => sessionStorage.getItem(storageKey) ?? "");
  const [submittedPhone, setSubmittedPhone] = useState(() => sessionStorage.getItem(storageKey) ?? "");

  const { data: order, isLoading, isFetched } = useQuery({
    queryKey: ["track-order", number, submittedPhone],
    enabled: !!submittedPhone,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("track_order", {
        p_order_number: number,
        p_phone: submittedPhone,
      });
      if (error) throw error;
      const row = (data as OrderRow[] | null)?.[0] ?? null;
      if (row) sessionStorage.setItem(storageKey, submittedPhone);
      return row;
    },
  });

  const { data: company } = useQuery({ queryKey: ["company-settings"], queryFn: fetchCompanySettings });
  const { data: items = [] } = useQuery({
    queryKey: ["track-order-items", number, submittedPhone],
    enabled: !!order,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("track_order_items", {
        p_order_number: number,
        p_phone: submittedPhone,
      });
      if (error) throw error;
      return (data ?? []) as OrderItemRow[];
    },
  });

  if (!submittedPhone || (isFetched && !order)) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="display text-4xl tracking-tight">Suivi de commande</h1>
        <p className="mt-3 text-muted-foreground">
          Entrez le numéro de téléphone utilisé pour la commande {number} afin d'en voir le suivi.
        </p>
        <form
          className="mt-6 flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!phone.trim()) return;
            setSubmittedPhone(phone.trim());
          }}
        >
          <input
            type="tel"
            required
            placeholder="+221 77 161 39 07"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="rounded-xl border-2 border-ink/15 px-4 py-2.5 text-sm"
          />
          <button type="submit" className="rounded-full bg-ink px-6 py-2.5 font-semibold text-ink-foreground">
            Voir ma commande
          </button>
        </form>
        {isFetched && !order && submittedPhone && (
          <p className="mt-4 text-sm text-destructive">
            Aucune commande {number} ne correspond à ce numéro. Vérifiez le numéro saisi.
          </p>
        )}
      </div>
    );
  }

  if (isLoading) return <div className="py-24 text-center text-muted-foreground">Chargement…</div>;
  if (!order) return null;

  const cancelled = order.status === "cancelled" || order.status === "returned";
  const flowIndex = ORDER_FLOW.indexOf(order.status);

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted-foreground">
        Suivi de commande
      </p>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4 border-b border-ink/15 pb-5">
        <div>
          <h1 className="display text-[clamp(2.2rem,6vw,3.6rem)] leading-none tracking-tight">Commande confirmée</h1>
          <p className="mt-2 font-mono text-sm">{order.order_number} · {dateFr(order.created_at)}</p>
        </div>
        <p className="display text-3xl">{fcfa(order.total)}</p>
      </div>

      {/* Actions reçu & facture */}
      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          disabled={!company}
          onClick={() => company && exportInvoicePdf(order, items, company)}
          className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-ink-foreground transition-colors hover:bg-ember hover:text-ember-foreground disabled:opacity-50"
        >
          <FileText className="size-4" strokeWidth={1.75} /> Facture PDF
        </button>
        <button
          type="button"
          disabled={!company}
          onClick={() => company && downloadInvoiceHtml(order, items, company)}
          className="inline-flex items-center gap-2 rounded-full border border-ink px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-secondary disabled:opacity-50"
        >
          <Download className="size-4" strokeWidth={1.75} /> Facture (HTML)
        </button>
        <button
          type="button"
          onClick={() => downloadReceipt(order, items)}
          className="inline-flex items-center gap-2 rounded-full border border-ink/25 px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-secondary"
        >
          <Download className="size-4" strokeWidth={1.75} /> Reçu simple
        </button>
        <button
          type="button"
          onClick={() => {
            if (!printReceipt(order, items)) toast.error("Autorisez les fenêtres pop-up pour imprimer le reçu");
          }}
          className="inline-flex items-center gap-2 rounded-full border border-ink/25 px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-secondary"
        >
          <Printer className="size-4" strokeWidth={1.75} /> Imprimer
        </button>
      </div>

      {/* Timeline */}
      <section className="mt-10">
        <h2 className="font-mono text-[11px] uppercase tracking-[0.25em] text-ember">Suivi</h2>
        {cancelled ? (
          <p className="mt-4 rounded-xl border border-destructive/40 bg-destructive/5 p-5 text-sm">
            Cette commande est <strong>{orderStatusLabel(order.status).toLowerCase()}</strong>. Contactez-nous pour toute question.
          </p>
        ) : (
          <ol className="mt-5 grid gap-px overflow-hidden rounded-xl border border-ink/10 bg-ink/10 sm:grid-cols-4">
            {STEPS.map((s) => {
              const idx = ORDER_FLOW.indexOf(s.id);
              const done = flowIndex >= idx;
              const active = flowIndex === idx || (s.id === "delivering" && order.status === "shipped");
              const Icon = done ? Check : s.icon;
              return (
                <li key={s.id} className={`bg-card p-5 ${done ? "" : "opacity-55"}`}>
                  <span
                    className={`inline-flex size-9 items-center justify-center rounded-full ${
                      done ? "bg-ink text-ink-foreground" : "border border-ink/20"
                    }`}
                  >
                    <Icon className="size-4" strokeWidth={1.75} />
                  </span>
                  <p className={`mt-3 text-sm ${active ? "font-semibold" : "font-medium"}`}>{s.label}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{s.hint}</p>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {/* Détail */}
      <section className="mt-10 grid gap-8 lg:grid-cols-[1fr_300px]">
        <div>
          <h2 className="font-mono text-[11px] uppercase tracking-[0.25em] text-ember">Articles</h2>
          <ul className="mt-4 divide-y divide-ink/10 border-y border-ink/10">
            {items.map((i) => (
              <li key={i.id} className="flex items-center gap-4 py-3">
                {i.image_url ? (
                  <img src={i.image_url} alt={i.product_name} className="size-14 rounded-lg object-cover" loading="lazy" />
                ) : null}
                <span className="flex-1 text-sm">{i.product_name}</span>
                <span className="text-sm text-muted-foreground">× {i.quantity}</span>
                <span className="text-sm font-semibold">{fcfa(i.unit_price * i.quantity)}</span>
              </li>
            ))}
          </ul>
        </div>
        <aside className="h-fit rounded-xl border border-ink/10 bg-card p-6 text-sm">
          <h2 className="font-mono text-[11px] uppercase tracking-[0.25em] text-ember">Récapitulatif</h2>
          <div className="mt-4 space-y-1">
            <Row label="Sous-total" value={fcfa(order.subtotal)} />
            <Row label="Livraison" value={fcfa(order.delivery_fee)} />
            <div className="flex justify-between border-t border-ink/15 pt-3 text-base font-semibold">
              <span>Total</span><span>{fcfa(order.total)}</span>
            </div>
          </div>
          <div className="mt-5 space-y-1 border-t border-ink/10 pt-4 text-xs text-muted-foreground">
            <p><strong className="text-foreground">Paiement :</strong> {paymentLabel(order.method)} — {payStatusLabel(order.pay_status)}</p>
            <p><strong className="text-foreground">Statut :</strong> {orderStatusLabel(order.status)}</p>
            <p><strong className="text-foreground">Livraison :</strong> {order.address} · {order.zone_label}</p>
            <p><strong className="text-foreground">Contact :</strong> {order.customer_name} · {order.phone}</p>
          </div>
        </aside>
      </section>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span>{value}</span>
    </div>
  );
}

function Empty({ title, text, to, cta }: { title: string; text: string; to: string; cta: string }) {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="display text-4xl tracking-tight">{title}</h1>
      <p className="mt-3 text-muted-foreground">{text}</p>
      <Link to={to} className="mt-6 inline-block rounded-full bg-ink px-6 py-2.5 font-semibold text-ink-foreground">
        {cta}
      </Link>
    </div>
  );
}
