import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/legal")({
  head: () => ({
    meta: [
      { title: "Mentions légales & CGV — NOOR BUSINESS SERVICE" },
      { name: "description", content: "Conditions générales de vente, livraison, retours et données personnelles de la marketplace NOOR BUSINESS SERVICE au Sénégal." },
      { property: "og:title", content: "Mentions légales & CGV — NOOR BUSINESS SERVICE" },
      { property: "og:description", content: "CGV, livraison, retours et confidentialité NOOR BUSINESS SERVICE." },
    ],
  }),
  component: LegalPage,
});

const SECTIONS = [
  {
    id: "editeur",
    title: "Éditeur",
    body: "NOOR BUSINESS SERVICE — marketplace généraliste basée à Dakar, Sénégal. Contact : +221 77 161 39 07. NINEA et RCCM en cours d'immatriculation.",
  },
  {
    id: "cgv",
    title: "Conditions générales de vente",
    body: "Les prix sont affichés en francs CFA (FCFA), toutes taxes comprises, TVA sénégalaise de 18 % incluse lorsqu'elle s'applique. La commande est ferme dès validation du paiement ou, en paiement à la livraison, dès confirmation téléphonique.",
  },
  {
    id: "paiement",
    title: "Paiement",
    body: "Moyens acceptés : Wave, Orange Money, Free Money, carte bancaire (Visa / Mastercard) et paiement en espèces à la livraison. Aucune donnée bancaire n'est stockée sur nos serveurs.",
  },
  {
    id: "livraison",
    title: "Livraison",
    body: "Dakar : 24 h. Thiès, Mbour, Saint-Louis : 48 h. Autres régions : 48 à 72 h. Les frais de livraison dépendent de la zone sélectionnée et sont affichés avant la validation de la commande.",
  },
  {
    id: "retours",
    title: "Retours & remboursements",
    body: "Vous disposez de 7 jours après réception pour signaler un produit non conforme ou défectueux. Le produit doit être retourné dans son état d'origine. Le remboursement s'effectue par le même moyen de paiement sous 7 jours ouvrés, ou par échange immédiat.",
  },
  {
    id: "donnees",
    title: "Données personnelles",
    body: "Les données collectées (nom, téléphone, adresse) servent uniquement au traitement des commandes et à la livraison. Conformément à la loi sénégalaise n° 2008-12, vous pouvez demander la consultation, la rectification ou la suppression de vos données à tout moment.",
  },
];

function LegalPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14">
      <h1 className="display border-b-2 border-ink pb-3 text-[clamp(2.2rem,6vw,4rem)] font-extrabold leading-none tracking-tighter">
        Mentions légales
      </h1>
      <div className="mt-10 space-y-10">
        {SECTIONS.map((s) => (
          <section key={s.id} id={s.id} className="scroll-mt-24">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.25em] text-ember">{s.title}</h2>
            <p className="mt-3 leading-relaxed text-muted-foreground">{s.body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
