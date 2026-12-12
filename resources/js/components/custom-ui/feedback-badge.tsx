import { cn } from '@/lib/utils';
import { cva, type VariantProps } from 'class-variance-authority';

const feedbackBadgeVariants = cva(
    'group/badge inline-flex h-5 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-4xl border border-transparent px-2 py-0.5 text-xs font-medium whitespace-nowrap transition-all focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&>svg]:pointer-events-none [&>svg]:size-3!',
    {
        variants: {
            variant: {
                success: 'bg-success text-white',
                warning: 'bg-warning text-white',
                destructive: 'bg-destructive text-white',
                info: 'bg-info text-white',
                invert: 'bg-invert text-invert-foreground',

                'success-light':
                    'border-success/15 bg-success/10 text-success-foreground dark:border-success/25 dark:bg-success/15 dark:text-success',
                'warning-light':
                    'border-warning/15 bg-warning/10 text-warning-foreground dark:border-warning/25 dark:bg-warning/15 dark:text-warning',
                'destructive-light':
                    'border-destructive/15 bg-destructive/10 text-destructive dark:border-destructive/25 dark:bg-destructive/15 dark:text-destructive',
                'info-light':
                    'border-info/15 bg-info/10 text-info-foreground dark:border-info/25 dark:bg-info/15 dark:text-info',
                'invert-light':
                    'border-invert/15 bg-invert/10 text-foreground dark:border-invert/45 dark:bg-invert/35 dark:text-invert-foreground',

                'success-outline': 'border-border bg-background text-success-foreground dark:bg-input/30',
                'warning-outline': 'border-border bg-background text-warning-foreground dark:bg-input/30',
                'destructive-outline': 'border-border bg-background text-destructive-foreground dark:bg-input/30',
                'info-outline': 'border-border bg-background text-info-foreground dark:bg-input/30',
                'invert-outline': 'border-border bg-background text-invert-foreground dark:bg-input/30',
            },
        },
        defaultVariants: {
            variant: 'success',
        },
    },
);

function FeedbackBadge({
    className,
    variant,
    render,
    ...props
}: React.ComponentProps<'span'> &
    VariantProps<typeof feedbackBadgeVariants> & {
        render?: (props: React.HTMLAttributes<HTMLElement>) => React.ReactNode;
    }) {
    if (render) {
        const renderProps = {
            'data-slot': 'badge',
            'data-variant': variant,
            className: cn(feedbackBadgeVariants({ variant }), className),
            ...props,
        };

        return render(renderProps);
    }

    return (
        <span
            data-slot="badge"
            data-variant={variant}
            className={cn(feedbackBadgeVariants({ variant }), className)}
            {...props}
        />
    );
}

export { FeedbackBadge, feedbackBadgeVariants };
