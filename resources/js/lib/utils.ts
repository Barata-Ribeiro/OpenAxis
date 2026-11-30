import type { InertiaLinkProps } from '@inertiajs/react';
export { cn } from 'cn';

export function toUrl(url: NonNullable<InertiaLinkProps['href']>): string {
    return typeof url === 'string' ? url : url.url;
}

export function toReadableString(value: unknown): string {
    switch (typeof value) {
        case 'string':
            return value.replace(/\w\S*/g, (text) => text.charAt(0).toUpperCase() + text.substring(1).toLowerCase());
        case 'number':
        case 'boolean':
            return value.toString();
        case 'undefined':
            return 'undefined';
        case 'object':
            if (value === null) return 'null';
            return JSON.stringify(value);
        default:
            return String(value);
    }
}
