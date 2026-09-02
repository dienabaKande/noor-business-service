import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useCart } from "@/lib/cart";
import { useAuth } from "@/lib/auth";
import { fcfa } from "@/lib/format";
import { fetchZones, ordersTable, orderItemsTable } from "@/lib/catalog";
import { toast } from "sonner";
import { frMessage } from "@/lib/errors";


const METHODS = [
  { id: "wave", label: "Wave", hint: "Paiement mobile instantané" },
  { id: "orange_money", label: "Orange Money", hint: "Validation par code USSD" },
  { id: "free_money", label: "Free Money", hint: "Paiement mobile Free" },
  { id: "card", label: "Carte bancaire", hint: "Visa / Mastercard" },
  { id: "cod", label: "À la livraison", hint: "Espèces à la réception" },
];

export const Route = createFileRoute("/commander")({
  head: () => ({
    meta: [
      { title: "Commander — PMD Sénégal" },
      { name: "description", content: "Finalisez votre commande PMD : adresse, zone de livraison et paiement Wave, Orange Money, Free Money ou cash." },
      { property: "og:title", content: "Commander — PMD" },
      { property: "og:description", content: "Livraison Dakar et régions, paiement mobile money ou à la livraison." },
    ],
  }),
  component: CheckoutPage,
});

function CheckoutPage() {
  const { lines, subtotal, clear } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: zones = [] } = useQuery({ queryKey: ["zones"], queryFn: fetchZones });

  const [zoneId, setZoneId] = useState("");
  const [method, setMethod] = useState("wave");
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
    if (!user) {
      toast.error("Connectez-vous pour finaliser la commande");
      navigate({ to: "/auth" });
      return;
    }
    if (!lines.length) return;
    if (!zone) {
      toast.error("Choisissez une zone de livraison");
      return;
    }
    setBusy(true);
    try {
      const orderNumber = `PMD-${Date.now().toString(36).toUpperCase()}`;
      const { data, error } = await ordersTable()
        .insert({
          order_number: orderNumber,
          user_id: user.id,
          customer_name: form.name.trim(),
          phone: form.phone.trim(),
          address: form.address.trim(),
          zone_id: zone.id,
          zone_label: `${zone.name} (${zone.region})`,
          note: form.note.trim() || null,
          method,
          pay_status: "pending",
          status: "pending",
          subtotal,
          delivery_fee: fee,
          total,
        })
        .select("id, order_number")
        .single();
      if (error) throw error;

      const { error: itemsError } = await orderItemsTable().insert(
        lines.map((l) => ({
          order_id: data.id,
          product_id: l.id,
          product_name: l.name,
          image_url: l.image,
          unit_price: l.price,
          quantity: l.quantity,
        })),
      );
      if (itemsError) throw itemsError;

      clear();
      toast.success("Commande enregistrée", { description: `Numéro ${data.order_number}` });
      navigate({ to: "/commande/$number", params: { number: data.order_number } });
    } catch (err) {
      toast.error("Votre commande n'a pas pu être enregistrée", {
        description: frMessage(err),
      });
    } finally {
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
              <Field label="Téléphone" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} required placeholder="+221 77 000 00 00" />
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
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {METHODS.map((m) => (
                <label
                  key={m.id}
                  className={`cursor-pointer rounded-xl border-2 p-3 text-sm ${method === m.id ? "border-ink bg-secondary" : "border-ink/10"}`}
                >
                  <input type="radio" name="method" className="sr-only" checked={method === m.id} onChange={() => setMethod(m.id)} />
                  <span className="font-semibold">{m.label}</span>
                  <span className="block text-xs text-muted-foreground">{m.hint}</span>
                </label>
              ))}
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
            {busy ? "Envoi…" : "Valider la commande"}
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
