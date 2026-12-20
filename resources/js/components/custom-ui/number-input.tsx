// oxlint-disable @shadcn/lint/no-arbitrary-values

import { Button } from '@/components/ui/button';
import { FieldLabel } from '@/components/ui/field';
import { cn } from '@/lib/utils';
import { MinusIcon, PlusIcon } from 'lucide-react';
import {
    type ComponentProps,
    createContext,
    type PointerEvent,
    type ReactNode,
    useContext,
    useMemo,
    useRef,
} from 'react';
import {
    ButtonContext,
    Group,
    Input,
    NumberField,
    NumberFieldStateContext,
    useSlottedContext,
} from 'react-aria-components';

const NumberInputContext = createContext({
    disabled: false,
    invalid: false,
    readOnly: false,
    step: 1,
});

const stepperClassName = cn(
    'relative h-8 in-data-[size=lg]:h-9 in-data-[size=sm]:h-7',
    'rounded-none',
    'pointer-coarse:after:absolute pointer-coarse:after:size-full pointer-coarse:after:min-h-11 pointer-coarse:after:min-w-11',
);

const toNumber = (value: number | string | null | undefined) => {
    if (value === null || value === undefined || value === '') return Number.NaN;

    const next = typeof value === 'number' ? value : Number(value);
    return Number.isNaN(next) ? Number.NaN : next;
};

const toStringValue = (value: number) => (Number.isNaN(value) ? '' : String(value));

const decimalPlaces = (value: number) => value.toString().split('.')[1]?.length ?? 0;

/** `value` moved by `count` steps, without floating-point noise (0.1 + 0.2). */
const addSteps = (value: number, step: number, count: number) =>
    Number((value + step * count).toFixed(Math.max(decimalPlaces(value), decimalPlaces(step))));

interface NumberInputProps {
    allowMouseWheel?: boolean;
    /** Names the field for screen readers, when no visible label does. */
    'aria-label'?: string;
    children?: ReactNode;
    className?: string;
    /** The starting number, or text holding one; `null` or `""` starts empty. */
    defaultValue?: number | string | null;
    disabled?: boolean;
    /** How the number shows, as `formatOptions`: UI SDK's name. */
    format?: Intl.NumberFormatOptions;
    formatOptions?: Intl.NumberFormatOptions;
    id?: string;
    invalid?: boolean;
    max?: number;
    min?: number;
    name?: string;
    onValueChange?: (details: { value: string }) => void;
    readOnly?: boolean;
    size?: 'sm' | 'md' | 'lg';
    step?: number;
    /** The number, or text holding one; `null` or `""` is empty. */
    value?: number | string | null;
    /** Whether the wheel changes the number, as `allowMouseWheel`: UI SDK's name. */
    wheel?: boolean;
}

export const NumberInput = (props: NumberInputProps) => {
    const {
        wheel = false,
        allowMouseWheel = wheel,
        children,
        className,
        defaultValue,
        disabled,
        format,
        formatOptions = format,
        id,
        invalid = false,
        max,
        min,
        name,
        onValueChange,
        readOnly,
        size = 'md',
        step,
        value,
    } = props;
    const controlled = value !== undefined;
    const handleChange = (next: number) => {
        onValueChange?.({ value: toStringValue(next) });
    };

    const newLocal = useMemo(() => {
        return {
            disabled: disabled ?? false,
            invalid,
            readOnly: readOnly ?? false,
            // React Aria's own step when none is set: one percent in a percent
            // field, 1 otherwise.
            step: step ?? (formatOptions?.style === 'percent' ? 0.01 : 1),
        };
    }, [disabled, invalid, readOnly, step, formatOptions]);

    return (
        <NumberInputContext.Provider value={newLocal}>
            <NumberField
                aria-label={props['aria-label']}
                className={cn(
                    'group/number-field',
                    'flex w-full flex-col items-start gap-2',
                    'has-data-[slot=number-field-increment]:has-data-[slot=number-field-decrement]:**:data-[slot=number-field-input]:text-center',
                    className,
                )}
                data-invalid={invalid || undefined}
                data-size={size}
                data-slot="number-field"
                defaultValue={controlled || defaultValue === undefined ? undefined : toNumber(defaultValue)}
                formatOptions={formatOptions}
                id={id}
                isDisabled={disabled}
                isInvalid={invalid}
                isReadOnly={readOnly}
                isWheelDisabled={!allowMouseWheel}
                maxValue={max}
                minValue={min}
                name={name}
                onChange={handleChange}
                step={step}
                value={controlled ? toNumber(value) : undefined}
            >
                {children}
            </NumberField>
        </NumberInputContext.Provider>
    );
};

