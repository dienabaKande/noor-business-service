import { fcfa, dateFr, orderStatusLabel, payStatusLabel, paymentLabel } from "@/lib/format";
import type { OrderRow, OrderItemRow } from "@/lib/catalog";
import { DEFAULT_COMPANY, vatBreakdown, type CompanySettings } from "@/lib/settings";

function escapeHtml(value: string) {
  return String(value ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );
}

export function invoiceNumber(order: OrderRow, company: CompanySettings) {
  return `${company.invoice_prefix || "FAC"}-${order.order_number.replace(/^(PMD|NBS)-/, "")}`;
}

export function invoiceHtml(
  order: OrderRow,
  items: OrderItemRow[],
  company: CompanySettings = DEFAULT_COMPANY,
  opts?: { autoPrint?: boolean },
) {
  const { ht, vat, ttc, rate } = vatBreakdown(order.total, company);
  const goods = vatBreakdown(order.subtotal, company);
  const delivery = vatBreakdown(order.delivery_fee, company);

  const rows = items
    .map(
      (i) => `<tr>
        <td>${escapeHtml(i.product_name)}</td>
        <td class="c">${i.quantity}</td>
        <td class="r">${fcfa(i.unit_price)}</td>
        <td class="r">${fcfa(i.unit_price * i.quantity)}</td>
      </tr>`,
    )
    .join("");

  const legal = [
    company.ninea ? `NINEA : ${escapeHtml(company.ninea)}` : "",
    company.rccm ? `RC : ${escapeHtml(company.rccm)}` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  const vatRows = company.vat_enabled
    ? `<div><span>Total HT</span><span>${fcfa(ht)}</span></div>
       <div><span>TVA ${rate}%</span><span>${fcfa(vat)}</span></div>`
    : `<div class="note"><span>TVA non applicable</span><span>art. 361 CGI</span></div>`;

  return `<!doctype html>
<html lang="fr"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Facture ${escapeHtml(invoiceNumber(order, company))} — ${escapeHtml(company.legal_name)}</title>
<style>
  *{box-sizing:border-box}
  body{font-family:"Work Sans",system-ui,sans-serif;color:#1e2b21;background:#f6f4ee;margin:0;padding:32px}
  .sheet{max-width:760px;margin:0 auto;background:#fff;border:1px solid #e3e0d6;padding:44px}
  header{display:flex;justify-content:space-between;gap:24px;flex-wrap:wrap;align-items:flex-start}
  h1{font-family:Georgia,serif;font-size:38px;margin:0;letter-spacing:-.02em}
  .muted{color:#6b7268;font-size:11px;text-transform:uppercase;letter-spacing:.2em}
  .small{font-size:12px;line-height:1.7;color:#3d453b}
  table{width:100%;border-collapse:collapse;margin-top:28px;font-size:14px}
  th{text-align:left;font-size:10px;text-transform:uppercase;letter-spacing:.15em;color:#6b7268;border-bottom:1px solid #e3e0d6;padding:8px 0}
  td{padding:10px 0;border-bottom:1px solid #f0eee7}
  .c{text-align:center}.r{text-align:right}
  .totals{margin-top:20px;margin-left:auto;max-width:320px;font-size:14px}
  .totals div{display:flex;justify-content:space-between;padding:5px 0}
  .totals .note{color:#6b7268;font-size:12px}
  .grand{font-size:22px;font-weight:700;border-top:1px solid #1e2b21;margin-top:8px;padding-top:10px}
  .grid{display:flex;gap:44px;flex-wrap:wrap;margin-top:32px;font-size:13px;line-height:1.7}
  footer{margin-top:36px;border-top:1px solid #e3e0d6;padding-top:14px;font-size:11px;color:#6b7268;line-height:1.7}
  .badge{display:inline-block;border:1px solid #b4633a;color:#b4633a;border-radius:99px;padding:3px 12px;font-size:11px;letter-spacing:.12em;text-transform:uppercase}
  @media print{body{background:#fff;padding:0}.sheet{border:0;max-width:none}}
</style></head>
<body><div class="sheet">
  <header>
    <div>
      <p class="muted">${escapeHtml(company.legal_name)}</p>
      <h1>Facture</h1>
      <p class="muted" style="margin-top:6px">${escapeHtml(invoiceNumber(order, company))} · ${escapeHtml(dateFr(order.created_at))}</p>
    </div>
    <div class="small" style="text-align:right">
      <strong>${escapeHtml(company.legal_name)}</strong><br/>
      ${escapeHtml(company.address)}<br/>
      ${escapeHtml(company.phone)}${company.email ? " · " + escapeHtml(company.email) : ""}<br/>
      ${legal}
    </div>
  </header>

  <div class="grid">
    <div>
      <p class="muted">Facturé à</p>
      ${escapeHtml(order.customer_name)}<br/>${escapeHtml(order.phone)}<br/>${escapeHtml(order.address)}
    </div>
    <div>
      <p class="muted">Commande</p>
      ${escapeHtml(order.order_number)}<br/>${escapeHtml(orderStatusLabel(order.status))}<br/>
      <span class="badge">${escapeHtml(payStatusLabel(order.pay_status))}</span>
    </div>
    <div>
      <p class="muted">Règlement</p>
      ${escapeHtml(paymentLabel(order.method))}<br/>${escapeHtml(order.zone_label ?? "Livraison")}
    </div>
  </div>

  <table>
    <thead><tr><th>Désignation</th><th class="c">Qté</th><th class="r">P.U. ${company.vat_enabled && company.prices_include_vat ? "TTC" : "HT"}</th><th class="r">Montant</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>

  <div class="totals">
    <div><span>Produits</span><span>${fcfa(company.vat_enabled ? goods.ttc : order.subtotal)}</span></div>
    <div><span>Livraison — ${escapeHtml(order.zone_label ?? "")}</span><span>${fcfa(company.vat_enabled ? delivery.ttc : order.delivery_fee)}</span></div>
    ${vatRows}
    <div class="grand"><span>Total ${company.vat_enabled ? "TTC" : "à payer"}</span><span>${fcfa(ttc)}</span></div>
  </div>

  <footer>
    ${escapeHtml(company.footer_note)}<br/>
    ${legal ? legal + "<br/>" : ""}
    ${company.website ? escapeHtml(company.website) + " · " : ""}Facture émise électroniquement, valable sans signature.
  </footer>
</div>
${opts?.autoPrint ? "<script>window.addEventListener('load',function(){setTimeout(function(){window.print()},350)})<\/script>" : ""}
</body></html>`;
}

export function downloadInvoiceHtml(order: OrderRow, items: OrderItemRow[], company: CompanySettings) {
  const blob = new Blob([invoiceHtml(order, items, company)], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `facture-${invoiceNumber(order, company)}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Ouvre la boîte d'impression du navigateur : « Enregistrer au format PDF ». */
export function exportInvoicePdf(order: OrderRow, items: OrderItemRow[], company: CompanySettings) {
  const html = invoiceHtml(order, items, company, { autoPrint: true });
  const w = window.open("", "_blank", "width=860,height=940");
  if (w) {
    w.document.write(html);
    w.document.close();
    w.focus();
    return true;
  }
  // Popup bloqué (fréquent sur Chrome Android) → iframe invisible
  const frame = document.createElement("iframe");
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
  document.body.appendChild(frame);
  const doc = frame.contentWindow?.document;
  if (!doc) return false;
  doc.open();
  doc.write(html);
  doc.close();
  setTimeout(() => frame.remove(), 60000);
  return true;
}
