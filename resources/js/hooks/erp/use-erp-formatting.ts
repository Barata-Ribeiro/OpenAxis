import { usePage } from '@inertiajs/react';
import { intlFormat, parseISO } from 'date-fns';

type ErpDateOptions = {
    withTime?: boolean;
    style?: 'full' | 'long' | 'medium' | 'short';
};

export function useErpLocale() {
    return (usePage().props.auth.locale || 'en').replaceAll('_', '-');
}

export function useErpFormatting() {
    const locale = useErpLocale();
    const currency = locale === 'pt-BR' ? 'BRL' : 'USD';

    return {
        money: new Intl.NumberFormat(locale, { style: 'currency', currency }),
        moneyLabel:
            new Intl.NumberFormat(locale, { style: 'currency', currency })
                .formatToParts()
                .find((part) => part.type === 'currency')?.value ?? '',
        quantity: new Intl.NumberFormat(locale, { maximumFractionDigits: 3 }),
        date: (value: string, { withTime = false, style = 'medium' }: ErpDateOptions = {}) =>
            intlFormat(parseISO(value), { dateStyle: style, ...(withTime ? { timeStyle: 'short' } : {}) }, { locale }),
    };
}
