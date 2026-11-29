import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useCart } from "@/lib/cart";
import { useAuth } from "@/lib/auth";
import { fcfa } from "@/lib/format";
import { fetchZones } from "@/lib/catalog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { frMessage } from "@/lib/errors";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

export const Route = createFileRoute("/commander")({
  head: () => ({
    meta: [
      { title: "Commander — NOOR BUSINESS SERVICE" },
      { name: "description", content: "Finalisez votre commande NOOR BUSINESS SERVICE : adresse, zone de livraison, puis confirmation et paiement par WhatsApp." },
      { property: "og:title", content: "Commander — NOOR BUSINESS SERVICE" },
      { property: "og:description", content: "Livraison Dakar et régions, confirmation de la commande par WhatsApp." },
    ],
  }),
  component: CheckoutPage,
});

function CheckoutPage() {
  const { lines, subtotal, clear } = useCart();
  const { user } = useAuth();
  const { data: zones = [] } = useQuery({ queryKey: ["zones"], queryFn: fetchZones });

  const [zoneId, setZoneId] = useState("");
  const [form, setForm] = useState({ name: "", phone: "", address: "", note: "" });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!zoneId && zones.length) setZoneId(zones[0]!.id);
  }, [zones, zoneId]);

  const zone = zones.find((z) => z.id === zoneId);
  const fee = zone?.fee ?? 0;
  const total = subtotal + fee;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lines.length) return;
    if (!zone) {
      toast.error("Choisissez une zone de livraison");
      return;
    }
    setBusy(true);
    try {
      // La commande est enregistrée côté serveur par place_order() :
      // vérification du stock (anti-survente) et recalcul du prix réel.
      // Le paiement se règle ensuite avec la boutique sur WhatsApp.
      const { data, error } = await supabase.rpc("place_order", {
        p_customer_name: form.name.trim(),
        p_phone: form.phone.trim(),
        p_address: form.address.trim(),
        p_zone_id: zone.id,
        p_note: form.note.trim() || null,
        p_method: "cod",
        p_items: lines.map((l) => ({ product_id: l.id, quantity: l.quantity })),
        p_user_id: user?.id ?? null,
      });
      if (error) throw error;
      const order = Array.isArray(data) ? data[0] : data;
      if (!order) throw new Error("Commande introuvable après création");
      const orderNumber = order.order_number as string;

      // On garde une copie des lignes avant de vider le panier.
      const waLines = lines.map((l) => ({ name: l.name, quantity: l.quantity, price: l.price }));
      const waSubtotal = subtotal;
      const waTotal = Number(order.total ?? order.total_fcfa ?? total);

      sessionStorage.setItem(`track_phone_${orderNumber}`, form.phone.trim());
      clear();

      // Redirection vers WhatsApp avec le détail complet + frais de livraison.
      window.location.href = buildWhatsAppUrl({
        orderNumber,
        customerName: form.name.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
        zoneName: zone.name,
        note: form.note.trim() || undefined,
        lines: waLines,
        subtotal: waSubtotal,
        deliveryFee: fee,
        total: waTotal,
      });
    } catch (err) {
      console.error("Erreur commande:", err);
      toast.error("Votre commande n'a pas pu être enregistrée", {
        description: frMessage(err),
      });
      setBusy(false);
    }
  };

  if (!lines.length) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="display text-4xl font-extrabold tracking-tighter">Panier vide</h1>
        <Link to="/" className="mt-4 inline-block font-semibold text-ember">Retour au catalogue</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="display border-b-2 border-ink pb-3 text-[clamp(2.2rem,6vw,4rem)] font-extrabold leading-none tracking-tighter">
        Commander
      </h1>

      <form onSubmit={submit} className="mt-8 grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-8">
          <fieldset>
            <legend className="font-mono text-[11px] uppercase tracking-[0.25em] text-ember">Coordonnées</legend>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Field label="Nom complet" value={form.name} onChange={(v) => setForm({ ...form, name: v })} required />
              <Field label="Téléphone" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} required placeholder="+221 77 161 39 07" />
              <div className="sm:col-span-2">
                <Field label="Adresse de livraison" value={form.address} onChange={(v) => setForm({ ...form, address: v })} required />
              </div>
              <div className="sm:col-span-2">
                <Field label="Note (facultatif)" value={form.note} onChange={(v) => setForm({ ...form, note: v })} />
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend className="font-mono text-[11px] uppercase tracking-[0.25em] text-ember">Zone de livraison</legend>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {zones.map((z) => (
                <label
                  key={z.id}
                  className={`flex cursor-pointer items-center justify-between rounded-xl border-2 p-3 text-sm ${
                    zoneId === z.id ? "border-ink bg-secondary" : "border-ink/10"
                  }`}
                >
                  <span>
                    <input type="radio" name="zone" className="sr-only" checked={zoneId === z.id} onChange={() => setZoneId(z.id)} />
                    <span className="font-semibold">{z.name}</span>
                    <span className="block text-xs text-muted-foreground">{z.delay_label}</span>
                  </span>
                  <span className="font-mono text-xs font-bold">{fcfa(z.fee)}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="font-mono text-[11px] uppercase tracking-[0.25em] text-ember">Paiement</legend>
            <div className="mt-3 rounded-xl border-2 border-ink/10 bg-secondary p-4 text-sm">
              <p className="font-semibold">Confirmation et paiement par WhatsApp</p>
              <p className="mt-1 text-muted-foreground">
                Après validation, vous serez redirigé vers WhatsApp avec le détail de votre commande
                et les frais de livraison. Nous confirmons avec vous et réglons le paiement
                (Wave, Orange Money ou à la livraison).
              </p>
            </div>
          </fieldset>
        </div>

        <aside className="h-fit rounded-2xl border-2 border-ink bg-card p-6">
          <h2 className="font-mono text-[11px] uppercase tracking-[0.25em] text-ember">Total</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {lines.map((l) => (
              <li key={l.id} className="flex justify-between gap-3">
                <span className="text-muted-foreground">{l.quantity} × {l.name}</span>
                <span>{fcfa(l.price * l.quantity)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 space-y-1 border-t-2 border-ink/10 pt-4 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Sous-total</span><span>{fcfa(subtotal)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Livraison</span><span>{fcfa(fee)}</span></div>
            <div className="flex justify-between pt-2 text-lg font-extrabold"><span>Total</span><span>{fcfa(total)}</span></div>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="mt-6 w-full rounded-full bg-ink py-3 font-semibold text-ink-foreground transition-colors hover:bg-ember hover:text-ember-foreground disabled:opacity-50"
          >
            {busy ? "Envoi…" : "Commander sur WhatsApp"}
          </button>
        </aside>
      </form>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  required,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">{label}</span>
      <input
        value={value}
        required={required}
        placeholder={placeholder ?? ""}
        onChange={(e) => {
          e.target.setCustomValidity("");
          onChange(e.target.value);
        }}
        onInvalid={(e) =>
          e.currentTarget.setCustomValidity(`Veuillez renseigner le champ « ${label} ».`)
        }
        className="mt-1 w-full rounded-lg border-2 border-ink/15 bg-card px-3 py-2 text-sm outline-none focus:border-ember"
      />
    </label>
  );
}