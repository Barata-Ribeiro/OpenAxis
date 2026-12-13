import { Badge } from '@/components/ui/badge';
import { useComposedRefs } from '@/lib/composition';
import { cn } from '@/lib/utils';
import * as React from 'react';

interface GetBadgeLabel<T> {
    /**
     * Callback that returns a label string for each badge item.
     * Optional for primitive arrays (strings, numbers), required for object arrays.
     * @example getBadgeLabel={(item) => item.name}
     */
    getBadgeLabel: (item: T) => string;
}

type BadgeOverflowProps<T = string> = React.ComponentProps<'div'> &
    (T extends object ? GetBadgeLabel<T> : Partial<GetBadgeLabel<T>>) & {
        items: T[];
        lineCount?: number;
        renderBadge: (item: T, label: string) => React.ReactNode;
        renderOverflow?: (count: number) => React.ReactNode;
        render?: (
            props: React.HTMLAttributes<HTMLElement> & { ref: React.RefCallback<HTMLElement> },
        ) => React.ReactNode;
    };

function renderOverflowBadge(count: number) {
    return <Badge variant="outline">+{count}</Badge>;
}

function BadgeOverflow<T = string>({
    items,
    getBadgeLabel: getBadgeLabelProp,
    lineCount = 1,
    renderBadge,
    renderOverflow = renderOverflowBadge,
    render,
    className,
    style,
    ref,
    ...props
}: BadgeOverflowProps<T>) {
    const getBadgeLabel = React.useCallback(
        (item: T): string => {
            if (typeof item === 'object' && !getBadgeLabelProp)
                throw new Error('`getBadgeLabel` is required when using array of objects');

            return getBadgeLabelProp ? getBadgeLabelProp(item) : String(item);
        },
        [getBadgeLabelProp],
    );

    const rootRef = React.useRef<HTMLElement>(null);
    const composedRef = useComposedRefs<HTMLElement>(ref, rootRef);
    const measureRef = React.useRef<HTMLDivElement | null>(null);
    const [visibleCount, setVisibleCount] = React.useState<number | null>(null);

    React.useLayoutEffect(() => {
        const root = rootRef.current;
        const measure = measureRef.current;
        if (!root || !measure) return;

        const measureContainer = () => {
            const computedStyle = getComputedStyle(root);
            const gap = Number.parseFloat(computedStyle.columnGap) || 0;
            const paddingLeft = Number.parseFloat(computedStyle.paddingLeft) || 0;
            const paddingRight = Number.parseFloat(computedStyle.paddingRight) || 0;
            const width = root.clientWidth - paddingLeft - paddingRight;
            const overflowWidth = measure.children[items.length]?.getBoundingClientRect().width ?? 0;

            let line = 1;
            let lineWidth = 0;
            let countWithOverflow = 0;

            for (let index = 0; index < items.length; index++) {
                const badgeWidth = measure.children[index]?.getBoundingClientRect().width ?? 0;
                const nextWidth = lineWidth + (lineWidth > 0 ? gap : 0) + badgeWidth;

                if (nextWidth > width) {
                    if (line >= lineCount || badgeWidth > width) {
                        setVisibleCount(countWithOverflow);
                        return;
                    }

                    line++;
                    lineWidth = badgeWidth;
                } else lineWidth = nextWidth;

                // Keep room for the counter only if a later badge actually overflows.
                if (line < lineCount || lineWidth + gap + overflowWidth <= width) countWithOverflow = index + 1;
            }

            setVisibleCount(items.length);
        };

        measureContainer();

        const resizeObserver = new ResizeObserver(measureContainer);
        resizeObserver.observe(root);

        return () => resizeObserver.disconnect();
    }, [items, lineCount, getBadgeLabel, render, renderBadge, renderOverflow, className, style]);

    const placeholderCount = lineCount * 3 - (lineCount > 1 ? 1 : 0);
    const displayedItems = items.slice(0, visibleCount ?? placeholderCount);
    const hiddenCount = visibleCount === null ? 0 : items.length - visibleCount;
    const rootProps = {
        'data-slot': 'badge-overflow',
        ...props,
        ref: composedRef,
        className: cn('flex flex-wrap gap-1', className),
        style: visibleCount === null ? { minHeight: 20 * lineCount + 4 * (lineCount - 1), ...style } : style,
        children: (
            <>
                {displayedItems.map((item, index) => (
                    <React.Fragment key={`badge-${index}-$${getBadgeLabel(item)}`}>
                        {renderBadge(item, getBadgeLabel(item))}
                    </React.Fragment>
                ))}
                {hiddenCount > 0 && renderOverflow(hiddenCount)}
            </>
        ),
    };

    return (
        <>
            <div
                ref={measureRef}
                aria-hidden="true"
                className="pointer-events-none invisible absolute flex flex-wrap gap-1"
            >
                {items.map((item, index) => (
                    <React.Fragment key={`badge-${index}-$${getBadgeLabel(item)}`}>
                        {renderBadge(item, getBadgeLabel(item))}
                    </React.Fragment>
                ))}
                {items.length > 0 && renderOverflow(items.length)}
            </div>
            {render ? render(rootProps) : <div {...rootProps} />}
        </>
    );
}

export { BadgeOverflow };
