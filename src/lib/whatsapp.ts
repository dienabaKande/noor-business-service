// src/lib/whatsapp.ts
// Numero WhatsApp du client, format international SANS le "+" ni espaces (Senegal = 221...).
export const WHATSAPP_NUMBER = "221777381484"; // <-- A REMPLACER par le vrai numero

type Line = { name: string; quantity: number; price: number };

export function buildWhatsAppUrl(opts: {
  orderNumber: string;
  customerName: string;
  phone: string;
  address: string;
  zoneName?: string;
  note?: string;
  lines: Line[];
  subtotal: number;     // total des articles
  deliveryFee: number;  // frais de livraison de la zone choisie
  total: number;        // total final (articles + livraison)
}) {
  const fmt = (n: number) => new Intl.NumberFormat("fr-FR").format(n) + " FCFA";
  const items = opts.lines
    .map((l) => `• ${l.quantity} x ${l.name} (${fmt(l.price)} l'unité) = ${fmt(l.price * l.quantity)}`)
    .join("\n");
  const text = [
    `Bonjour NOOR BUSINESS SERVICE, je souhaite confirmer ma commande ${opts.orderNumber}.`,
    "",
    "*Détail de la commande :*",
    items,
    "",
    `Sous-total articles : ${fmt(opts.subtotal)}`,
    `Livraison${opts.zoneName ? " (" + opts.zoneName + ")" : ""} : ${opts.deliveryFee > 0 ? fmt(opts.deliveryFee) : "Gratuite"}`,
    `*TOTAL À PAYER : ${fmt(opts.total)}*`,
    "",
    `Nom : ${opts.customerName}`,
    `Téléphone : ${opts.phone}`,
    `Adresse : ${opts.address}`,
    opts.note ? `Note : ${opts.note}` : "",
  ].filter((l) => l !== "").join("\n");
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}