// Edge Function: paydunya-webhook (Creative Canvas Hub / PMD)
// Même logique que sur Ndiongue : parsing des clés "data[...]" à la PHP,
// vérification du hash, mise à jour de pay_status ('paid'/'failed').

import { createClient } from "jsr:@supabase/supabase-js@2";

Deno.serve(async (req) => {
  try {
    const contentType = req.headers.get("content-type") ?? "";
    let payload: Record<string, any>;

    if (contentType.includes("application/json")) {
      payload = await req.json();
    } else {
      const form = await req.formData();
      payload = {};
      for (const [rawKey, value] of form.entries()) {
        const path = rawKey.replace(/\]/g, "").split("[").filter(Boolean);
        let node = payload;
        for (let i = 0; i < path.length - 1; i++) {
          const key = path[i];
          if (typeof node[key] !== "object" || node[key] === null) node[key] = {};
          node = node[key];
        }
        node[path[path.length - 1]] = value;
      }
    }

    console.log("Webhook PayDunya reçu:", JSON.stringify(payload));

    const masterKey = Deno.env.get("PAYDUNYA_MASTER_KEY")!;
    const receivedHash = payload?.hash ?? payload?.data?.hash;

    // Le hash n'est JAMAIS optionnel : cette fonction est déployée avec
    // --no-verify-jwt (obligatoire pour que PayDunya puisse l'appeler), ce qui
    // veut dire que n'importe qui sur Internet peut l'appeler directement.
    // Sans cette vérification obligatoire, un client pourrait marquer sa
    // propre commande "payée" sans jamais payer.
    if (!receivedHash) {
      console.error("Hash manquant dans le webhook, requête rejetée");
      return new Response(JSON.stringify({ error: "Hash manquant" }), { status: 401 });
    }

    const encoder = new TextEncoder();
    const digest = await crypto.subtle.digest("SHA-512", encoder.encode(masterKey));
    const computedHash = Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    if (computedHash !== receivedHash) {
      console.error("Hash de vérification invalide, requête rejetée");
      return new Response(JSON.stringify({ error: "Hash invalide" }), { status: 401 });
    }

    const status = payload?.status ?? payload?.data?.status;
    const responseCode = payload?.data?.response_code ?? payload?.response_code;
    const orderId =
      payload?.custom_data?.order_id ??
      payload?.data?.custom_data?.order_id ??
      payload?.invoice?.custom_data?.order_id;
    const invoiceToken = payload?.invoice?.token ?? payload?.data?.invoice?.token ?? payload?.token;

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const isPaid = status === "completed" || status === "success" || status === "paid" || responseCode === "00";

    if (!orderId && !invoiceToken) {
      console.error("Impossible de retrouver la commande liée à ce webhook");
      return new Response(JSON.stringify({ error: "order_id ou token manquant" }), { status: 400 });
    }

    const query = supabase.from("orders").update({ pay_status: isPaid ? "paid" : "failed" });
    const { error } = orderId ? await query.eq("id", orderId) : await query.eq("paydunya_token", invoiceToken);

    if (error) {
      console.error("Erreur mise à jour commande:", error);
      return new Response(JSON.stringify({ error: "Erreur mise à jour" }), { status: 500 });
    }

    return new Response(JSON.stringify({ received: true }), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Erreur webhook PayDunya:", err);
    return new Response(JSON.stringify({ error: "Erreur serveur", details: String(err) }), { status: 500 });
  }
});