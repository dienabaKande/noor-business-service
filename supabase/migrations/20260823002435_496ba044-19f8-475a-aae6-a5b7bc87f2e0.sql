-- ENUMS
CREATE TYPE public.app_role AS ENUM ('admin','manager','support','customer');
CREATE TYPE public.order_status AS ENUM ('pending','preparing','shipped','delivering','delivered','cancelled','returned');
CREATE TYPE public.payment_status AS ENUM ('pending','paid','failed','refunded');
CREATE TYPE public.payment_method AS ENUM ('wave','orange_money','free_money','card','cod');

-- PROFILES
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  full_name TEXT,
  phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own profile" ON public.profiles FOR ALL TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- ROLES
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE OR REPLACE FUNCTION public.is_staff(_user_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role IN ('admin','manager','support'))
$$;

CREATE POLICY "read own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "admin manage roles" ON public.user_roles FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- PROFILE TRIGGER
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, phone)
  VALUES (NEW.id, NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'phone')
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'customer') ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

-- CATEGORIES (arborescence + attributs flexibles)
CREATE TABLE public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  icon TEXT NOT NULL DEFAULT 'package',
  image_url TEXT,
  accent TEXT NOT NULL DEFAULT 'sun',
  sort_order INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  attribute_schema JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.categories TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.categories TO authenticated;
GRANT ALL ON public.categories TO service_role;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read categories" ON public.categories FOR SELECT USING (is_active OR public.is_staff(auth.uid()));
CREATE POLICY "staff manage categories" ON public.categories FOR ALL TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
CREATE TRIGGER trg_categories_updated BEFORE UPDATE ON public.categories FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- PRODUCTS
CREATE TABLE public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  price INT NOT NULL DEFAULT 0,
  compare_price INT,
  stock INT NOT NULL DEFAULT 0,
  images TEXT[] NOT NULL DEFAULT '{}',
  attributes JSONB NOT NULL DEFAULT '{}'::jsonb,
  brand TEXT,
  delivery_estimate TEXT NOT NULL DEFAULT '24-48h à Dakar',
  is_active BOOLEAN NOT NULL DEFAULT true,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  rating NUMERIC(2,1) NOT NULL DEFAULT 4.5,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.products TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read products" ON public.products FOR SELECT USING (is_active OR public.is_staff(auth.uid()));
CREATE POLICY "staff manage products" ON public.products FOR ALL TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
CREATE TRIGGER trg_products_updated BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE INDEX idx_products_category ON public.products(category_id);

-- ZONES DE LIVRAISON
CREATE TABLE public.delivery_zones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  region TEXT NOT NULL,
  fee INT NOT NULL DEFAULT 0,
  delay_label TEXT NOT NULL DEFAULT '24-48h',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.delivery_zones TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.delivery_zones TO authenticated;
GRANT ALL ON public.delivery_zones TO service_role;
ALTER TABLE public.delivery_zones ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read zones" ON public.delivery_zones FOR SELECT USING (is_active OR public.is_staff(auth.uid()));
CREATE POLICY "staff manage zones" ON public.delivery_zones FOR ALL TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

-- COMMANDES
CREATE SEQUENCE public.order_seq START 1001;
CREATE TABLE public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT NOT NULL UNIQUE DEFAULT ('PMD-' || nextval('public.order_seq')),
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  address TEXT NOT NULL,
  zone_id UUID REFERENCES public.delivery_zones(id) ON DELETE SET NULL,
  zone_label TEXT,
  note TEXT,
  method public.payment_method NOT NULL DEFAULT 'cod',
  pay_status public.payment_status NOT NULL DEFAULT 'pending',
  status public.order_status NOT NULL DEFAULT 'pending',
  subtotal INT NOT NULL DEFAULT 0,
  delivery_fee INT NOT NULL DEFAULT 0,
  total INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT USAGE ON SEQUENCE public.order_seq TO authenticated, service_role;
GRANT SELECT, INSERT, UPDATE ON public.orders TO authenticated;
GRANT ALL ON public.orders TO service_role;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own orders read" ON public.orders FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_staff(auth.uid()));
CREATE POLICY "own orders create" ON public.orders FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "staff update orders" ON public.orders FOR UPDATE TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
CREATE TRIGGER trg_orders_updated BEFORE UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  image_url TEXT,
  unit_price INT NOT NULL,
  quantity INT NOT NULL DEFAULT 1
);
GRANT SELECT, INSERT ON public.order_items TO authenticated;
GRANT ALL ON public.order_items TO service_role;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read own order items" ON public.order_items FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.is_staff(auth.uid()))));
CREATE POLICY "insert own order items" ON public.order_items FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.user_id = auth.uid()));

-- DONNEES DE DEMONSTRATION
INSERT INTO public.delivery_zones (name, region, fee, delay_label) VALUES
  ('Dakar Plateau', 'Dakar', 1000, '24h'),
  ('Banlieue (Pikine, Guédiawaye, Rufisque)', 'Dakar', 1500, '24-48h'),
  ('Thiès', 'Thiès', 2500, '48-72h'),
  ('Saint-Louis', 'Saint-Louis', 3500, '3-5 jours'),
  ('Ziguinchor', 'Ziguinchor', 4500, '5-7 jours'),
  ('Touba / Diourbel', 'Diourbel', 3000, '3-5 jours');

