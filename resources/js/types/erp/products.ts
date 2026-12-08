import type { Option } from '@/types/erp/forms';

type ProductValues = {
    name: string;
    description: string;
    storage_location_id: number | null;
    cost_price_cents: number;
    sale_price_cents: number;
    minimum_stock_milliunits: number;
    is_active: boolean;
    category_ids: number[];
};

export type ProductImage = { id: number; url: string | null };
export type ProductFormData = {
    product: ProductValues | null;
    units: Option[];
    locations: Option[];
    categories: Option[];
    images: ProductImage[];
};

/** Complete Product Details */
type Product = {
    id: number;
    unit_of_measure_id: number;
    storage_location_id: number;
    sku: string;
    name: string;
    slug: string;
    description: string;
    cost_price_cents: number;
    sale_price_cents: number;
    minimum_stock_milliunits: number;
    is_active: boolean;
    created_at: string;
    updated_at: string;
    deleted_at: string | null;
    categories: Category[];
    unit_of_measure: UnitOfMeasure;
    storage_location: StorageLocation;
};

type Category = {
    id: number;
    name: string;
    pivot: Pivot;
};

type Pivot = {
    product_id: number;
    category_id: number;
};

type UnitOfMeasure = {
    id: number;
    code: string;
    name: string;
    quantity_decimals: number;
    created_at: string;
    updated_at: string;
    deleted_at: string | null;
};

type StorageLocation = {
    id: number;
    code: string;
    name: string;
    is_active: boolean;
    created_at: string;
    updated_at: string;
    deleted_at: string | null;
};

export type { Category, Pivot, Product, StorageLocation, UnitOfMeasure };
