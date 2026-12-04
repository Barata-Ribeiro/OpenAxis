import Heading from '@/components/common/heading';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { logout } from '@/routes';
import { destroy, index } from '@/routes/sessions';
import type { Session } from '@/types/auth';
import { Head, Link, router } from '@inertiajs/react';

type PageProps = {
    sessions: Session[];
};

export default function Sessions({ sessions }: Readonly<PageProps>) {
    return (
        <>
            <Head title="Session management" />

            <h1 className="sr-only">Session management</h1>

            <div className="space-y-6">
                <Heading
                    variant="small"
                    title="Sessions"
                    description="Review the devices signed in to your account and end sessions you no longer use."
                />

                <div className="rounded-lg border">
                    <Table aria-label="Active sessions">
                        <TableHeader className="bg-muted">
                            <TableHead isRowHeader>Device</TableHead>
                            <TableHead>IP address</TableHead>
                            <TableHead>Last activity</TableHead>
                            <TableHead className="text-right">Action</TableHead>
                        </TableHeader>

                        <TableBody items={sessions} renderEmptyState={() => 'No active sessions found.'}>
                            {(session) => (
                                <TableRow>
                                    <TableCell>
                                        <div className="flex flex-col items-start gap-1">
                                            <span className="font-medium">{session.user_agent}</span>
                                            {session.is_current_device && (
                                                <Badge variant="secondary">Current device</Badge>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell>{session.ip_address ?? 'Unknown'}</TableCell>
                                    <TableCell>
                                        <div>{session.last_activity_label}</div>
                                        <div className="text-xs text-muted-foreground">{session.last_activity}</div>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Link
                                            as="button"
                                            href={session.is_current_device ? logout() : destroy(session.id)}
                                            className={buttonVariants({ variant: 'destructive', size: 'sm' })}
                                            preserveScroll={!session.is_current_device}
                                            onBefore={session.is_current_device ? () => router.flushAll() : undefined}
                                        >
                                            {session.is_current_device ? 'Log out' : 'End session'}
                                        </Link>
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>
            </div>
        </>
    );
}

Sessions.layout = {
    breadcrumbs: [
        {
            title: 'Session management',
            href: index(),
        },
    ],
};
