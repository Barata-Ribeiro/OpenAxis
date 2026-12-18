import InputError from '@/components/common/input-error';
import {
    formatTimeValue,
    parseTimeValue,
    TimePicker,
    TimePickerColumns,
    TimePickerPanel,
} from '@/components/custom-ui/time-picker';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Combobox,
    ComboboxChip,
    ComboboxChipList,
    ComboboxChips,
    ComboboxChipsInput,
    ComboboxContent,
    ComboboxEmpty,
    ComboboxInput,
    ComboboxItem,
    ComboboxList,
    ComboboxTrigger,
} from '@/components/ui/combobox';
import {
    Field,
    FieldContent,
    FieldDescription,
    FieldGroup,
    FieldLabel,
    FieldLegend,
    FieldSet,
    FieldTitle,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { Popover, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useErpLocale } from '@/hooks/erp/use-erp-formatting';
import type { Option } from '@/types/erp/forms';
import { parseDate, type CalendarDate } from '@internationalized/date';
import { addMinutes, intlFormat } from 'date-fns';
import { CalendarDays, type LucideIcon } from 'lucide-react';
import { Activity, useEffect, useId, useRef, useState, type ComponentProps, type CSSProperties } from 'react';
import type { ComboBoxProps, Key } from 'react-aria-components';

type InputFieldProps = ComponentProps<typeof Input> & {
    label: string;
    name: string;
    error?: string;
    Icon?: LucideIcon;
    iconAlign?: ComponentProps<typeof InputGroupAddon>['align'];
    iconClassName?: string;
};

export function InputField({
    label,
    name,
    error,
    Icon,
    iconAlign,
    iconClassName,
    ...props
}: Readonly<InputFieldProps>) {
    const id = useId();
    const inputProps = {
        ...props,
        id,
        name,
        'aria-invalid': Boolean(error),
        'aria-describedby': error ? `${id}-error` : undefined,
    };

    return (
        <Field data-invalid={Boolean(error)}>
            <FieldLabel htmlFor={id}>{label}</FieldLabel>
            {Icon ? (
                <InputGroup>
                    <InputGroupInput {...inputProps} />
                    <InputGroupAddon align={iconAlign} aria-hidden>
                        <Icon className={iconClassName} />
                    </InputGroupAddon>
                </InputGroup>
            ) : (
                <Input {...inputProps} />
            )}
            <InputError id={`${id}-error`} message={error} />
        </Field>
    );
}

export function TextareaField({
    label,
    name,
    error,
    defaultValue,
}: Readonly<{
    label: string;
    name: string;
    error?: string;
    defaultValue?: string;
}>) {
    const id = useId();
    return (
        <Field data-invalid={Boolean(error)}>
            <FieldLabel htmlFor={id}>{label}</FieldLabel>
            <Textarea
                id={id}
                name={name}
                defaultValue={defaultValue}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? `${id}-error` : undefined}
            />
            <InputError id={`${id}-error`} message={error} />
        </Field>
    );
}

