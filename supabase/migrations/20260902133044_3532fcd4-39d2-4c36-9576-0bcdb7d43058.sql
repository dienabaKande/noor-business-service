-- 1. Company settings (billing / invoice legal info)
CREATE TABLE public.company_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  singleton boolean NOT NULL DEFAULT true UNIQUE,
  legal_name text NOT NULL DEFAULT 'PMD def bamou',
  ninea text NOT NULL DEFAULT '',
  rccm text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT 'Dakar, Sénégal',
  phone text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  website text NOT NULL DEFAULT '',
  vat_rate numeric NOT NULL DEFAULT 18,
  vat_enabled boolean NOT NULL DEFAULT false,
  prices_include_vat boolean NOT NULL DEFAULT true,
  invoice_prefix text NOT NULL DEFAULT 'FAC',
  footer_note text NOT NULL DEFAULT 'Merci de votre confiance.',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.company_settings TO anon;
GRANT SELECT, INSERT, UPDATE ON public.company_settings TO authenticated;
GRANT ALL ON public.company_settings TO service_role;
ALTER TABLE public.company_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read company settings" ON public.company_settings FOR SELECT USING (true);
CREATE POLICY "admin insert company settings" ON public.company_settings FOR INSERT TO authenticated WITH CHECK (has_role(auth.uid(), 'admin'));
CREATE POLICY "admin update company settings" ON public.company_settings FOR UPDATE TO authenticated USING (has_role(auth.uid(), 'admin')) WITH CHECK (has_role(auth.uid(), 'admin'));
CREATE TRIGGER company_settings_updated_at BEFORE UPDATE ON public.company_settings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
INSERT INTO public.company_settings (singleton) VALUES (true);

-- 2. Restricted / prohibited terms
CREATE TABLE public.restricted_terms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  term text NOT NULL,
  reason text NOT NULL DEFAULT '',
  level text NOT NULL DEFAULT 'interdit' CHECK (level IN ('interdit','reglemente')),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.restricted_terms TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.restricted_terms TO authenticated;
GRANT ALL ON public.restricted_terms TO service_role;
ALTER TABLE public.restricted_terms ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read restricted terms" ON public.restricted_terms FOR SELECT USING (true);
CREATE POLICY "staff manage restricted terms" ON public.restricted_terms FOR ALL TO authenticated
  USING (is_staff(auth.uid())) WITH CHECK (is_staff(auth.uid()));
CREATE TRIGGER restricted_terms_updated_at BEFORE UPDATE ON public.restricted_terms
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.restricted_terms (term, reason, level) VALUES
  ('arme', 'Vente d''armes interdite', 'interdit'),
  ('munition', 'Vente de munitions interdite', 'interdit'),
  ('drogue', 'Substances illicites interdites', 'interdit'),
  ('cannabis', 'Substances illicites interdites', 'interdit'),
  ('ivoire', 'Espèces protégées — commerce interdit', 'interdit'),
  ('contrefacon', 'Contrefaçon interdite', 'interdit'),
  ('medicament', 'Produits pharmaceutiques : autorisation requise', 'reglemente'),
  ('alcool', 'Boissons alcoolisées : licence requise', 'reglemente'),
  ('tabac', 'Tabac : licence requise', 'reglemente'),
  ('pesticide', 'Produits phytosanitaires : agrément requis', 'reglemente');

-- 3. Server-side guard on product creation/update
CREATE OR REPLACE FUNCTION public.enforce_restricted_terms()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  hit text;
BEGIN
  SELECT rt.term INTO hit
  FROM public.restricted_terms rt
  WHERE rt.is_active AND rt.level = 'interdit'
    AND (
      unaccent_lower(NEW.name) LIKE '%' || unaccent_lower(rt.term) || '%'
      OR unaccent_lower(COALESCE(NEW.description, '')) LIKE '%' || unaccent_lower(rt.term) || '%'
    )
  LIMIT 1;

  IF hit IS NOT NULL THEN
    RAISE EXCEPTION 'Produit interdit : le terme « % » figure dans la liste des catégories interdites.', hit;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.unaccent_lower(v text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT lower(translate(COALESCE(v,''), 'àâäáãåçéèêëíìîïñóòôöõúùûüýÿÀÂÄÁÃÅÇÉÈÊËÍÌÎÏÑÓÒÔÖÕÚÙÛÜÝ', 'aaaaaaceeeeiiiinooooouuuuyyAAAAAACEEEEIIIINOOOOOUUUUY'));
$$;

CREATE TRIGGER products_restricted_terms
  BEFORE INSERT OR UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.enforce_restricted_terms();

-- 4. Profiles: email + admin directory access
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email text;

UPDATE public.profiles p
SET email = u.email
FROM auth.users u
WHERE u.id = p.id AND p.email IS NULL;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, phone, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    NEW.email
  )
  ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email;

  IF NOT EXISTS (SELECT 1 FROM public.user_roles) THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin');
  ELSE
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'customer')
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

CREATE POLICY "admin read all profiles" ON public.profiles FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'admin'));