export const NumberInputGroup = (props: ComponentProps<typeof Group>) => {
    const { className, ...rest } = props;
    const { invalid } = useContext(NumberInputContext);

    return (
        <Group
            aria-invalid={invalid || undefined}
            className={cn(
                'relative',
                'w-full',
                'flex justify-between',
                'bg-transparent dark:bg-input/30',
                'text-base',
                'rounded-lg border border-input shadow-xs/5 ring-ring/32',
                'transition-shadow',
                'focus-within:border-primary focus-within:ring-[3px] focus-within:ring-ring/32',
                'data-disabled:pointer-events-none data-disabled:opacity-64',
                'in-data-invalid:border-destructive in-data-invalid:ring-[3px] in-data-invalid:ring-destructive/24',
                'motion-reduce:transition-none!',
                className,
            )}
            data-slot="number-field-group"
            {...rest}
        />
    );
};

export const NumberInputDecrement = (props: ComponentProps<typeof Button>) => {
    const { className, children, ...rest } = props;
    // The registry's Button always passes its own `isDisabled`, which would
    // hide the one NumberField gives this slot (disabled, read-only, or at
    // `min`).
    const slot = useSlottedContext(ButtonContext, 'decrement');

    return (
        <Button
            aria-label="Decrement"
            className={cn(stepperClassName, 'rounded-s-[calc(var(--radius-lg)+1px)]', className)}
            data-slot="number-field-decrement"
            isDisabled={slot?.isDisabled}
            slot="decrement"
            variant="ghost"
            {...rest}
        >
            {children ?? <MinusIcon aria-hidden />}
        </Button>
    );
};

export const NumberInputIncrement = (props: ComponentProps<typeof Button>) => {
    const { className, children, ...rest } = props;
    // The registry's Button always passes its own `isDisabled`, which would
    // hide the one NumberField gives this slot (disabled, read-only, or at
    // `max`).
    const slot = useSlottedContext(ButtonContext, 'increment');

    return (
        <Button
            aria-label="Increment"
            className={cn(stepperClassName, 'rounded-e-[calc(var(--radius-lg)+1px)]', className)}
            data-slot="number-field-increment"
            isDisabled={slot?.isDisabled}
            slot="increment"
            variant="ghost"
            {...rest}
        >
            {children ?? <PlusIcon aria-hidden />}
        </Button>
    );
};

export const NumberInputInput = (props: ComponentProps<typeof Input>) => {
    const { className, ...rest } = props;

    return (
        <Input
            className={cn(
                'h-8 w-full min-w-0 grow rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none file:h-6 file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:bg-input/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40',
                'h-8 in-data-[size=lg]:h-9 in-data-[size=sm]:h-7',
                'tabular-nums',
                'border-0 bg-transparent shadow-none ring-0 outline-none',
                'focus-visible:ring-0',
                className,
            )}
            data-slot="number-field-input"
            {...rest}
        />
    );
};

export const NumberInputScrubber = (props: ComponentProps<'span'>) => {
    const { className, children, ...rest } = props;
    const state = useContext(NumberFieldStateContext);
    const { disabled, readOnly, step } = useContext(NumberInputContext);
    const origin = useRef<{ value: number; x: number } | null>(null);
    const handlePointerDown = (event: PointerEvent<HTMLSpanElement>) => {
        if (!state || Number.isNaN(state.numberValue) || disabled || readOnly) return;

        origin.current = { value: state.numberValue, x: event.clientX };
        event.currentTarget.setPointerCapture(event.pointerId);
    };
    const handlePointerMove = (event: PointerEvent<HTMLSpanElement>) => {
        if (!(state && origin.current)) return;

        const delta = Math.round((event.clientX - origin.current.x) / 8);
        let next = addSteps(origin.current.value, step, delta);
        next = Math.min(next, state.maxValue ?? next);
        next = Math.max(next, state.minValue ?? next);
        // Commits the number: onValueChange fires and the input shows it
        // formatted, as a step button does.
        state.setNumberValue(next);
    };
    const handlePointerUp = () => {
        origin.current = null;
    };

    return (
        <span
            className={cn('flex cursor-ew-resize', className)}
            data-slot="number-field-scrubber"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            {...rest}
        >
            <FieldLabel>{children}</FieldLabel>
        </span>
    );
};
