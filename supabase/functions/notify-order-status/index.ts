// Edge Function: notify-order-status (via Orange SMS API - Sénégal)
// Appelée automatiquement par un Database Webhook Supabase à chaque
// INSERT/UPDATE sur orders. Utilise l'authentification OAuth2 d'Orange
// (jeton temporaire d'1h, plus sûr qu'une simple clé fixe).
//
// Variables d'environnement à définir :
//   ORANGE_CLIENT_ID, ORANGE_CLIENT_SECRET : depuis ton app sur developer.orange.com
//   ORANGE_SENDER_ADDRESS : ton "dev_phone_number" fourni par Orange à l'achat du forfait (format tel:+221XXXXXXXXX)
//   ORANGE_SENDER_NAME : nom affiché comme expéditeur (ex: "PMD"), si autorisé pour ton pays

Deno.serve(async (req) => {
  try {
    const payload = await req.json();
    const { type, record, old_record } = payload;

    if (!record?.phone) {
      return new Response(JSON.stringify({ skipped: "pas de téléphone" }), { status: 200 });
    }

    let message: string | null = null;

    if (type === "INSERT") {
      message = `PMD Maraîcher : commande ${record.order_number} bien reçue (${record.total} FCFA). Nous vous tenons informé(e) du suivi.`;
    } else if (type === "UPDATE") {
      const payStatusChanged = old_record?.pay_status !== record.pay_status;
      const statusChanged = old_record?.status !== record.status;

      if (payStatusChanged && record.pay_status === "paid") {
        message = `PMD Maraîcher : paiement reçu pour la commande ${record.order_number}. Merci !`;
      } else if (payStatusChanged && record.pay_status === "failed") {
        message = `PMD Maraîcher : le paiement de la commande ${record.order_number} a échoué. Réessayez ou contactez-nous.`;
      } else if (statusChanged && record.status === "preparing") {
        message = `PMD Maraîcher : votre commande ${record.order_number} est en préparation.`;
      } else if (statusChanged && record.status === "delivering") {
        message = `PMD Maraîcher : votre commande ${record.order_number} est en cours de livraison.`;
      } else if (statusChanged && record.status === "delivered") {
        message = `PMD Maraîcher : votre commande ${record.order_number} a été livrée. Merci de votre confiance !`;
      } else if (statusChanged && record.status === "cancelled") {
        message = `PMD Maraîcher : votre commande ${record.order_number} a été annulée. Contactez-nous pour plus d'infos.`;
      }
    }

    if (!message) {
      return new Response(JSON.stringify({ skipped: "aucun changement notifiable" }), { status: 200 });
    }

    const clientId = Deno.env.get("ORANGE_CLIENT_ID")!;
    const clientSecret = Deno.env.get("ORANGE_CLIENT_SECRET")!;
    const senderAddress = Deno.env.get("ORANGE_SENDER_ADDRESS")!; // ex: tel:+221771234567
    const senderName = Deno.env.get("ORANGE_SENDER_NAME") ?? "PMD";

    // 1) Obtenir un jeton OAuth2 (valable 1h, régénéré à chaque appel ici par
    // simplicité — pas de souci de perf pour un volume de notifications de
    // commande).
    const basicAuth = btoa(`${clientId}:${clientSecret}`);
    const tokenRes = await fetch("https://api.orange.com/oauth/v3/token", {
      method: "POST",
      headers: {
        Authorization: `Basic ${basicAuth}`,
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: "grant_type=client_credentials",
    });
    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      console.error("Erreur authentification Orange:", tokenData);
      return new Response(JSON.stringify({ error: "Erreur authentification Orange", details: tokenData }), {
        status: 502,
      });
    }

    // Normalisation du numéro au format international attendu par Orange.
    let phone = record.phone.replace(/\s+/g, "");
    if (!phone.startsWith("+")) {
      phone = phone.startsWith("221") ? `+${phone}` : `+221${phone.replace(/^0/, "")}`;
    }
    const recipientAddress = `tel:${phone}`;

    // 2) Envoyer le SMS.
    // Remarque : si ton app Orange utilise une version d'API différente,
    // vérifie l'URL exacte affichée dans "Getting started" sur ton
    // application developer.orange.com — le schéma ci-dessous correspond
    // au format standard Orange SMS (outboundSMSMessageRequest).
    const smsRes = await fetch(
      `https://api.orange.com/smsmessaging/v1/outbound/${encodeURIComponent(senderAddress)}/requests`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          outboundSMSMessageRequest: {
            address: recipientAddress,
            senderAddress: senderAddress,
            senderName: senderName,
            outboundSMSTextMessage: { message },
          },
        }),
      },
    );

    const smsData = await smsRes.json().catch(() => ({}));
    console.log("Réponse Orange SMS:", JSON.stringify(smsData));

    if (!smsRes.ok) {
      console.error("Échec envoi SMS Orange:", smsData);
      return new Response(JSON.stringify({ error: "Échec envoi SMS", details: smsData }), { status: 502 });
    }

    return new Response(JSON.stringify({ sent: true, message }), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Erreur notify-order-status:", err);
    return new Response(JSON.stringify({ error: "Erreur serveur", details: String(err) }), { status: 500 });
  }
});
