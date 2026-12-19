import type { CatalogItem, DeliveryFee, PaymentMethod, Sale, SaleLine } from '@/types/erp/sales';

export function newSale(id: number): Sale {
    return {
        id,
        reference: '',
        items: [],
        notes: '',
        delivery: false,
        address: '',
        deliveryAmount: null,
        discount: '',
        paymentId: null,
    };
}

export function itemKey(item: CatalogItem) {
    return `${item.type}-${item.id}`;
}

export function milliunits(line: SaleLine) {
    return Math.round(Number(line.quantity) * 1000);
}

export function lineValue(line: SaleLine, cents = line.sale_price_cents) {
    return Math.round((cents * milliunits(line)) / 1000);
}

export function saleTotals(sale: Sale, deliveryFee: DeliveryFee, method?: PaymentMethod) {
    const subtotal = sale.items.reduce((sum, item) => sum + lineValue(item), 0);
    const suggested =
        deliveryFee.fee_type === 'fixed' ? deliveryFee.fee_rate : Math.round((subtotal * deliveryFee.fee_rate) / 10000);
    const automatic = sale.deliveryAmount === null && deliveryFee.is_active;
    const delivery = sale.delivery ? (automatic ? suggested : Math.round(Number(sale.deliveryAmount) * 100)) : 0;
    const discount = Math.round(Number(sale.discount) * 100);
    const net = subtotal + delivery - discount;
    const cost = sale.items.reduce((sum, item) => sum + lineValue(item, item.cost_price_cents), delivery);
    let total = net;
    if (method && net > 0) {
        total =
            method.fee_type === 'fixed' ? net + method.fee_rate : Math.round((net * 10000) / (10000 - method.fee_rate));
    }
    return { subtotal, discount, delivery, automatic, total, cost, fee: total - net, profit: net - cost };
}
