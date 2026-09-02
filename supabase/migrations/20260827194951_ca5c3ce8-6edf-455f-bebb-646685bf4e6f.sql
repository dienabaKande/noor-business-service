
UPDATE public.products SET is_active = false, is_featured = false;
UPDATE public.categories SET is_active = false;

WITH ins AS (
  INSERT INTO public.categories (name, slug, description, icon, accent, sort_order, is_active, attribute_schema) VALUES
  ('Légumes','legumes','Légumes frais récoltés chaque matin dans les Niayes','sprout','sun',1,true,
   '[{"key":"variete","label":"Variété","type":"select","options":["Tomate","Oignon","Piment","Aubergine","Chou","Salade","Gombo"]},{"key":"conditionnement","label":"Conditionnement","type":"select","options":["500 g","1 kg","3 kg","5 kg"]},{"key":"culture","label":"Culture","type":"select","options":["Conventionnelle","Sans pesticide","Bio"]},{"key":"origine","label":"Origine","type":"text"}]'::jsonb),
  ('Fruits','fruits','Fruits de saison, cueillis à maturité','apple','sun',2,true,
   '[{"key":"variete","label":"Variété","type":"select","options":["Mangue","Banane","Papaye","Pastèque","Orange","Citron"]},{"key":"calibre","label":"Calibre","type":"select","options":["Petit","Moyen","Gros"]},{"key":"conditionnement","label":"Conditionnement","type":"select","options":["La pièce","1 kg","3 kg","Cageot"]},{"key":"origine","label":"Origine","type":"text"}]'::jsonb),
  ('Herbes & épices','herbes-epices','Bouquets frais et épices du terroir','leaf','sun',3,true,
   '[{"key":"type","label":"Type","type":"select","options":["Menthe","Persil","Coriandre","Basilic","Bissap","Gingembre"]},{"key":"conditionnement","label":"Conditionnement","type":"select","options":["Bouquet","Lot de 3","100 g","250 g"]},{"key":"culture","label":"Culture","type":"select","options":["Conventionnelle","Sans pesticide","Bio"]}]'::jsonb),
  ('Tubercules','tubercules','Pommes de terre, patates douces, manioc','carrot','sun',4,true,
   '[{"key":"variete","label":"Variété","type":"select","options":["Pomme de terre","Patate douce","Manioc","Igname","Carotte"]},{"key":"conditionnement","label":"Conditionnement","type":"select","options":["1 kg","3 kg","5 kg","Sac 25 kg"]},{"key":"origine","label":"Origine","type":"text"}]'::jsonb),
  ('Paniers','paniers','Assortiments composés chaque semaine','basket','sun',5,true,
   '[{"key":"taille","label":"Taille","type":"select","options":["Solo","Duo","Famille"]},{"key":"poids","label":"Poids indicatif","type":"select","options":["3 kg","5 kg","8 kg"]},{"key":"frequence","label":"Fréquence","type":"select","options":["Ponctuel","Hebdomadaire"]}]'::jsonb)
  RETURNING id, slug
)
INSERT INTO public.products (category_id, name, slug, description, price, compare_price, stock, images, attributes, brand, delivery_estimate, is_active, is_featured, rating)
SELECT i.id, p.name, p.slug, p.description, p.price, p.compare_price, p.stock, p.images, p.attributes, 'PMD Maraîcher', 'Livraison le lendemain matin à Dakar', true, p.featured, 4.8
FROM (VALUES
  ('legumes','Tomates cerises du Lac Rose','tomates-cerises-lac-rose','Grappes de tomates cerises cueillies la veille, sucrées et fermes.',2500,3000,40,ARRAY['/__l5e/assets-v1/43ac0ecb-0924-4553-b3f2-3aff8e76f211/tomates.jpg'],'{"variete":"Tomate","conditionnement":"500 g","culture":"Sans pesticide","origine":"Lac Rose"}'::jsonb,true),
  ('legumes','Oignons blancs & ail','oignons-blancs-ail','Oignons blancs doux et têtes d''ail, séchés à l''ombre.',1500,NULL,60,ARRAY['/__l5e/assets-v1/ff3de728-80f3-4e18-b3a8-81e3c71d4739/oignons.jpg'],'{"variete":"Oignon","conditionnement":"1 kg","culture":"Conventionnelle","origine":"Potou"}'::jsonb,false),
  ('tubercules','Pommes de terre de Gandiol','pommes-de-terre-gandiol','Pommes de terre à chair fondante, terre encore fraîche.',1200,NULL,80,ARRAY['/__l5e/assets-v1/5fbcbb98-a60f-472a-9cbb-7fc189d82acf/pommes-de-terre.jpg'],'{"variete":"Pomme de terre","conditionnement":"1 kg","origine":"Gandiol"}'::jsonb,true),
  ('tubercules','Carottes fanes','carottes-fanes','Carottes croquantes vendues avec leurs fanes.',1400,1800,35,ARRAY['/__l5e/assets-v1/24968c56-a852-45a8-b447-2548bc07a13e/carottes.jpg'],'{"variete":"Carotte","conditionnement":"1 kg","origine":"Niayes"}'::jsonb,false),
  ('herbes-epices','Trio d''herbes aromatiques','trio-herbes-aromatiques','Menthe, persil et coriandre liés à la ficelle, coupés le matin.',1500,NULL,50,ARRAY['/__l5e/assets-v1/8724bd00-229c-4dae-afb1-c2c25bc30f55/herbes.jpg'],'{"type":"Menthe","conditionnement":"Lot de 3","culture":"Sans pesticide"}'::jsonb,true),
  ('fruits','Mangues Kent','mangues-kent','Mangues Kent à maturité, chair sans fibre.',3500,4000,25,ARRAY['/__l5e/assets-v1/0c58429b-65a6-4162-be0e-e2f72a4a79f8/mangues.jpg'],'{"variete":"Mangue","calibre":"Gros","conditionnement":"3 kg","origine":"Casamance"}'::jsonb,true),
  ('paniers','Panier découverte','panier-decouverte','Assortiment de saison composé par nos maraîchers : 5 kg de légumes et fruits.',8000,NULL,20,ARRAY['/__l5e/assets-v1/47e5879e-5de9-4202-97f5-7f02e3073655/panier.jpg'],'{"taille":"Duo","poids":"5 kg","frequence":"Ponctuel"}'::jsonb,true),
  ('paniers','Panier famille','panier-famille','Le grand assortiment hebdomadaire : 8 kg de produits maraîchers.',12500,14000,15,ARRAY['/__l5e/assets-v1/47e5879e-5de9-4202-97f5-7f02e3073655/panier.jpg'],'{"taille":"Famille","poids":"8 kg","frequence":"Hebdomadaire"}'::jsonb,false)
) AS p(cat,name,slug,description,price,compare_price,stock,images,attributes,featured)
JOIN ins i ON i.slug = p.cat;
