import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { ReactNode } from 'react';

type TableProps<T> = {
    title: string;
    description?: string;
    headers: string[];
    rows: T[];
    rowKey: (row: T) => string | number;
    cells: (row: T) => ReactNode[];
    totals?: ReactNode[];
    numericFrom: number;
};

export function ReportTable<T>({
    title,
    description,
    headers,
    rows,
    rowKey,
    cells,
    totals,
    numericFrom,
}: Readonly<TableProps<T>>) {
    const align = (index: number) => (index >= numericFrom ? 'text-right' : 'text-left');
    const rowCells = (values: ReactNode[]) =>
        values.map((value, i) =>
            i === 0 ? (
                <th key={headers[i]} scope="row" className="text-left font-medium">
                    {value}
                </th>
            ) : (
                <td key={headers[i]} className={align(i)}>
                    {value}
                </td>
            ),
        );
    return (
        <Card className="min-w-0 pb-0 print:block print:overflow-visible">
            <CardHeader className="print:mb-3">
                <CardTitle>{title}</CardTitle>
                {description && <CardDescription>{description}</CardDescription>}
            </CardHeader>
            <div
                role="region"
                aria-label={title}
                tabIndex={0}
                className="max-h-144 overflow-auto print:max-h-none print:overflow-visible"
            >
                <table
                    aria-label={title}
                    className="w-full text-sm whitespace-nowrap tabular-nums print:text-xs print:wrap-anywhere print:whitespace-normal [&_td]:px-3 [&_td]:py-3 print:[&_td]:p-1 [&_th]:px-3 [&_th]:py-3 print:[&_th]:p-1 [&_tr]:break-inside-avoid"
                >
                    <thead className="sticky top-0 bg-muted print:static">
                        <tr>
                            {headers.map((header, i) => (
                                <th key={header} scope="col" className={align(i)}>
                                    {header}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y">
                        {rows.map((row) => (
                            <tr key={rowKey(row)} className="hover:bg-muted/40">
                                {rowCells(cells(row))}
                            </tr>
                        ))}
                        {!rows.length && (
                            <tr>
                                <td colSpan={headers.length} className="text-center">
                                    No records found.
                                </td>
                            </tr>
                        )}
                    </tbody>
                    {totals && (
                        <tfoot className="sticky bottom-0 border-t bg-muted font-semibold print:static print:table-row-group">
                            <tr>{rowCells(totals)}</tr>
                        </tfoot>
                    )}
                </table>
            </div>
        </Card>
    );
}
