import { ErpDate, ErpFee, ErpMoney } from '@/components/erp/format';
import { RecordBadges, type RecordBadge } from '@/components/erp/records/record-badges';
import { cn } from '@/lib/utils';
import type { ProductImage } from '@/types/erp/products';

type Detail =
    | string
    | number
    | null
    | { badges: RecordBadge[] }
    | { date: string; withTime?: boolean }
    | { cents: number }
    | { feeRate: number; feeType: string };

export type RecordDetailsProps = {
    details: Record<string, Detail>;
    images?: ProductImage[];
};

function RecordDetailValue({ value }: Readonly<{ value: Detail }>) {
    if (value === null || value === '') return '—';

    if (typeof value !== 'object') return value;

    switch (true) {
        case 'badges' in value:
            return <RecordBadges badges={value.badges} />;
        case 'date' in value:
            return <ErpDate value={value.date} withTime={value.withTime} />;
        case 'feeRate' in value:
            return <ErpFee rate={value.feeRate} type={value.feeType} />;
        default:
            return <ErpMoney amount={value.cents / 100} />;
    }
}

export function RecordDetails({ details, images }: Readonly<RecordDetailsProps>) {
    return (
        <>
            <dl className="grid gap-3 sm:grid-cols-2">
                {Object.entries(details).map(([label, value]) => (
                    <div
                        className={cn(
                            'min-w-0 rounded-md border p-3',
                            value && typeof value === 'object' && 'badges' in value && 'sm:col-span-2',
                        )}
                        key={label}
                    >
                        <dt className="text-sm text-muted-foreground">{label}</dt>
                        <dd className="mt-1 text-sm font-medium wrap-break-word">
                            <RecordDetailValue value={value} />
                        </dd>
                    </div>
                ))}
            </dl>
            {images?.some((image) => image.url) && (
                <div className="mt-4 flex flex-wrap gap-3">
                    {images.map(
                        ({ url, id }, index) =>
                            url && (
                                <img
                                    key={id}
                                    className="aspect-square w-28 rounded-md border object-cover"
                                    src={url}
                                    alt={`Product ${index + 1}-${id}`}
                                />
                            ),
                    )}
                </div>
            )}
        </>
    );
}
