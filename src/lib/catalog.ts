import { supabase } from "@/integrations/supabase/client";

export type AttributeField = {
  key: string;
  label: string;
  type: "text" | "select" | "number";
  options?: string[];
};

export type Category = {
  id: string;
  parent_id: string | null;
  name: string;
  slug: string;
  description: string | null;
  icon: string;
  image_url: string | null;
  accent: string;
  sort_order: number;
  is_active: boolean;
  attribute_schema: AttributeField[];
};

export type Product = {
  id: string;
  category_id: string | null;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  compare_price: number | null;
  stock: number;
  images: string[];
  attributes: Record<string, string>;
  brand: string | null;
  delivery_estimate: string;
  is_active: boolean;
  is_featured: boolean;
  rating: number;
  created_at: string;
};

export type DeliveryZone = {
  id: string;
  name: string;
  region: string;
  fee: number;
  delay_label: string;
  is_active: boolean;
};

export type OrderRow = {
  id: string;
  order_number: string;
  user_id: string;
  customer_name: string;
  phone: string;
  address: string;
  zone_label: string | null;
  note: string | null;
  method: string;
  pay_status: string;
  status: string;
  subtotal: number;
  delivery_fee: number;
  total: number;
  created_at: string;
};

export type OrderItemRow = {
  id: string;
  order_id: string;
  product_name: string;
  image_url: string | null;
  unit_price: number;
  quantity: number;
};

const asAny = supabase as unknown as {
  from: (t: string) => any;
};

export async function fetchCategories(): Promise<Category[]> {
  const { data, error } = await asAny.from("categories").select("*").order("sort_order");
  if (error) throw error;
  return (data ?? []) as Category[];
}

export async function fetchProducts(options?: {
  categoryIds?: string[];
  featured?: boolean;
  search?: string;
  limit?: number;
  includeInactive?: boolean;
}): Promise<Product[]> {
  let query = asAny.from("products").select("*").order("created_at", { ascending: false });
  if (!options?.includeInactive) query = query.eq("is_active", true);
  if (options?.categoryIds?.length) query = query.in("category_id", options.categoryIds);
  if (options?.featured) query = query.eq("is_featured", true);
  if (options?.search) query = query.ilike("name", `%${options.search}%`);
  if (options?.limit) query = query.limit(options.limit);
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as Product[];
}

export async function fetchProductBySlug(slug: string): Promise<Product | null> {
  const { data, error } = await asAny.from("products").select("*").eq("slug", slug).maybeSingle();
  if (error) throw error;
  return (data ?? null) as Product | null;
}

export async function fetchZones(): Promise<DeliveryZone[]> {
  const { data, error } = await asAny.from("delivery_zones").select("*").order("fee");
  if (error) throw error;
  return (data ?? []) as DeliveryZone[];
}

export function descendantIds(categories: Category[], rootId: string): string[] {
  const ids = [rootId];
  let added = true;
  while (added) {
    added = false;
    for (const c of categories) {
      if (c.parent_id && ids.includes(c.parent_id) && !ids.includes(c.id)) {
        ids.push(c.id);
        added = true;
      }
    }
  }
  return ids;
}

export const productsTable = () => asAny.from("products");
export const categoriesTable = () => asAny.from("categories");
export const zonesTable = () => asAny.from("delivery_zones");
export const ordersTable = () => asAny.from("orders");
export const orderItemsTable = () => asAny.from("order_items");
