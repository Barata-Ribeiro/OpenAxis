import Heading from '@/components/common/heading';
import { FeedbackBadge, type feedbackBadgeVariants } from '@/components/custom-ui/feedback-badge';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import loginAttempts from '@/routes/login-attempts';
import type { LoginAttempt } from '@/types/auth';
import { Deferred, Head, Link, router, usePage } from '@inertiajs/react';
import type { VariantProps } from 'class-variance-authority';
import { intlFormat } from 'date-fns';
import { RefreshCcwDot, Trash } from 'lucide-react';
import type { MouseEvent } from 'react';
import type { FocusableElement } from 'react-aria-components';

type PageProps = {
    attempts: LoginAttempt[];
};

type RiskLevel = {
    label: string;
    variant: VariantProps<typeof feedbackBadgeVariants>['variant'];
    threshold: number;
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

                <div className="ml-auto inline-flex gap-2">
                    <Button variant="secondary" onClick={handleRefresh}>
                        <RefreshCcwDot aria-hidden data-icon="inline-start" /> Refresh
                    </Button>

                    <Link
                        href={loginAttempts.destroy()}
                        as="button"
                        method="delete"
                        className={buttonVariants({ variant: 'destructive' })}
                        disabled={attempts?.length <= 0}
                    >
                        <Trash aria-hidden data-icon="inline-start" /> Clear All
                    </Link>
                </div>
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
                                    renderEmptyState={() => 'No login attempts registered yet.'}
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
                                                    <ul className="list-inside">
                                                        {attempt.reasons.map((item, index) => (
                                                            <li
                                                                key={`reason-${item.check}-${item.reason}-${index}`}
                                                                className="inline-flex gap-1"
                                                            >
                                                                <Badge variant="outline" className="bg-muted text-sm">
                                                                    +{item.score}
                                                                </Badge>
                                                                <span className="text-sm">{item.reason}</span>
                                                            </li>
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
    const risk: Record<'low' | 'medium' | 'high', RiskLevel> = {
        low: {
            label: 'Low',
            variant: 'success-light',
            threshold: 33,
        },
        medium: {
            label: 'Medium',
            variant: 'warning-light',
            threshold: 66,
        },
        high: {
            label: 'High',
            variant: 'destructive-light',
            threshold: 100,
        },
    };

    const currentRiskLevel = riskScore <= risk.medium.threshold ? risk.medium : risk.high;
    const riskLevel = riskScore <= risk.low.threshold ? risk.low : currentRiskLevel;

    return (
        <FeedbackBadge variant={riskLevel.variant}>
            {riskScore}/100 - {riskLevel.label}
        </FeedbackBadge>
    );
}
