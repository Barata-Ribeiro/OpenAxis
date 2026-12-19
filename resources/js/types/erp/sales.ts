export type Fee = { fee_type: 'fixed' | 'percentage'; fee_rate: number };
export type DeliveryFee = Fee & { is_active: boolean };
