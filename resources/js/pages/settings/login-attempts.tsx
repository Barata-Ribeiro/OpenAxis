import Heading from '@/components/common/heading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { LoginAttempt } from '@/types/auth';
import { Deferred, Head, router, usePage } from '@inertiajs/react';
import { cn } from 'cn';
import { intlFormat } from 'date-fns';
import { RefreshCcwDot } from 'lucide-react';
import type { MouseEvent } from 'react';
import type { FocusableElement } from 'react-aria-components';

type PageProps = {
    attempts: LoginAttempt[];
};

function handleRefresh(e: MouseEvent<FocusableElement, globalThis.MouseEvent>): void {
    e.preventDefault();
    router.reload({ only: ['attempts'] });
}

export default function LoginAttempts({ attempts }: Readonly<PageProps>) {
    const { auth } = usePage().props;

    return (
        <>
            <Head title="Login Attempts" />

            <h1 className="sr-only">Login Attempts</h1>

            <div className="grid w-full gap-6">
                <Heading
                    variant="small"
                    title="Login Attempts"
                    description="Verify all suspicious login attempts in your account"
                />

                <Button variant="secondary" className="ml-auto" onClick={handleRefresh}>
                    <RefreshCcwDot aria-hidden data-icon="inline-start" /> Refresh
                </Button>
                <div className="rounded-lg border">
                    <Table aria-label="Login Attempts Table">
                        <TableHeader className="bg-muted">
                            <TableHead isRowHeader>Time</TableHead>
                            <TableHead>Location</TableHead>
                            <TableHead>Outcome</TableHead>
                            <TableHead>Risk Score</TableHead>
                            <TableHead>Reasons</TableHead>
                        </TableHeader>

                        <Deferred data="attempts" fallback={<TableBodySkeleton />}>
                            {({ reloading }) => (
                                <TableBody
                                    items={attempts}
                                    renderEmptyState={() => 'No active sessions found.'}
                                    inert={reloading}
                                    className="transition-opacity duration-200 inert:pointer-events-none inert:opacity-50 inert:grayscale"
                                >
                                    {(attempt) => {
                                        const localizedLoginTimestamp = intlFormat(
                                            attempt.created_at,
                                            { year: 'numeric', month: 'long', day: 'numeric' },
                                            {
                                                locale: auth.locale ?? 'en',
                                            },
                                        );

                                        const formattedLoginTime = intlFormat(
                                            attempt.created_at,
                                            { hour: 'numeric', minute: '2-digit' },
                                            { locale: auth.locale ?? 'en' },
                                        );

                                        return (
                                            <TableRow>
                                                <TableCell>
                                                    <div className="grid gap-0.5">
                                                        <time dateTime={attempt.created_at}>
                                                            {localizedLoginTimestamp}
                                                        </time>
                                                        <span className="text-xs text-muted-foreground">
                                                            {formattedLoginTime}
                                                        </span>
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="grid gap-0.5">
                                                        <span>
                                                            {attempt.city}, {attempt.country_code}
                                                        </span>
                                                        <span className="text-xs text-muted-foreground">
                                                            {attempt.ip_address}
                                                        </span>
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <Badge variant={attempt.blocked ? 'destructive' : 'secondary'}>
                                                        {attempt.blocked ? 'Blocked' : 'Allowed'}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell>
                                                    <RiskBadge riskScore={attempt.risk_score} />
                                                </TableCell>
                                                <TableCell>
                                                    <ul className="list-inside list-disc">
                                                        {attempt.reasons.map((reason, index) => (
                                                            <li key={`reason-${index}-${attempt.id}`}>{reason}</li>
                                                        ))}
                                                    </ul>
                                                </TableCell>
                                            </TableRow>
                                        );
                                    }}
                                </TableBody>
                            )}
                        </Deferred>
                    </Table>
                </div>
            </div>
        </>
    );
}

function TableBodySkeleton() {
    return (
        <TableBody aria-busy="true" aria-label="Loading login attempts...">
            {Array.from({ length: 5 }).map((_, index) => (
                <TableRow key={`skeleton-${index}`}>
                    <TableCell>
                        <div className="grid gap-0.5">
                            <Skeleton className="h-4 w-32" />
                            <Skeleton className="h-4 w-24" />
                        </div>
                    </TableCell>
                    <TableCell>
                        <div className="grid gap-0.5">
                            <Skeleton className="h-4 w-32" />
                            <Skeleton className="h-4 w-24" />
                        </div>
                    </TableCell>
                    <TableCell>
                        <Skeleton className="h-4 w-16" />
                    </TableCell>
                    <TableCell>
                        <Skeleton className="h-4 w-16" />
                    </TableCell>
                    <TableCell>
                        <ul className="grid gap-0.5">
                            {Array.from({ length: 3 }).map((_, index) => (
                                <li key={`skeleton-reason-${index}`}>
                                    <Skeleton className="h-3 w-24" />
                                </li>
                            ))}
                        </ul>
                    </TableCell>
                </TableRow>
            ))}
        </TableBody>
    );
}

function RiskBadge({ riskScore }: Readonly<{ riskScore: number }>) {
    const risk = {
        low: {
            label: 'Low',
            styles: cn('bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-100'),
            threshold: 33,
        },
        medium: {
            label: 'Medium',
            styles: cn('bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-100'),
            threshold: 66,
        },
        high: {
            label: 'High',
            styles: cn('bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100'),
            threshold: 100,
        },
    };
    const currentRiskLevel = riskScore <= risk.medium.threshold ? risk.medium : risk.high;
    const riskLevel = riskScore <= risk.low.threshold ? risk.low : currentRiskLevel;

    return (
        <Badge className={riskLevel.styles}>
            {riskScore}/100 - {riskLevel.label}
        </Badge>
    );
}
