// Edge Function: initiate-payment (Creative Canvas Hub / PMD)
// Même logique que sur le projet Ndiongue, adaptée aux noms de colonnes ici :
// orders.total (au lieu de total_fcfa), orders.pay_status ('paid'/'failed').

import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { order_id } = await req.json();
    if (!order_id) {
      return new Response(JSON.stringify({ error: "order_id manquant" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select("id, order_number, total, customer_name, pay_status")
      .eq("id", order_id)
      .single();

    if (orderError || !order) {
      return new Response(JSON.stringify({ error: "Commande introuvable" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (order.pay_status === "paid") {
      return new Response(JSON.stringify({ error: "Cette commande est déjà payée" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: orderItems, error: itemsError } = await supabase
      .from("order_items")
      .select("product_name, quantity, unit_price")
      .eq("order_id", order_id);

    if (itemsError || !orderItems || orderItems.length === 0) {
      return new Response(JSON.stringify({ error: "Articles de commande introuvables" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const siteUrl = Deno.env.get("SITE_URL") ?? "http://localhost:8080";
    const masterKey = Deno.env.get("PAYDUNYA_MASTER_KEY")!;
    const privateKey = Deno.env.get("PAYDUNYA_PRIVATE_KEY")!;
    const publicKey = Deno.env.get("PAYDUNYA_PUBLIC_KEY")!;
    const token = Deno.env.get("PAYDUNYA_TOKEN")!;
    const mode = Deno.env.get("PAYDUNYA_MODE") ?? "test";

    const items: Record<string, unknown> = {};
    orderItems.forEach((item, index) => {
      items[`item_${index}`] = {
        name: item.product_name,
        quantity: item.quantity,
        unit_price: String(item.unit_price),
        total_price: String(item.unit_price * item.quantity),
        description: item.product_name,
      };
    });

    const paydunyaBody = {
      invoice: {
        total_amount: order.total,
        description: `Commande PMD ${order.order_number}`,
        items,
      },
      store: {
        name: "PMD Maraîcher",
      },
      actions: {
        cancel_url: `${siteUrl}/commander?annule=1`,
        return_url: `${siteUrl}/commande/${order.order_number}`,
        callback_url: `${Deno.env.get("SUPABASE_URL")}/functions/v1/paydunya-webhook`,
      },
      custom_data: {
        order_id: order_id,
      },
    };

    // Endpoint sandbox distinct de l'endpoint production (sinon erreur KYC
    // même en mode test — leçon apprise sur le projet Ndiongue).
    const paydunyaApiUrl =
      mode === "live"
        ? "https://app.paydunya.com/api/v1/checkout-invoice/create"
        : "https://app.paydunya.com/sandbox-api/v1/checkout-invoice/create";

    const paydunyaRes = await fetch(paydunyaApiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "PAYDUNYA-MASTER-KEY": masterKey,
        "PAYDUNYA-PRIVATE-KEY": privateKey,
        "PAYDUNYA-PUBLIC-KEY": publicKey,
        "PAYDUNYA-TOKEN": token,
      },
      body: JSON.stringify(paydunyaBody),
    });

    const paydunyaData = await paydunyaRes.json();

    if (paydunyaData.response_code !== "00" || !paydunyaData.token) {
      console.error("Erreur PayDunya:", paydunyaData);
      return new Response(
        JSON.stringify({ error: "Impossible de créer la facture PayDunya", details: paydunyaData }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    await supabase.from("orders").update({ paydunya_token: paydunyaData.token }).eq("id", order_id);

    // PayDunya renvoie l'URL complète et correcte dans response_text : plus
    // fiable que de la reconstruire nous-mêmes.
    const checkoutUrl = paydunyaData.response_text?.startsWith("http")
      ? paydunyaData.response_text
      : mode === "live"
        ? `https://paydunya.com/checkout/invoice/${paydunyaData.token}`
        : `https://app.paydunya.com/sandbox-checkout/invoice/${paydunyaData.token}`;

    return new Response(JSON.stringify({ checkout_url: checkoutUrl }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error(err);
    return new Response(JSON.stringify({ error: "Erreur serveur", details: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
