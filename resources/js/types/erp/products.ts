import type { Option } from '@/types/erp/forms';

type ProductValues = Pick<
    Product,
    'name' | 'description' | 'cost_price_cents' | 'sale_price_cents' | 'minimum_stock_milliunits' | 'is_active'
> & {
    storage_location_id: number | null;
    category_ids: number[];
};

export type ProductImage = { id: number; url: string | null };
export type ProductFormData = {
    product: ProductValues | null;
    units: Option[];
    locations: Option[];
    categories?: Option[];
    images: ProductImage[];
};

/** Complete Product Details */
export type Product = {
    sku: string;
    name: string;
    slug: string;
    description: string;
    cost_price_cents: number;
    sale_price_cents: number;
    minimum_stock_milliunits: number;
    is_active: boolean;
    created_at: string | null;
    updated_at: string | null;
    deleted_at: string | null;
    categories: { id: number; name: string }[];
    unit_of_measure: NamedCode;
    storage_location: NamedCode | null;
    current_stock_milliunits: number;
    stock_by_location: (NamedCode & { id: number; quantity_milliunits: number })[];
};

type NamedCode = {
    code: string;
    name: string;
};
