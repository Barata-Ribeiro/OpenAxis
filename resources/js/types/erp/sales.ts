export type Fee = { fee_type: 'fixed' | 'percentage'; fee_rate: number };
export type DeliveryFee = Fee & { is_active: boolean };
export type PaymentMethod = Fee & { id: number; name: string };

export type CatalogItem = {
    type: 'product' | 'service';
    id: number;
    name: string;
    code: string;
    image_url: string | null;
    stock_milliunits: number | null;
    unit: string | null;
    quantity_decimals: number;
    sale_price_cents: number;
    cost_price_cents: number;
};

export type SaleLine = CatalogItem & { quantity: string };

export type Sale = {
    id: number;
    reference: string;
    items: SaleLine[];
    notes: string;
    delivery: boolean;
    address: string;
    deliveryAmount: string | null;
    discount: string;
    paymentId: number | null;
};