INSERT INTO public.categories (name, slug, description, icon, accent, sort_order, attribute_schema) VALUES
  ('Mode', 'mode', 'Vêtements, chaussures et accessoires', 'shirt', 'sun', 1,
    '[{"key":"taille","label":"Taille","type":"select","options":["S","M","L","XL","XXL"]},{"key":"couleur","label":"Couleur","type":"text"},{"key":"matiere","label":"Matière","type":"text"}]'::jsonb),
  ('High-Tech', 'high-tech', 'Téléphones, ordinateurs et accessoires', 'smartphone', 'ember', 2,
    '[{"key":"marque","label":"Marque","type":"text"},{"key":"stockage","label":"Stockage","type":"select","options":["64 Go","128 Go","256 Go","512 Go"]},{"key":"garantie","label":"Garantie","type":"text"}]'::jsonb),
  ('Maison', 'maison', 'Décoration, cuisine et électroménager', 'sofa', 'sand', 3,
    '[{"key":"dimensions","label":"Dimensions","type":"text"},{"key":"materiau","label":"Matériau","type":"text"}]'::jsonb),
  ('Beauté', 'beaute', 'Soins, parfums et cosmétiques', 'sparkles', 'ember', 4,
    '[{"key":"contenance","label":"Contenance","type":"text"},{"key":"type_peau","label":"Type de peau","type":"select","options":["Sèche","Grasse","Mixte","Normale"]}]'::jsonb),
  ('Alimentaire', 'alimentaire', 'Produits locaux et épicerie', 'apple', 'sun', 5,
    '[{"key":"poids","label":"Poids","type":"text"},{"key":"origine","label":"Origine","type":"text"}]'::jsonb);

INSERT INTO public.categories (parent_id, name, slug, icon, sort_order)
SELECT id, 'Boubous & Tenues', 'boubous-tenues', 'shirt', 1 FROM public.categories WHERE slug='mode';
INSERT INTO public.categories (parent_id, name, slug, icon, sort_order)
SELECT id, 'Chaussures', 'chaussures', 'footprints', 2 FROM public.categories WHERE slug='mode';
INSERT INTO public.categories (parent_id, name, slug, icon, sort_order)
SELECT id, 'Smartphones', 'smartphones', 'smartphone', 1 FROM public.categories WHERE slug='high-tech';
INSERT INTO public.categories (parent_id, name, slug, icon, sort_order)
SELECT id, 'Audio', 'audio', 'headphones', 2 FROM public.categories WHERE slug='high-tech';

INSERT INTO public.products (category_id, name, slug, description, price, compare_price, stock, brand, is_featured, attributes, delivery_estimate)
SELECT c.id, v.name, v.slug, v.description, v.price, v.compare_price, v.stock, v.brand, v.is_featured, v.attributes::jsonb, v.delivery
FROM (VALUES
  ('mode','Boubou brodé Bazin Riche','boubou-bazin-riche','Bazin riche getzner, broderie main réalisée à Dakar.',45000,60000,12,'Atelier Médina',true,'{"taille":"L","couleur":"Bleu nuit","matiere":"Bazin"}','24-48h à Dakar'),
  ('mode','Ensemble Wax moderne','ensemble-wax-moderne','Coupe contemporaine en wax authentique.',28000,NULL,20,'Sénégal Style',true,'{"taille":"M","couleur":"Ocre"}','24-48h à Dakar'),
  ('high-tech','Smartphone Android 128 Go','smartphone-android-128','Écran 6.6", batterie 5000 mAh, double SIM.',89000,105000,8,'Tecno',true,'{"marque":"Tecno","stockage":"128 Go","garantie":"12 mois"}','24h à Dakar'),
  ('high-tech','Écouteurs sans fil','ecouteurs-sans-fil','Bluetooth 5.3, autonomie 30h avec boîtier.',12500,18000,35,'Oraimo',false,'{"marque":"Oraimo","garantie":"6 mois"}','24h à Dakar'),
  ('maison','Théière traditionnelle Ataya','theiere-ataya','Set complet pour le thé sénégalais.',9500,NULL,40,'Artisanat local',true,'{"materiau":"Inox"}','24-48h à Dakar'),
  ('maison','Tapis tissé Casamance','tapis-casamance','Tissage main, motifs traditionnels.',35000,42000,6,'Casamance Craft',false,'{"dimensions":"200x140 cm","materiau":"Coton"}','3-5 jours'),
  ('beaute','Beurre de karité pur','beurre-karite-pur','100% naturel, non raffiné.',4500,NULL,80,'Karité Sénégal',true,'{"contenance":"250 g","type_peau":"Sèche"}','24h à Dakar'),
  ('beaute','Huile de baobab','huile-baobab','Huile pressée à froid, riche en oméga.',7500,9000,25,'Baobab Bio',false,'{"contenance":"100 ml"}','24-48h à Dakar'),
  ('alimentaire','Café Touba 500g','cafe-touba-500','Torréfaction artisanale, épices djar.',3500,NULL,120,'Touba Café',true,'{"poids":"500 g","origine":"Sénégal"}','24h à Dakar'),
  ('alimentaire','Riz local Sénégalais 5kg','riz-local-5kg','Riz de la vallée du fleuve Sénégal.',6000,7000,60,'Vallée SN',false,'{"poids":"5 kg","origine":"Saint-Louis"}','24-48h à Dakar')
) AS v(cat,name,slug,description,price,compare_price,stock,brand,is_featured,attributes,delivery)
JOIN public.categories c ON c.slug = v.cat;