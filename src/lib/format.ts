export const fcfa = (value: number) =>
  new Intl.NumberFormat("fr-SN", { maximumFractionDigits: 0 }).format(value || 0) + " FCFA";

export const dateFr = (value: string) =>
  new Date(value).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

export const ORDER_STATUS: Record<string, string> = {
  pending: "En attente",
  preparing: "En préparation",
  shipped: "Expédiée",
  delivering: "En livraison",
  delivered: "Livrée",
  cancelled: "Annulée",
  returned: "Retournée",
};

export const PAY_STATUS: Record<string, string> = {
  pending: "En attente",
  paid: "Payée",
  failed: "Échouée",
  refunded: "Remboursée",
};

export const PAYMENT_METHODS = [
  { value: "wave", label: "Wave", hint: "Paiement marchand / QR" },
  { value: "orange_money", label: "Orange Money", hint: "API marchand OM" },
  { value: "free_money", label: "Free Money", hint: "Mobile money Free" },
  { value: "card", label: "Carte bancaire", hint: "Visa / Mastercard" },
  { value: "cod", label: "Paiement à la livraison", hint: "Cash à la réception" },
] as const;

export const paymentLabel = (value: string) =>
  PAYMENT_METHODS.find((m) => m.value === value)?.label ?? value;

export const frDate = dateFr;
export const orderStatusLabel = (value: string) => ORDER_STATUS[value] ?? value;
export const payStatusLabel = (value: string) => PAY_STATUS[value] ?? value;
