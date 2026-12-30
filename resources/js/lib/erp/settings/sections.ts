import categories from '@/routes/erp/settings/categories';
import customers from '@/routes/erp/settings/customers';
import expenseCategories from '@/routes/erp/settings/expense-categories';
import locations from '@/routes/erp/settings/locations';
import paymentMethods from '@/routes/erp/settings/payment-methods';
import services from '@/routes/erp/settings/services';
import suppliers from '@/routes/erp/settings/suppliers';
import units from '@/routes/erp/settings/units';
import { Boxes, ContactRound, ReceiptText, Ruler, Tags, Toolbox, Truck, WalletCards } from 'lucide-react';

export const sections = {
    categories: {
        title: 'Product categories',
        singular: 'Product category',
        permission: 'category',
        routes: categories,
        icon: Tags,
    },
    customers: {
        title: 'Customers',
        singular: 'Customer',
        permission: 'customer',
        routes: customers,
        icon: ContactRound,
    },
    'expense-categories': {
        title: 'Expense categories',
        singular: 'Expense category',
        permission: 'expense-category',
        routes: expenseCategories,
        icon: ReceiptText,
    },
    locations: {
        title: 'Storage locations',
        singular: 'Storage location',
        permission: 'storage-location',
        routes: locations,
        icon: Boxes,
    },
    'payment-methods': {
        title: 'Payment methods',
        singular: 'Payment method',
        permission: 'payment-method',
        routes: paymentMethods,
        icon: WalletCards,
    },
    services: {
        title: 'Services',
        singular: 'Service',
        permission: 'service',
        routes: services,
        icon: Toolbox,
    },
    suppliers: {
        title: 'Suppliers',
        singular: 'Supplier',
        permission: 'supplier',
        routes: suppliers,
        icon: Truck,
    },
    units: {
        title: 'Units of measure',
        singular: 'Unit of measure',
        permission: 'unit-of-measure',
        routes: units,
        icon: Ruler,
    },
} as const;

export type SettingsSection = keyof typeof sections;
