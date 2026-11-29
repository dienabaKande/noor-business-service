import { fcfa, dateFr, orderStatusLabel, payStatusLabel, paymentLabel } from "@/lib/format";
import type { OrderRow, OrderItemRow } from "@/lib/catalog";

export function receiptHtml(order: OrderRow, items: OrderItemRow[]) {
  const rows = items
    .map(
      (i) => `<tr>
        <td>${escapeHtml(i.product_name)}</td>
        <td style="text-align:center">${i.quantity}</td>
        <td style="text-align:right">${fcfa(i.unit_price)}</td>
        <td style="text-align:right">${fcfa(i.unit_price * i.quantity)}</td>
      </tr>`,
    )
    .join("");

  return `<!doctype html>
<html lang="fr"><head><meta charset="utf-8" />
<title>Reçu ${escapeHtml(order.order_number)} — NOOR BUSINESS SERVICE</title>
<style>
  *{box-sizing:border-box}
  body{font-family:"Work Sans",system-ui,sans-serif;color:#1e2b21;background:#f6f4ee;margin:0;padding:40px}
  .sheet{max-width:720px;margin:0 auto;background:#fff;border:1px solid #e3e0d6;padding:40px}
  h1{font-family:Georgia,serif;font-size:34px;margin:0;letter-spacing:-.02em}
  .muted{color:#6b7268;font-size:12px;text-transform:uppercase;letter-spacing:.2em}
  table{width:100%;border-collapse:collapse;margin-top:24px;font-size:14px}
  th{text-align:left;font-size:11px;text-transform:uppercase;letter-spacing:.15em;color:#6b7268;border-bottom:1px solid #e3e0d6;padding:8px 0}
  td{padding:10px 0;border-bottom:1px solid #f0eee7}
  .totals{margin-top:20px;font-size:14px}
  .totals div{display:flex;justify-content:space-between;padding:4px 0}
  .grand{font-size:20px;font-weight:700;border-top:1px solid #1e2b21;margin-top:8px;padding-top:10px}
  .grid{display:flex;gap:40px;flex-wrap:wrap;margin-top:28px;font-size:13px;line-height:1.7}
  @media print{body{background:#fff;padding:0}.sheet{border:0}}
</style></head>
<body><div class="sheet">
  <p class="muted">NOOR BUSINESS SERVICE</p>
  <h1>Reçu de commande</h1>
  <p class="muted" style="margin-top:8px">${escapeHtml(order.order_number)} · ${escapeHtml(dateFr(order.created_at))}</p>
  <table>
    <thead><tr><th>Produit</th><th style="text-align:center">Qté</th><th style="text-align:right">PU</th><th style="text-align:right">Total</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <div class="totals">
    <div><span>Sous-total</span><span>${fcfa(order.subtotal)}</span></div>
    <div><span>Livraison — ${escapeHtml(order.zone_label ?? "")}</span><span>${fcfa(order.delivery_fee)}</span></div>
    <div class="grand"><span>Total</span><span>${fcfa(order.total)}</span></div>
  </div>
  <div class="grid">
    <div>
      <p class="muted">Client</p>
      ${escapeHtml(order.customer_name)}<br/>${escapeHtml(order.phone)}<br/>${escapeHtml(order.address)}
    </div>
    <div>
      <p class="muted">Paiement</p>
      ${escapeHtml(paymentLabel(order.method))}<br/>${escapeHtml(payStatusLabel(order.pay_status))}
    </div>
    <div>
      <p class="muted">Commande</p>
      ${escapeHtml(orderStatusLabel(order.status))}
    </div>
  </div>
</div></body></html>`;
}

export function downloadReceipt(order: OrderRow, items: OrderItemRow[]) {
  const blob = new Blob([receiptHtml(order, items)], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `recu-${order.order_number}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function printReceipt(order: OrderRow, items: OrderItemRow[]) {
  const w = window.open("", "_blank", "width=820,height=900");
  if (!w) return false;
  w.document.write(receiptHtml(order, items));
  w.document.close();
  w.focus();
  setTimeout(() => w.print(), 400);
  return true;
}

function escapeHtml(value: string) {
  return String(value ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );
}
