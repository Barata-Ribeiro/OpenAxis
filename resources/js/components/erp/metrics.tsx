import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { LucideIcon } from 'lucide-react';

type Props = {
    variant?: 'default' | 'report';
    items: {
        title: string;
        value: string | null;
        Icon?: LucideIcon;
    }[];
};

export function Metrics({ items, variant = 'default' }: Readonly<Props>) {
    const report = variant === 'report';
    return (
        <div
            className={cn(
                'grid grid-cols-2 gap-3',
                report ? 'lg:grid-cols-4 print:grid-cols-4' : 'sm:grid-cols-3 lg:grid-cols-5',
            )}
        >
            {items
                .filter((item) => item.value !== null)
                .map(({ title, value, Icon }) => (
                    <Card
                        key={title}
                        className={cn(
                            'w-full',
                            !report && 'max-w-xs bg-linear-to-t from-primary/5 to-card dark:bg-card',
                        )}
                    >
                        <CardHeader className="flex items-center justify-between">
                            <CardTitle
                                className={cn(
                                    'text-sm font-medium',
                                    report ? 'text-foreground/75' : 'text-muted-foreground',
                                )}
                            >
                                {title}
                            </CardTitle>
                            {Icon && (
                                <div className="flex size-8 shrink-0 items-center justify-center rounded-sm bg-primary/10 text-primary [&>svg]:size-4.5">
                                    <Icon aria-hidden />
                                </div>
                            )}
                        </CardHeader>
                        <CardContent>
                            <p
                                className={cn(
                                    'font-semibold tracking-tight',
                                    report
                                        ? 'text-xl wrap-anywhere tabular-nums sm:text-2xl print:text-lg'
                                        : 'text-3xl',
                                )}
                            >
                                {value}
                            </p>
                        </CardContent>
                    </Card>
                ))}
        </div>
    );
}
