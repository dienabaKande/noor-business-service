-- Fonction place_order() : creation atomique d'une commande avec :
--   1. Verrouillage + verification du stock de chaque produit (anti-survente,
--      meme en cas d'achats simultanes).
--   2. Calcul du prix cote serveur (le total n'est plus calcule par le
--      navigateur puis envoye tel quel : un client malveillant ne peut donc
--      plus modifier le montant a payer via les outils developpeur).
--   3. Insertion de la commande et de ses lignes en une seule transaction.
--   4. Decrementation du stock.
-- Fonctionne pour un client connecte (p_user_id fourni) ou invite (NULL).

CREATE OR REPLACE FUNCTION public.place_order(
  p_customer_name text,
  p_phone text,
  p_address text,
  p_zone_id uuid,
  p_note text,
  p_method public.payment_method,
  p_items jsonb, -- [{"product_id": "...", "quantity": 2}, ...]
  p_user_id uuid DEFAULT NULL
)
RETURNS TABLE(id uuid, order_number text, total int)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_id uuid := gen_random_uuid();
  new_number text := 'PMD-' || upper(to_hex((extract(epoch from now()) * 1000)::bigint));
  it record;
  prod public.products%ROWTYPE;
  zone public.delivery_zones%ROWTYPE;
  v_subtotal int := 0;
  v_fee int := 0;
  v_total int := 0;
BEGIN
  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Le panier est vide';
  END IF;

  SELECT * INTO zone FROM public.delivery_zones dz WHERE dz.id = p_zone_id AND dz.is_active;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Zone de livraison invalide';
  END IF;
  v_fee := zone.fee;

  -- Verrouillage des produits concernes, tries par id pour eviter les
  -- interblocages si deux commandes contiennent les memes produits.
  FOR it IN
    SELECT (elem->>'product_id')::uuid AS product_id,
           GREATEST((elem->>'quantity')::int, 1) AS quantity
    FROM jsonb_array_elements(p_items) AS elem
    ORDER BY (elem->>'product_id')::uuid
  LOOP
    SELECT * INTO prod FROM public.products p WHERE p.id = it.product_id FOR UPDATE;

    IF NOT FOUND OR NOT prod.is_active THEN
      RAISE EXCEPTION 'Produit indisponible';
    END IF;
    IF prod.stock < it.quantity THEN
      RAISE EXCEPTION 'Stock insuffisant pour "%": % disponible(s), % demandé(s)',
        prod.name, prod.stock, it.quantity;
    END IF;

    v_subtotal := v_subtotal + (prod.price * it.quantity);
  END LOOP;

  v_total := v_subtotal + v_fee;

  INSERT INTO public.orders (
    id, order_number, user_id, customer_name, phone, address,
    zone_id, zone_label, note, method, pay_status, status,
    subtotal, delivery_fee, total
  ) VALUES (
    new_id, new_number, p_user_id, left(p_customer_name, 120), left(p_phone, 40), left(p_address, 300),
    p_zone_id, zone.name || ' (' || zone.region || ')', nullif(left(coalesce(p_note, ''), 500), ''),
    p_method, 'pending', 'pending',
    v_subtotal, v_fee, v_total
  );

  INSERT INTO public.order_items (order_id, product_id, product_name, image_url, unit_price, quantity)
  SELECT new_id, p.id, p.name, p.images[1], p.price, GREATEST((elem->>'quantity')::int, 1)
  FROM jsonb_array_elements(p_items) AS elem
  JOIN public.products p ON p.id = (elem->>'product_id')::uuid;

  -- Decrementation atomique du stock.
  UPDATE public.products p
  SET stock = p.stock - cart_item.quantity
  FROM (
    SELECT (elem->>'product_id')::uuid AS product_id,
           GREATEST((elem->>'quantity')::int, 1) AS quantity
    FROM jsonb_array_elements(p_items) AS elem
  ) cart_item
  WHERE p.id = cart_item.product_id;

  RETURN QUERY SELECT new_id, new_number, v_total;
END;
$$;

REVOKE ALL ON FUNCTION public.place_order(text, text, text, uuid, text, public.payment_method, jsonb, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.place_order(text, text, text, uuid, text, public.payment_method, jsonb, uuid) TO anon, authenticated;

-- Les insertions directes dans orders/order_items depuis le navigateur ne
-- sont plus necessaires : tout passe desormais par place_order(), qui
-- verifie stock et prix. On retire donc les policies d'insertion ouvertes
-- aux invites/clients (le staff garde ses propres droits de gestion).
DROP POLICY IF EXISTS "guest or own orders create" ON public.orders;
DROP POLICY IF EXISTS "guest or own order items insert" ON public.order_items;
REVOKE INSERT ON public.orders FROM anon;
REVOKE INSERT ON public.order_items FROM anon;
