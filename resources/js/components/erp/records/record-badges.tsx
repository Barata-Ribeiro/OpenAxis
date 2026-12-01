import { Badge } from '@/components/ui/badge';

export type RecordBadge = {
    id: number;
    label: string;
};

export function RecordBadges({ badges }: Readonly<{ badges: RecordBadge[] }>) {
    if (badges.length === 0) {
        return '—';
    }

    return (
        <ul role="list" className="flex flex-wrap gap-1">
            {badges.map(({ id, label }) => (
                <li key={id} className="max-w-full">
                    <Badge variant="secondary" className="h-auto min-h-5 max-w-full wrap-anywhere whitespace-normal">
                        {label}
                    </Badge>
                </li>
            ))}
        </ul>
    );
}