export function SelectField({
    label,
    name,
    options,
    defaultValue,
    required,
    disabled,
    onChange,
    error,
}: Readonly<{
    label: string;
    name: string;
    options: Option[];
    defaultValue?: string | number | null;
    required?: boolean;
    disabled?: boolean;
    onChange?: (value: Key | null) => void;
    error?: string;
}>) {
    const id = useId();
    const hasDefaultValue = defaultValue !== null && defaultValue !== undefined && defaultValue !== '';

    return (
        <Field data-invalid={Boolean(error)}>
            <Select
                className="grid w-full gap-2"
                name={name}
                defaultValue={hasDefaultValue ? String(defaultValue) : null}
                isRequired={required}
                isDisabled={disabled}
                onChange={onChange}
                isInvalid={Boolean(error)}
                aria-describedby={error ? `${id}-error` : undefined}
            >
                <FieldLabel>{label}</FieldLabel>
                <SelectTrigger>
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    {options.map((option) => (
                        <SelectItem key={option.id} id={String(option.id)}>
                            {option.name}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
            <InputError id={`${id}-error`} message={error} />
        </Field>
    );
}

type ComboboxFieldProps<Mode extends 'single' | 'multiple'> = Pick<
    ComboBoxProps<Option, Mode>,
    'value' | 'defaultValue' | 'onChange'
> & {
    mode?: Mode;
    label: string;
    name: string;
    options: Option[];
    placeholder?: string;
    error?: string;
};

export function ComboboxField<Mode extends 'single' | 'multiple' = 'single'>({
    mode,
    label,
    name,
    options,
    placeholder,
    error,
    ...selection
}: Readonly<ComboboxFieldProps<Mode>>) {
    const id = useId();

    return (
        <Field data-invalid={Boolean(error)}>
            <Combobox<Option, Mode>
                {...selection}
                className="grid min-w-0 gap-2"
                selectionMode={mode}
                name={mode === 'multiple' ? undefined : name}
                defaultItems={options}
                allowsEmptyCollection
                isInvalid={Boolean(error)}
                aria-describedby={error ? `${id}-error` : undefined}
            >
                <FieldLabel>{label}</FieldLabel>
                {mode === 'multiple' ? (
                    <ComboboxChips>
                        <ComboboxChipList<Option> aria-label={label}>
                            {(option) => (
                                <ComboboxChip id={option.id} textValue={option.name} className="max-w-full">
                                    <span className="truncate">{option.name}</span>
                                    <input type="hidden" name={`${name}[]`} value={option.id} />
                                </ComboboxChip>
                            )}
                        </ComboboxChipList>
                        <ComboboxChipsInput placeholder={placeholder} />
                        <ComboboxTrigger />
                    </ComboboxChips>
                ) : (
                    <ComboboxInput placeholder={placeholder} showClear />
                )}
                <ComboboxContent>
                    <ComboboxList<Option> renderEmptyState={() => <ComboboxEmpty>No options found.</ComboboxEmpty>}>
                        {(option) => <ComboboxItem id={option.id}>{option.name}</ComboboxItem>}
                    </ComboboxList>
                </ComboboxContent>
            </Combobox>
            <InputError id={`${id}-error`} message={error} />
        </Field>
    );
}

export function CheckboxField({
    label,
    description,
    name,
    defaultSelected,
    error,
}: Readonly<{
    label: string;
    description?: string;
    name: string;
    defaultSelected?: boolean;
    error?: string;
}>) {
    const id = useId();
    return (
        <FieldLabel htmlFor={id}>
            <Field orientation="horizontal" data-invalid={Boolean(error)}>
                <Checkbox
                    id={id}
                    name={name}
                    value="1"
                    defaultSelected={defaultSelected}
                    aria-label={label}
                    aria-describedby={error ? `${id}-error` : undefined}
                    isInvalid={Boolean(error)}
                />
                <FieldContent>
                    <FieldTitle>{label}</FieldTitle>
                    <Activity mode={description ? 'visible' : 'hidden'}>
                        <FieldDescription>{description}</FieldDescription>
                    </Activity>
                </FieldContent>
            </Field>
        </FieldLabel>
    );
}

export function CheckboxList({
    label,
    name,
    options,
    selected = [],
    error,
}: Readonly<{
    label: string;
    name: string;
    options: Option[];
    selected?: (number | string)[];
    error?: string;
}>) {
    const id = useId();
    return (
        <FieldSet aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined}>
            <FieldLegend variant="label">{label}</FieldLegend>
            <FieldGroup className="max-h-40 overflow-y-auto rounded-md border p-3">
                {options?.length === 0 && <p className="text-sm text-muted-foreground">No options available.</p>}
                {options.map((option) => {
                    const optionId = `${id}-${option.id}`;
                    return (
                        <Field key={option.id} orientation="horizontal" className="w-fit">
                            <Checkbox
                                id={optionId}
                                name={`${name}[]`}
                                value={String(option.id)}
                                defaultSelected={selected.some((value) => String(value) === String(option.id))}
                            />
                            <FieldLabel htmlFor={optionId}>{option.name}</FieldLabel>
                        </Field>
                    );
                })}
            </FieldGroup>
            <InputError id={`${id}-error`} message={error} />
        </FieldSet>
    );
}

export function TimeField({
    label,
    name,
    required,
    error,
}: Readonly<{
    label: string;
    name: string;
    required?: boolean;
    error?: string;
}>) {
    const id = useId();

    return (
        <Field data-invalid={Boolean(error)}>
            <FieldLabel id={`${id}-label`} htmlFor={id}>
                {label}
            </FieldLabel>
            <TimePicker
                id={id}
                name={name}
                required={required}
                invalid={Boolean(error)}
                aria-labelledby={`${id}-label`}
                aria-describedby={error ? `${id}-error` : undefined}
            />
            <InputError id={`${id}-error`} message={error} />
        </Field>
    );
}

export function CalendarField({
    label,
    name,
    timePicker = false,
    defaultValue,
    minValue,
    maxValue,
    required = false,
    error,
}: Readonly<{
    label: string;
    name: string;
    timePicker?: boolean;
    defaultValue?: string;
    minValue?: CalendarDate;
    maxValue?: CalendarDate;
    required?: boolean;
    error?: string;
}>) {
    const id = useId();
    const trigger = useRef<HTMLButtonElement>(null);
    const input = useRef<HTMLInputElement>(null);
    const [open, setOpen] = useState(false);
    const [validationAttempted, setValidationAttempted] = useState(false);
    const locale = useErpLocale();
    const [{ date, time }, setSelection] = useState<{ date: CalendarDate | null; time: string | null }>(() => {
        const [initialDate, initialTime] = defaultValue?.split('T') ?? [];
        const parsedTime = timePicker ? parseTimeValue(initialTime) : null;

        try {
            return {
                date: initialDate ? parseDate(initialDate) : null,
                time: parsedTime ? formatTimeValue(parsedTime) : null,
            };
        } catch {
            return { date: null, time: null };
        }
    });

    // Use UTC to combine the day and time without daylight saving shifts.
    const day = date?.toDate('UTC');
    const selectedTime = timePicker ? parseTimeValue(time) : null;
    const dateTime = selectedTime ? addMinutes(day ?? 0, selectedTime.hour * 60 + selectedTime.minute) : null;
    const formattedDateTime = day && dateTime ? dateTime.toISOString().slice(0, 16) : '';
    const value = timePicker ? formattedDateTime : (date?.toString() ?? '');
    const displayDate = day ? intlFormat(day, { dateStyle: 'medium', timeZone: 'UTC' }, { locale }) : 'Select date';
    const displayTime = dateTime
        ? intlFormat(dateTime, { timeStyle: 'short', timeZone: 'UTC' }, { locale })
        : 'Select time';
    const dateTimeSelectionMessage = timePicker ? 'Select a date and time.' : 'Select a date.';
    const message = error ?? (validationAttempted && !value ? dateTimeSelectionMessage : undefined);
    const labelId = `${id}-label`;
    const valueId = `${id}-value`;
    const errorId = `${id}-error`;

    useEffect(() => {
        input.current?.dispatchEvent(new Event('input', { bubbles: true }));
    }, [value]);

    return (
        <Field data-invalid={Boolean(message)}>
            <FieldLabel
                id={labelId}
                htmlFor={id}
                onClick={(event) => {
                    event.preventDefault();
                    trigger.current?.focus();
                    setOpen(true);
                }}
            >
                {label}
            </FieldLabel>
            <input
                ref={input}
                type="hidden"
                name={name}
                value={value}
                required={required}
                autoComplete="off"
                tabIndex={-1}
                aria-hidden="true"
                onChange={() => {}}
                onInvalid={(event) => {
                    event.preventDefault();
                    setValidationAttempted(true);
                    trigger.current?.focus();
                }}
                readOnly
            />
            <PopoverTrigger isOpen={open} onOpenChange={setOpen}>
                <Button
                    type="button"
                    ref={trigger}
                    id={id}
                    variant="outline"
                    data-empty={!value}
                    aria-labelledby={`${labelId} ${valueId}`}
                    aria-invalid={Boolean(message)}
                    aria-describedby={message ? errorId : undefined}
                    className="justify-between border border-input bg-transparent px-2.5 py-1 text-left font-normal data-[empty=true]:text-muted-foreground"
                >
                    <span id={valueId} className="truncate">
                        {timePicker ? `${displayDate} · ${displayTime}` : displayDate}
                    </span>
                    <CalendarDays aria-hidden data-icon="inline-end" />
                </Button>
                <Popover aria-label={label} className="w-auto gap-0 overflow-y-auto p-0" placement="bottom start">
                    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
                        <Calendar
                            aria-label="Select date"
                            captionLayout="dropdown"
                            minValue={minValue}
                            maxValue={maxValue}
                            value={date}
                            onChange={(nextDate) => {
                                setSelection((current) => ({ ...current, date: nextDate }));
                                if (!timePicker) setOpen(false);
                            }}
                        />
                        <Activity mode={timePicker ? 'visible' : 'hidden'}>
                            <div className="flex justify-center self-stretch max-sm:border-t sm:border-s">
                                <TimePicker
                                    aria-label="Select time"
                                    value={time}
                                    onValueChange={(nextTime) =>
                                        setSelection((current) => ({ ...current, time: nextTime }))
                                    }
                                    hourCycle={12}
                                >
                                    <TimePickerPanel style={{ '--time-picker-rows': 7 } as CSSProperties}>
                                        <TimePickerColumns className="flex-1" />
                                    </TimePickerPanel>
                                </TimePicker>
                            </div>
                        </Activity>
                    </div>

                    <Activity mode={!required || timePicker ? 'visible' : 'hidden'}>
                        <div className="flex items-center gap-2 border-t p-2">
                            <Activity mode={!required ? 'visible' : 'hidden'}>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    isDisabled={!date && !time}
                                    onPress={() => {
                                        setSelection({ date: null, time: null });
                                        setOpen(false);
                                    }}
                                >
                                    Clear
                                </Button>
                            </Activity>

                            <Activity mode={timePicker ? 'visible' : 'hidden'}>
                                <Button
                                    type="button"
                                    variant="secondary"
                                    size="sm"
                                    className="ml-auto"
                                    onPress={() => setOpen(false)}
                                >
                                    Done
                                </Button>
                            </Activity>
                        </div>
                    </Activity>
                </Popover>
            </PopoverTrigger>
            <InputError id={errorId} message={message} />
        </Field>
    );
}
