import { supabase } from "@/integrations/supabase/client";

export type CompanySettings = {
  id: string;
  legal_name: string;
  ninea: string;
  rccm: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  vat_rate: number;
  vat_enabled: boolean;
  prices_include_vat: boolean;
  invoice_prefix: string;
  footer_note: string;
};

export type RestrictedTerm = {
  id: string;
  term: string;
  reason: string;
  level: "interdit" | "reglemente";
  is_active: boolean;
};

const db = supabase as unknown as { from: (t: string) => any };

export const companyTable = () => db.from("company_settings");
export const restrictedTable = () => db.from("restricted_terms");
export const profilesTable = () => db.from("profiles");
export const rolesTable = () => db.from("user_roles");

export const DEFAULT_COMPANY: CompanySettings = {
  id: "",
  legal_name: "NOOR BUSINESS SERVICE",
  ninea: "",
  rccm: "",
  address: "Dakar, Sénégal",
  phone: "",
  email: "",
  website: "",
  vat_rate: 18,
  vat_enabled: false,
  prices_include_vat: true,
  invoice_prefix: "FAC",
  footer_note: "Merci de votre confiance.",
};

export async function fetchCompanySettings(): Promise<CompanySettings> {
  const { data, error } = await companyTable().select("*").limit(1).maybeSingle();
  if (error) throw error;
  return { ...DEFAULT_COMPANY, ...(data ?? {}) } as CompanySettings;
}

export async function fetchRestrictedTerms(): Promise<RestrictedTerm[]> {
  const { data, error } = await restrictedTable().select("*").order("level").order("term");
  if (error) throw error;
  return (data ?? []) as RestrictedTerm[];
}

const normalize = (v: string) =>
  v
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

/** Contrôle côté client : renvoie les termes interdits/réglementés détectés. */
export function checkRestricted(text: string, terms: RestrictedTerm[]) {
  const hay = normalize(text);
  const hits = terms.filter((t) => t.is_active && hay.includes(normalize(t.term)));
  return {
    blocked: hits.filter((t) => t.level === "interdit"),
    warned: hits.filter((t) => t.level === "reglemente"),
  };
}

/** Décompose un montant TTC/HT selon la configuration TVA de l'entreprise. */
export function vatBreakdown(total: number, c: CompanySettings) {
  if (!c.vat_enabled || !c.vat_rate) return { ht: total, vat: 0, ttc: total, rate: 0 };
  const rate = Number(c.vat_rate);
  if (c.prices_include_vat) {
    const ht = Math.round(total / (1 + rate / 100));
    return { ht, vat: total - ht, ttc: total, rate };
  }
  const vat = Math.round((total * rate) / 100);
  return { ht: total, vat, ttc: total + vat, rate };
}
